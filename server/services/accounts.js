import { AppError, badRequest, conflict, forbidden, tooMany, unauthorized } from "../lib/errors.js";
import { randomBytes as googleRandomBytes } from "node:crypto";
import {
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OWNER_ROLES,
  hasStaffRank,
  isSmsVerified,
  normalizePhone,
  normalizeMalianPhone,
  otpRequestAllowed,
  staffRank,
} from "../lib/rules.js";
import {
  DUMMY_HASH,
  hashPassword,
  newId,
  newToken,
  sameHash,
  sha256,
  verifyPassword,
} from "../lib/security.js";
import { smsConfigured } from "../config.js";
import { assertNotBlacklisted } from "../lib/blacklist.js";
import { iso } from "./cards.js";
import { LEGAL_VERSION } from "../lib/legal.js";
import { CONSENT_TEXT_VERSION } from "./analytics.js";
import { ROLE_PERMISSIONS, ALL_PERMISSIONS, NON_DELEGABLE, can } from "../lib/permissions.js";
import { brand } from "../lib/brand.js";
import { ACCOUNT_KINDS, MARKETPLACE_ROLES, normalizeAccountIdentity } from "../lib/account-kind.js";

const SESSION_DAYS = 30;
const RESET_MINUTES = 30;
const RESET_PER_HOUR = 3;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function createAccounts(ctx) {
  const { db, config, logger } = ctx;
  // Résolveur de permissions déléguées (P0-1) : injecté après création des délégations.
  // Renvoie un Set de permissions conférées par les modules Owner délégués à cet utilisateur.
  let delegatedPermissionsResolver = null;
  function setDelegatedPermissionsResolver(fn) { delegatedPermissionsResolver = fn; }

  async function ensureProfile(userId) {
    const existing = await db.query("select * from ika_profiles where user_id = $1", [userId]);
    if (existing[0]) {
      const row = existing[0];
      if (row.account_status !== "ACTIVE" && row.status_until && new Date(row.status_until).getTime() <= Date.now()) return liftExpiredSanction(row);
      return row;
    }
    const users = await db.query("select email, name from ika_users where id = $1", [userId]);
    if (!users[0]) throw unauthorized();
    // Premier administrateur : une seule ligne ika_bootstrap peut exister, donc un seul gagnant,
    // même si deux inscriptions arrivent en même temps.
    let claimed = false;
    const allowed =
      config.bootstrapAdmin &&
      (!config.bootstrapAdminEmail || users[0].email === config.bootstrapAdminEmail);
    if (allowed) {
      const claim = await db.query(
        "insert into ika_bootstrap (id) values (1) on conflict do nothing returning id",
      );
      claimed = Boolean(claim[0]);
    }
    const created = await db.query(
      `insert into ika_profiles (user_id, full_name, staff_role, superadmin_slot) values ($1, $2, $3, $4)
       on conflict (user_id) do nothing returning *`,
      [userId, users[0].name.slice(0, 120), claimed ? "SUPERADMIN" : "USER", claimed ? "PRINCIPAL" : null],
    );
    if (created[0]) return created[0];
    const again = await db.query("select * from ika_profiles where user_id = $1", [userId]);
    return again[0];
  }

  /** Choix fait à l'inscription : « all » = données d'usage rattachées au compte, « essential » = seulement l'indispensable. Preuve : date et version du texte. */
  async function recordSignupConsent(userId, dataConsent) {
    await db.query(
      `insert into ika_analytics_consent (user_id, accepted, text_version) values ($1, $2, $3)
       on conflict (user_id) do update set accepted = $2, text_version = $3, decided_at = now()`,
      [userId, dataConsent === "all", CONSENT_TEXT_VERSION]);
  }

  /** Sanction à durée déterminée arrivée à échéance : le compte redevient actif et ses annonces retrouvent leur visibilité (comme une levée manuelle). */
  async function liftExpiredSanction(row) {
    const done = await db.transaction(async (tx) => {
      const r = await tx.query(
        `update ika_profiles set account_status = 'ACTIVE', status_reason = null, status_until = null
         where user_id = $1 and account_status <> 'ACTIVE' and status_until is not null and status_until <= now() returning *`, [row.user_id]);
      if (!r[0]) return null;
      await tx.query(
        `update ika_listings set visibility = coalesce(visibility_before_ban, 'NORMAL'), visibility_before_ban = null, updated_at = now()
         where owner_id = $1 and visibility_before_ban is not null`, [row.user_id]);
      await tx.query(
        `with blocked as (
           update ika_campaigns c
              set pause_reason = case
                when exists (
                  select 1 from ika_listings l
                   where l.id = c.listing_id
                     and (l.status = 'EXPIRED' or (l.expires_at is not null and l.expires_at <= clock_timestamp()))
                ) then 'LISTING_EXPIRED'
                else 'LISTING_REVIEW'
              end
            where c.created_by = $1 and c.kind = 'SPONSORED'
              and c.status = 'PAUSED' and c.pause_reason = 'ACCOUNT_RESTRICTED'
              and c.listing_id is not null
              and not exists (
                select 1 from ika_listings l
                 where l.id = c.listing_id and l.status = 'PUBLISHED'
                   and l.visibility <> 'HIDDEN'
                   and (l.expires_at is null or l.expires_at > clock_timestamp())
              )
            returning c.id, c.pause_reason
         )
         insert into ika_campaign_automation_events (id, campaign_id, event, note)
         select 'cpa_' || gen_random_uuid()::text, id,
                case when pause_reason = 'LISTING_EXPIRED' then 'PAUSED_LISTING_EXPIRED' else 'PAUSED_LISTING_REVIEW' end,
                'La sanction est arrivée à échéance, mais l’annonce liée n’est pas publiable. La campagne reste en pause et sa durée payée demeure gelée.'
           from blocked`,
        [row.user_id],
      );
      await tx.query(
        `with resumed as (
           update ika_campaigns c
              set status = 'ACTIVE',
                  ends_at = c.ends_at + (resume.resumed_at - c.pause_started_at),
                  paused_duration_ms = c.paused_duration_ms +
                    greatest(0, floor(extract(epoch from (resume.resumed_at - c.pause_started_at)) * 1000)::bigint),
                  pause_started_at = null,
                  pause_reason = 'MANUAL'
             from (select clock_timestamp() as resumed_at) resume
            where c.created_by = $1 and c.kind = 'SPONSORED'
              and c.status = 'PAUSED' and c.pause_reason = 'ACCOUNT_RESTRICTED'
              and c.sponsorship_order_id is not null and c.pause_started_at is not null
              and c.ends_at > c.pause_started_at
              and exists (
                select 1 from ika_commercial_orders o
                 where o.id = c.sponsorship_order_id and o.status in ('PAID', 'ACTIVATED')
              )
              and (
                c.listing_id is null or exists (
                  select 1 from ika_listings l
                   where l.id = c.listing_id and l.status = 'PUBLISHED'
                     and l.visibility <> 'HIDDEN'
                     and (l.expires_at is null or l.expires_at > resume.resumed_at)
                )
              )
            returning c.id
         )
         insert into ika_campaign_automation_events (id, campaign_id, event, note)
         select 'cpa_' || gen_random_uuid()::text, id, 'RESUMED_ACCOUNT_RESTORED',
                'Reprise automatique à l’expiration de la sanction ; la durée payée a été prolongée de toute la période de suspension.'
           from resumed`,
        [row.user_id],
      );
      await tx.query("insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, 'SANCTION_EXPIRED', null, $3)",
        [newId("aud"), row.user_id, `${row.account_status} ${row.user_id} fin de sanction`]);
      return r[0];
    });
    return done ?? (await db.query("select * from ika_profiles where user_id = $1", [row.user_id]))[0];
  }

  function assertCanPublish(profile) {
    if (profile.account_status === "BANNED") {
      throw forbidden("Ce compte est bloqué. Les actions sont refusées.");
    }
    if (profile.account_status === "RESTRICTED") {
      throw forbidden("Publication et commentaires bloqués sur ce compte.");
    }
  }

  // La demande « Devenir annonceur » est-elle exigée ? Réglage officiel du superadmin, branché après coup (setAdvertiserPolicy) ; exigée par défaut.
  let applicationRequired = async () => true;

  async function assertCanPublishListing(userId) {
    const profile = await ensureProfile(userId);
    assertCanPublish(profile);
    if (profile.staff_role !== "USER") return profile;
    const apps = await db.query(
      "select 1 from ika_advertiser_applications where user_id = $1 and status = 'APPROVED' limit 1",
      [userId]
    );
    if (!apps.length && !(await applicationRequired())) {
      // Démarrage : pas de demande exigée. Le compte devient annonceur tout de suite ; l'état est enregistré (demande approuvée « automatique »)
      // et reste acquis si le superadmin exige ensuite la demande.
      await db.query(
        `insert into ika_advertiser_applications (id, user_id, type, status, display_role_requested, data, admin_note, reviewed_at)
         select $1, $2, 'PARTICULIER', 'APPROVED', 'Propriétaire direct', '{"auto":true}'::jsonb, 'Annonceur automatique : demande non exigée au moment de la première publication.', now()
         where not exists (select 1 from ika_advertiser_applications where user_id = $2 and status = 'APPROVED')`,
        [newId("aa"), userId]
      );
      await db.query("update ika_profiles set display_role = 'Propriétaire direct' where user_id = $1 and (display_role is null or display_role = '')", [userId]);
      return profile;
    }
    if (!apps.length) throw forbidden("Vous devez d'abord être approuvé comme annonceur pour publier. Rendez-vous dans Mon profil > Devenir annonceur.");
    return profile;
  }

  /** Tout compte banni est refusé sur toute action. */
  async function requireActive(userId) {
    const profile = await ensureProfile(userId);
    if (profile.account_status === "BANNED") {
      throw forbidden("Ce compte est bloqué. Les actions sont refusées.");
    }
    return profile;
  }

  let staffGate = async () => undefined; // MFA obligatoire pour le personnel (voir services/mfa.js, staffGate) ; branchée par createApp
  function assertSuperadminSlot(profile) {
    // Les lignes PostgreSQL exposent toujours cette colonne ; l'absence de propriété ne concerne que certains mocks unitaires historiques.
    if (profile.staff_role === "SUPERADMIN" && Object.hasOwn(profile, "superadmin_slot")
      && !["PRINCIPAL", "SECONDARY"].includes(profile.superadmin_slot)) {
      throw forbidden("Compte Superadmin sans emplacement valide : accès privilégié refusé.");
    }
  }

  async function requireStaff(userId, minimum = "MODERATOR") {
    const profile = await ensureProfile(userId);
    if (!hasStaffRank(profile.staff_role, minimum)) {
      throw forbidden(minimum === "MODERATOR" ? "Réservé à la modération." : "Réservé aux administrateurs.");
    }
    assertSuperadminSlot(profile);
    if (profile.account_status === "BANNED") throw forbidden("Compte bloqué.");
    // Un personnel sanctionné (RESTRICTED) perd ses droits de modération tant que la restriction dure.
    if (profile.account_status === "RESTRICTED") throw forbidden("Compte restreint : droits de modération suspendus.");
    await staffGate(profile);
    return profile;
  }

  /** Permissions accordées individuellement et non expirées (table ika_user_permissions, vide tant que personne n'en accorde). */
  async function activeGrants(userId) {
    const rows = await db.query(
      "select permission_code from ika_user_permissions where user_id = $1 and (expires_at is null or expires_at > now())",
      [userId],
    );
    return rows.map((r) => r.permission_code);
  }

  /**
   * Même contrôle que requireStaff, exprimé en permission nommée (PLAN_ROLES_PERMISSIONS, « Code A »).
   * ADMIN hérite uniquement des permissions de modération de base ; les permissions administratives sensibles
   * exigent un octroi individuel actif (Option A). SUPERADMIN conserve les droits globaux non délégables.
   * Refus par défaut : permission inconnue, compte ordinaire, banni ou restreint.
   */
  async function requirePermission(userId, permission) {
    const profile = await ensureProfile(userId);
    if (profile.account_status === "BANNED") throw forbidden("Compte bloqué.");
    if (profile.account_status === "RESTRICTED") throw forbidden("Compte restreint : droits de modération suspendus.");
    let allowed = can(profile.staff_role, permission);
    if (!allowed && profile.staff_role !== "USER") allowed = can(profile.staff_role, permission, await activeGrants(userId));
    // P0-1 : une délégation de module Owner confère les permissions de son domaine.
    // On ne consulte la table que si le rôle n'a pas déjà accordé la permission, et jamais
    // pour une permission non délégable (financière/sensible) : la délégation ne les ouvre pas.
    if (!allowed && profile.staff_role === "ADMIN" && delegatedPermissionsResolver && !NON_DELEGABLE.includes(permission)) {
      try {
        const delegated = await delegatedPermissionsResolver(userId);
        if (delegated && delegated.has(permission)) allowed = true;
      } catch { /* table absente ou illisible : on reste sur le refus par défaut */ }
    }
    if (!allowed) {
      throw forbidden(ROLE_PERMISSIONS.MODERATOR.includes(permission) ? "Réservé à la modération." : "Réservé aux administrateurs.", "PERMISSION_REQUIRED");
    }
    assertSuperadminSlot(profile);
    await staffGate(profile);
    return profile;
  }

  /** `q` : db ou une transaction. Passer la transaction de l'action pour que l'action et sa trace réussissent ou échouent ensemble. */
  async function audit(actorId, action, listingId, note, q = db) {
    await q.query(
      "insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, $3, $4, $5)",
      [newId("aud"), actorId, action, listingId, String(note ?? "").slice(0, 500)],
    );
  }

  async function createSession(userId, method = "PASSWORD") {
    const token = newToken();
    await db.query("delete from ika_sessions where expires_at < now()");
    await db.query(
      `insert into ika_sessions (token_hash, user_id, expires_at)
       values ($1, $2, now() + ($3 || ' days')::interval)`,
      [sha256(token), userId, String(SESSION_DAYS)],
    );
    // Historique durable (les sessions, elles, disparaissent à la déconnexion). Ne doit jamais empêcher la connexion.
    try {
      await db.query("insert into ika_login_history (user_id, method) values ($1, $2)", [userId, method]);
      await db.query("update ika_profiles set last_login_at = now(), login_count = login_count + 1 where user_id = $1", [userId]);
    } catch (error) {
      logger?.warn?.("login_history", { message: String(error?.message ?? error) });
    }
    return token;
  }

  /** Nom affiché : 2 à 80 caractères, sans caractères de contrôle, sans numéro de téléphone. */
  async function updateName(userId, rawName) {
    const profile = await ensureProfile(userId);
    assertCanPublish(profile);
    const name = String(rawName ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    if (name.length < 2 || name.length > 80) throw badRequest("Le nom doit contenir entre 2 et 80 caractères.");
    if (/(?:\d[\s.\-]?){8,}/.test(name)) throw badRequest("N'écrivez pas de numéro de téléphone dans le nom.");
    await db.query("update ika_profiles set full_name = $2 where user_id = $1", [userId, name]);
    await db.query("update ika_users set name = $2 where id = $1", [userId, name]);
    return { fullName: name };
  }

  /** Premium : numéro confirmé par code obligatoire (SMS ou, tant qu'il n'est pas configuré, code de démonstration). Protège les utilisateurs. */
  async function requireVerifiedPhone(userId) {
    const profile = await ensureProfile(userId);
    assertCanPublish(profile);
    if (!profile.phone_verified_at) {
      throw Object.assign(forbidden("Confirmez d'abord votre numéro de téléphone (code reçu) pour passer Premium : cela protège les utilisateurs et donne confiance à votre profil. Sans cela, les avantages Premium restent fermés."), { code: "PHONE_REQUIRED" });
    }
    return profile;
  }

  return {
    ensureProfile,
    updateName,
    assertCanPublish,
    requireVerifiedPhone,
    assertCanPublishListing,
    setAdvertiserPolicy(fn) { applicationRequired = fn; },
    requireActive,
    requireStaff,
    setStaffGate(fn) { staffGate = fn; },
    setDelegatedPermissionsResolver,
    requirePermission,
    audit,

    async register({ name, email, username, password, acceptTerms, dataConsent, accountKind, marketplaceRole }) {
      if (acceptTerms !== true) throw badRequest("Vous devez accepter les conditions d'utilisation et la politique de confidentialité.");
      const cleanName = String(name ?? "").trim().slice(0, 120);
      const cleanEmail = String(email ?? "").trim().toLowerCase() || null;
      const cleanUsername = String(username ?? "").trim().replace(/^@/, "").toLowerCase() || null;
      const pass = String(password ?? "");
      if (accountKind !== undefined && !ACCOUNT_KINDS.includes(accountKind)) throw badRequest("Type de compte invalide.");
      const accountIdentity = normalizeAccountIdentity(accountKind, marketplaceRole);
      if (marketplaceRole !== undefined && !MARKETPLACE_ROLES[accountIdentity.accountKind].includes(marketplaceRole)) throw badRequest("Le rôle choisi ne correspond pas au type de compte.");
      if (cleanName.length < 2) throw badRequest("Indiquez votre nom.");
      if (!cleanEmail && !cleanUsername) throw badRequest("Indiquez un @identifiant ou une adresse e-mail.");
      if (cleanUsername && !/^[a-z0-9_]{3,24}$/.test(cleanUsername)) throw badRequest("L'identifiant doit contenir de 3 à 24 caractères : lettres, chiffres ou _.");
      if (cleanEmail && (cleanEmail.length > 254 || !EMAIL.test(cleanEmail))) throw badRequest("Adresse e-mail invalide.");
      if (pass.length < 8 || pass.length > 200) throw badRequest("Le mot de passe doit contenir au moins 8 caractères.");
      if (cleanEmail) await assertNotBlacklisted(db, "EMAIL", cleanEmail);
      const id = newId("u");
      const rows = await db.query(
        `insert into ika_users (id, email, username, name, password_hash, terms_version, terms_accepted_at) values ($1, $2, $3, $4, $5, $6, now())
         on conflict do nothing returning id`,
        [id, cleanEmail, cleanUsername, cleanName, await hashPassword(pass), LEGAL_VERSION],
      );
      if (!rows[0]) throw conflict("Cet identifiant ou cette adresse e-mail est déjà utilisé(e).");
      await ensureProfile(id);
      await db.query("update ika_profiles set account_kind = $1, marketplace_role = $2 where user_id = $3", [accountIdentity.accountKind, accountIdentity.marketplaceRole, id]);
      await recordSignupConsent(id, dataConsent);
      return { token: await createSession(id, "REGISTER"), user: { id, email: cleanEmail, username: cleanUsername, name: cleanName } };
    },

    async login({ email, identifier, password }) {
      const raw = String(identifier ?? email ?? "").trim();
      const key = raw.replace(/^@/, "").toLowerCase();
      const phone = normalizePhone(raw);
      const rows = await db.query(
        `select distinct u.id, u.email, u.username, u.name, u.password_hash, u.has_password
         from ika_users u left join ika_profiles p on p.user_id = u.id
         where lower(coalesce(u.username, '')) = $1
            or lower(coalesce(u.email, '')) = $2
            or ($3::text is not null and p.phone = $3 and p.phone_verified_at is not null and p.phone_channel = 'SMS')
         limit 2`,
        [key, raw.toLowerCase(), phone],
      );
      const user = rows.length === 1 ? rows[0] : null;
      const ok = await verifyPassword(String(password ?? ""), user ? user.password_hash : DUMMY_HASH);
      if (!user || !ok || user.has_password === false) throw unauthorized("Identifiant ou mot de passe incorrect.");
      const profile = await ensureProfile(user.id);
      if (profile.account_status === "BANNED") throw forbidden(`Ce compte est bloqué.${profile.status_reason ? ` Motif : ${profile.status_reason}` : ""}`);
      return { token: await createSession(user.id), user: { id: user.id, email: user.email, username: user.username, name: user.name } };
    },

    /** Lie Google à un compte DÉJÀ connecté (preuve : mot de passe ou session). Même adresse e-mail exigée. */
    async linkGoogle(userId, { sub, email }) {
      const user = (await db.query("select email, google_sub from ika_users where id = $1", [userId]))[0];
      if (!user) throw unauthorized("Connexion requise.");
      if (user.google_sub === sub) return { ok: true };
      if (user.google_sub) throw conflict("Un autre compte Google est déjà lié à ce compte.");
      if (String(email ?? "").trim().toLowerCase() !== user.email) throw badRequest("Utilisez le compte Google qui porte la même adresse e-mail que votre compte.");
      if ((await db.query("select 1 from ika_users where google_sub = $1", [sub]))[0]) throw conflict("Ce compte Google est déjà relié à un autre compte.");
      await db.transaction(async (tx) => {
        await tx.query("update ika_users set google_sub = $2 where id = $1", [userId, sub]);
        await audit(userId, "GOOGLE_LINK", null, "Compte Google lié", tx);
      });
      return { ok: true };
    },

    /** Retire Google. Refusé si le compte n'a pas de mot de passe : l'utilisateur ne pourrait plus se connecter. */
    async unlinkGoogle(userId) {
      const user = (await db.query("select has_password, google_sub from ika_users where id = $1", [userId]))[0];
      if (!user) throw unauthorized("Connexion requise.");
      if (!user.google_sub) throw badRequest("Aucun compte Google n'est lié.");
      if (!user.has_password) throw badRequest("Définissez d'abord un mot de passe : sans lui, vous ne pourriez plus vous connecter.");
      await db.transaction(async (tx) => {
        await tx.query("update ika_users set google_sub = null where id = $1", [userId]);
        await audit(userId, "GOOGLE_UNLINK", null, "Compte Google retiré", tx);
      });
      return { ok: true };
    },

    /**
     * Connexion ou inscription avec Google. Le lien se fait par l'identifiant Google (sub), jamais seulement par l'e-mail :
     * un compte créé par mot de passe avec la même adresse n'est PAS relié automatiquement (il pourrait avoir été créé par un tiers).
     */
    async loginWithGoogle({ sub, email, name }, { acceptTerms, dataConsent, session = true } = {}) {
      const cleanEmail = String(email ?? "").trim().toLowerCase();
      await assertNotBlacklisted(db, "EMAIL", cleanEmail);
      let user = (await db.query("select id, email, name from ika_users where google_sub = $1", [sub]))[0];
      if (!user) {
        const taken = conflict("Ce compte se connecte avec son mot de passe. Connectez-vous ainsi, puis liez Google depuis « Mon profil ».");
        if ((await db.query("select 1 from ika_users where email = $1", [cleanEmail]))[0]) throw taken;
        if (acceptTerms !== true) throw badRequest("Vous devez accepter les conditions d'utilisation et la politique de confidentialité.");
        const fromGoogle = String(name ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 120);
        const cleanName = fromGoogle.length >= 2 ? fromGoogle : "Membre";
        const id = newId("u");
        const unusable = await hashPassword(googleRandomBytes(32).toString("base64url")); // pas de mot de passe connu : connexion par Google seulement
        const rows = await db.query(
          `insert into ika_users (id, email, name, password_hash, google_sub, has_password, terms_version, terms_accepted_at) values ($1, $2, $3, $4, $5, false, $6, now())
           on conflict (email) do nothing returning id, email, name`,
          [id, cleanEmail, cleanName, unusable, sub, LEGAL_VERSION],
        );
        if (!rows[0]) throw taken;
        await ensureProfile(id);
        await recordSignupConsent(id, dataConsent);
        user = rows[0];
      }
      const profile = await ensureProfile(user.id);
      if (profile.account_status === "BANNED") {
        throw forbidden(`Ce compte est bloqué.${profile.status_reason ? ` Motif : ${profile.status_reason}` : ""}`);
      }
      return { token: session ? await createSession(user.id, "GOOGLE") : null, user: { id: user.id, email: user.email, name: user.name } };
    },

    /** Ticket de connexion pour l'application : 60 secondes, un seul usage, seul son hachage est en base. */
    async issueLoginTicket(userId) {
      const ticket = googleRandomBytes(32).toString("base64url");
      await db.query("delete from ika_login_tickets where expires_at < now()");
      await db.query("insert into ika_login_tickets (token_hash, user_id, expires_at) values ($1, $2, now() + interval '60 seconds')", [sha256(ticket), userId]);
      return ticket;
    },

    /** Échange le ticket contre une session (une seule fois). Refuse un compte bloqué. */
    async consumeLoginTicket(ticket) {
      const rows = await db.query(
        "delete from ika_login_tickets where token_hash = $1 and expires_at > now() returning user_id",
        [sha256(String(ticket ?? "").slice(0, 200))],
      );
      const userId = rows[0]?.user_id;
      if (!userId) throw unauthorized("Ce lien de connexion a expiré. Recommencez depuis l'application.");
      const user = (await db.query("select id, email, name from ika_users where id = $1", [userId]))[0];
      if (!user) throw unauthorized("Ce lien de connexion a expiré. Recommencez depuis l'application.");
      const profile = await ensureProfile(userId);
      if (profile.account_status === "BANNED") throw forbidden("Ce compte est bloqué.");
      return { token: await createSession(userId, "TICKET"), user: { id: user.id, email: user.email, name: user.name } };
    },

    /**
     * Mot de passe oublié. Réponse identique que le compte existe ou non (rien ne révèle les comptes).
     * Le lien part par e-mail si l'e-mail est configuré, sinon par SMS si le numéro du compte est vérifié par SMS.
     */
    async requestPasswordReset({ identifier, email }) {
      const raw = String(identifier ?? email ?? "").trim();
      const cleanEmail = raw.toLowerCase();
      const phone = normalizePhone(raw);
      const isEmail = EMAIL.test(cleanEmail) && cleanEmail.length <= 254;
      if (!isEmail && !phone) throw badRequest("Indiquez une adresse e-mail ou un numéro de téléphone valide.");
      const rows = await db.query(
        isEmail
          ? "select id, email from ika_users where email = $1 and deleted_at is null"
          : `select u.id, u.email from ika_users u join ika_profiles p on p.user_id = u.id
             where p.phone = $1 and p.phone_verified_at is not null and p.phone_channel = 'SMS' and u.deleted_at is null`,
        [isEmail ? cleanEmail : phone],
      );
      const user = rows[0];
      if (!user) return { sent: true };
      const profile = await ensureProfile(user.id);
      if (profile.account_status === "BANNED") return { sent: true };
      const canEmail = Boolean(user.email && ctx.sendEmail);
      const canSms = Boolean(!canEmail && ctx.sendSms && profile.phone && profile.phone_verified_at && isSmsVerified(profile.phone_channel));
      if (!canEmail && !canSms) return { sent: true };
      const recent = await db.query("select count(*)::int as n from ika_password_resets where user_id = $1 and created_at > now() - interval '1 hour'", [user.id]);
      if (recent[0].n >= RESET_PER_HOUR) return { sent: true };
      const token = newToken();
      await db.query(
        "insert into ika_password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' minutes')::interval)",
        [sha256(token), user.id, String(RESET_MINUTES)],
      );
      // En production sans PUBLIC_URL, le lien serait relatif, donc inutilisable par e-mail ou SMS : on n'envoie rien et on le signale.
      if (!config.publicUrl && config.production) {
        logger?.warn("reinitialisation_sans_public_url");
        return { sent: true };
      }
      const link = `${config.publicUrl || ""}/#/mot-de-passe-oublie?token=${token}`;
      try {
        if (canEmail) {
          await ctx.sendEmail({
            to: user.email,
            subject: "Réinitialisation de votre mot de passe " + brand(),
            text: `Bonjour,\n\nVous avez demandé à changer votre mot de passe ${brand()}. Ouvrez ce lien (valable ${RESET_MINUTES} minutes, une seule fois) :\n${link}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.\n\n—\n${brand()}`,
          });
        } else if (canSms) {
          await ctx.sendSms(profile.phone, `${brand()} : changez votre mot de passe (valable ${RESET_MINUTES} min) : ${link}`);
        }
      } catch { /* réponse identique : ne rien révéler */ }
      return { sent: true };
    },
    /** Choisit un nouveau mot de passe avec le jeton reçu. Le jeton est à usage unique ; toutes les sessions ouvertes sont fermées. */
    async resetPassword({ token, password }) {
      const pass = String(password ?? "");
      if (pass.length < 8 || pass.length > 200) throw badRequest("Le mot de passe doit contenir au moins 8 caractères.");
      const hash = sha256(String(token ?? "").slice(0, 200));
      const newHash = await hashPassword(pass);
      return db.transaction(async (tx) => {
        const rows = await tx.query(
          "update ika_password_resets set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning user_id",
          [hash],
        );
        if (!rows[0]) throw badRequest("Ce lien n'est plus valable. Refaites une demande de mot de passe oublié.");
        const userId = rows[0].user_id;
        await tx.query("update ika_users set password_hash = $2, has_password = true where id = $1", [userId, newHash]);
        await tx.query("delete from ika_sessions where user_id = $1", [userId]);
        await tx.query("delete from ika_password_resets where user_id = $1 and used_at is null", [userId]);
        return { ok: true };
      });
    },

    /**
     * Secours quand ni l'e-mail ni le SMS ne sont disponibles : un administrateur génère un lien à transmettre à la personne. Journalisé.
     * Seulement pour un compte de rang STRICTEMENT inférieur à celui de l'acteur (sinon un administrateur pourrait prendre le contrôle d'un superadmin).
     */
    async staffResetLink(staffId, targetUserId) {
      const actor = await requireStaff(staffId, "ADMIN");
      const rows = await db.query("select id from ika_users where id = $1 and deleted_at is null", [String(targetUserId ?? "").slice(0, 80)]);
      if (!rows[0]) throw badRequest("Compte introuvable.");
      const target = (await db.query("select staff_role from ika_profiles where user_id = $1", [rows[0].id]))[0];
      if (staffRank(target?.staff_role ?? "USER") >= staffRank(actor.staff_role)) {
        throw forbidden("Vous ne pouvez pas générer de lien pour un compte de rang égal ou supérieur.");
      }
      const token = newToken();
      await db.query("insert into ika_password_resets (token_hash, user_id, expires_at) values ($1, $2, now() + ($3 || ' minutes')::interval)", [sha256(token), rows[0].id, String(RESET_MINUTES)]);
      await audit(staffId, "STAFF_PASSWORD_RESET_LINK", null, rows[0].id);
      return { link: `${config.publicUrl || ""}/#/mot-de-passe-oublie?token=${token}`, validMinutes: RESET_MINUTES };
    },

    async logout(token) {
      if (token) await db.query("delete from ika_sessions where token_hash = $1", [sha256(token)]);
    },

    /** Utilisateur de la session, ou null. */
    async sessionUser(token) {
      if (!token || typeof token !== "string" || token.length > 200) return null;
      const rows = await db.query(
        `select u.id, u.email, u.username, u.name from ika_sessions s join ika_users u on u.id = s.user_id
         where s.token_hash = $1 and s.expires_at > now()`,
        [sha256(token)],
      );
      return rows[0] ?? null;
    },

    async me(userId) {
      const profile = await ensureProfile(userId);
      let agencyApplication = null;
      if (profile.display_role === "Agence immobilière") {
        agencyApplication = (await db.query(
          "select a.status, (select pr.status from ika_proofs pr where pr.owner_id = a.user_id and pr.kind = 'AGENCE' order by pr.created_at desc limit 1) as proof_status from ika_advertiser_applications a where a.user_id = $1 and a.type = 'AGENCE' order by a.created_at desc limit 1",
          [userId],
        ))[0] ?? null;
      }
      const agencyProofAccepted = Boolean(profile.agency_verified_at);
      const agencyVerified = agencyProofAccepted && agencyApplication?.status === "APPROVED"; 
      const agencyStatus = profile.display_role !== "Agence immobilière" ? null
        : agencyVerified ? "VERIFIED"
        : !agencyApplication ? "DECLARED"
        : agencyApplication.status === "REJECTED" ? "REJECTED"
        : agencyApplication.status === "APPROVED" ? "PENDING_DOCUMENTS"
        : "PENDING_APPROVAL";
      const methods = (await db.query("select has_password, google_sub from ika_users where id = $1", [userId]))[0] ?? {};
      const favs = await db.query("select listing_id from ika_favorites where user_id = $1", [userId]);
      let pendingCount = 0;
      if (hasStaffRank(profile.staff_role, "MODERATOR")) {
        const n = await db.query("select count(*)::int as n from ika_listings where status = 'PENDING'");
        pendingCount = Number(n[0]?.n ?? 0);
      }
      // Permissions effectives (rôle + attributions individuelles) : pour l'interface seulement, le serveur contrôle chaque action.
      let permissions = [];
      if (profile.staff_role !== "USER" && profile.account_status === "ACTIVE") {
        const grants = await activeGrants(userId);
        permissions = ALL_PERMISSIONS.filter((code) => can(profile.staff_role, code, grants));
      }
      // Photo de profil pour la pastille de l'en-tête (absente ou masquée par la modération : la lettre reste affichée).
      const photo = (await db.query("select avatar_url, images_hidden from ika_advertiser_profiles where user_id = $1", [userId]).catch(() => []))[0];
      return {
        avatarUrl: photo && !photo.images_hidden ? photo.avatar_url ?? null : null,
        staffRole: profile.staff_role,
        // Méthodes de connexion du compte (mot de passe et/ou Google) : pour l'écran « Mon profil » seulement.
        authMethods: { password: methods.has_password !== false, google: Boolean(methods.google_sub) },
        permissions,
        accountStatus: profile.account_status,
        statusReason: profile.status_reason ?? "",
        phone: profile.phone,
        phoneVerified: Boolean(profile.phone_verified_at),
        verifiedBySms: isSmsVerified(profile.phone_channel),
        displayRole: profile.display_role,
        accountKind: profile.account_kind ?? "INDIVIDUAL",
        marketplaceRole: profile.marketplace_role ?? "BUYER",
        accountType: profile.account_type ?? "CLIENT",
        agencyVerified,
        agencyProofAccepted,
        agencyStatus,
        fullName: profile.full_name,
        favoriteIds: favs.map((f) => f.listing_id),
        pendingCount,
      };
    },

    async requestOtp(userId, { phone: rawPhone, displayRole }) {
      const profile = await ensureProfile(userId);
      assertCanPublish(profile);
      const phone = normalizeMalianPhone(String(rawPhone ?? ""));
      if (!phone) throw badRequest("Numéro malien invalide. Exemple : 76 12 34 56.");
      await assertNotBlacklisted(db, "PHONE", phone);
      const viaSms = smsConfigured(config);
      if (!viaSms && !config.allowDemoOtp && config.production) {
        throw new AppError(503, "La vérification par SMS n'est pas encore disponible. Réessayez plus tard.");
      }
      // Le rôle « Agence immobilière » ne s'auto-attribue pas depuis le parcours OTP : il exige une
      // demande approuvée et un justificatif accepté (voir isAgencyVerified). Les autres rôles
      // déclarés restent modifiables par le membre.
      const requestedRole = OWNER_ROLES.includes(displayRole) ? displayRole : null;
      const role = requestedRole && requestedRole !== "Agence immobilière" ? requestedRole : profile.display_role;
      // Un compte = un numéro vérifié.
      const taken = await db.query(
        `select user_id from ika_profiles
         where phone = $1 and phone_verified_at is not null and user_id <> $2 limit 1`,
        [phone, userId],
      );
      if (taken[0]) throw conflict("Ce numéro est déjà associé à un autre compte.");
      // Limitation en base : redemander un code ne remet pas les essais à zéro.
      const recent = await db.query(
        `select count(*)::int as n, max(created_at) as last from ika_otp
         where (user_id = $1 or phone = $2) and created_at > now() - interval '1 hour'`,
        [userId, phone],
      );
      const lastMs = recent[0]?.last ? Date.parse(iso(recent[0].last)) : null;
      const allowed = otpRequestAllowed(
        Number(recent[0]?.n ?? 0),
        Number.isFinite(lastMs) ? lastMs : null,
        Date.now(),
      );
      if (!allowed.ok) throw tooMany(allowed.message);

      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** OTP_LENGTH).padStart(
        OTP_LENGTH,
        "0",
      );
      const id = newId("otp");
      await db.query(
        "update ika_otp set consumed_at = now() where user_id = $1 and consumed_at is null",
        [userId],
      );
      await db.query(
        `insert into ika_otp (id, user_id, phone, code_hash, channel, expires_at)
         values ($1, $2, $3, $4, $5, now() + interval '10 minutes')`,
        [id, userId, phone, sha256(`${id}:${code}`), viaSms ? "SMS" : "DEMO"],
      );
      await db.query("update ika_profiles set display_role = $1 where user_id = $2", [role, userId]);
      if (viaSms) {
        try {
          await ctx.sendSms(phone, `${brand()} : votre code est ${code}. Il expire dans 10 minutes.`);
        } catch (error) {
          await db.query("update ika_otp set consumed_at = now() where id = $1", [id]);
          throw error;
        }
      }
      return {
        demo: !viaSms,
        phone,
        hint: viaSms ? "" : code,
        message: viaSms
          ? "Code envoyé par SMS."
          : "Mode démonstration : aucun SMS réel n'est envoyé et ce numéro ne recevra pas le badge « vérifié ». Code :",
      };
    },

    async verifyOtp(userId, rawCode) {
      const profile = await ensureProfile(userId);
      assertCanPublish(profile);
      const code = String(rawCode ?? "").replace(/\D/g, "").slice(0, OTP_LENGTH);
      const rows = await db.query(
        `select id, code_hash, attempts, phone, channel from ika_otp
         where user_id = $1 and consumed_at is null and expires_at > now()
         order by created_at desc limit 1`,
        [userId],
      );
      const row = rows[0];
      if (!row) throw badRequest("Demandez un nouveau code.");
      if (Number(row.attempts) >= OTP_MAX_ATTEMPTS) throw badRequest("Trop d'essais. Demandez un nouveau code.");
      if (code.length !== OTP_LENGTH || !sameHash(sha256(`${row.id}:${code}`), row.code_hash)) {
        await db.query("update ika_otp set attempts = attempts + 1 where id = $1", [row.id]);
        throw badRequest("Code incorrect.");
      }
      const consumed = await db.query(
        "update ika_otp set consumed_at = now() where id = $1 and consumed_at is null returning id",
        [row.id],
      );
      if (!consumed[0]) throw badRequest("Demandez un nouveau code.");
      try {
        await db.query(
          `update ika_profiles set phone_verified_at = now(), phone = $1, phone_channel = $2
           where user_id = $3`,
          [row.phone, row.channel, userId],
        );
      } catch (error) {
        if (error?.code === "23505") throw conflict("Ce numéro est déjà associé à un autre compte.");
        throw error;
      }
      return { ok: true, phone: row.phone, verifiedBySms: isSmsVerified(row.channel) };
    },
  };
}
