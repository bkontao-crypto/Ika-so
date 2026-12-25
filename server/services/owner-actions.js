// Actions de l'Owner Center : préférences d'affichage, journal des exports, suivi des prospects,
// liste « À faire aujourd'hui » et résumé hebdomadaire. Aucun e-mail ni téléphone de membre n'est recopié.
import { badRequest, notFound } from "../lib/errors.js";
import { brand } from "../lib/brand.js";

const DIGEST_KEY = "weekly_digest";
const isoDay = (date) => date.toISOString().slice(0, 10);

/** Ne garde que des réglages connus, avec des valeurs connues. */
export function cleanPreferences(input) {
  const p = input && typeof input === "object" ? input : {};
  const out = {};
  const pick = (key, allowed) => { if (allowed.includes(p[key])) out[key] = p[key]; };
  pick("density", ["comfort", "compact"]);
  pick("band", [true, false]);
  pick("period", [7, 30, 90, 365]);
  pick("pageSize", [0, 10, 25, 50]);
  const slug = (v) => typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v);
  if (Array.isArray(p.favorites)) out.favorites = [...new Set(p.favorites.filter(slug))].slice(0, 30);
  if (p.hidden && typeof p.hidden === "object") {
    out.hidden = Object.fromEntries(Object.entries(p.hidden).filter(([k, v]) => /^[a-z0-9-]{1,40}(:\d{1,2})?$/.test(k) && Array.isArray(v))
      .slice(0, 100).map(([k, v]) => [k, v.filter((i) => Number.isInteger(i) && i >= 0 && i < 40)]));
  }
  return out;
}

/** Lundi (UTC) de la semaine en cours, à 07:00 — heure du Mali. */
export function weekStart(now) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 7));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}

export function createOwnerActions({ db, accounts, ownerDelegations, insights, superadminSettings, sendEmail = null, logger = null, clock = () => new Date() }) {
  const superadmins = () => db.query(`select u.id, u.email from ika_users u join ika_profiles p on p.user_id = u.id where p.staff_role = 'SUPERADMIN' order by u.created_at limit 2`);

  async function getPreferences(userId) {
    await accounts.requireStaff(userId, "MODERATOR");
    const rows = await db.query("select prefs from ika_staff_preferences where user_id = $1", [userId]);
    return { prefs: rows[0]?.prefs ?? null };
  }

  async function setPreferences(userId, input) {
    await accounts.requireStaff(userId, "MODERATOR");
    const prefs = cleanPreferences(input);
    await db.query(`insert into ika_staff_preferences (user_id, prefs) values ($1, $2)
      on conflict (user_id) do update set prefs = excluded.prefs, updated_at = now()`, [userId, JSON.stringify(prefs)]);
    return { prefs };
  }

  /** Trace d'un export de tableau : inscrite avant que le navigateur ne produise le fichier. */
  async function logExport(userId, { screen, rows, columns } = {}) {
    await accounts.requireStaff(userId, "SUPERADMIN");
    if (!/^[a-z0-9-]{1,40}$/.test(String(screen ?? "")) || !Number.isInteger(rows) || rows < 0 || rows > 100_000 || !Array.isArray(columns)) throw badRequest("Export invalide.");
    const names = columns.slice(0, 20).map((c) => String(c).slice(0, 40)).join(", ");
    await accounts.audit(userId, "OWNER_TABLE_EXPORT", null, `${screen} ; ${rows} ligne(s) ; colonnes : ${names}`.slice(0, 500));
    return { ok: true };
  }

  /** Ajoute un membre repéré au pipeline commercial, avec une date de relance. Une seule fiche par membre. */
  async function followProspect(actorId, targetId, { days = 2 } = {}) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const delay = Number(days);
    if (![0, 1, 2, 7, 14, 30].includes(delay)) throw badRequest("Délai de relance invalide.");
    const [target] = await db.query(`select u.id, coalesce(p.full_name, u.name, 'Membre') as name from ika_users u
      left join ika_profiles p on p.user_id = u.id where u.id = $1 and coalesce(p.staff_role, 'USER') = 'USER'`, [targetId]);
    if (!target) throw notFound("Membre introuvable.");
    const due = isoDay(new Date(clock().getTime() + delay * 86400_000));
    const [row] = await db.query(`insert into ika_crm_pipeline (id, contact_name, stage, note, created_by, user_id, follow_up_at)
      values ($1, $2, 'NEW', $3, $4, $5, $6)
      on conflict (user_id) where user_id is not null do update set follow_up_at = excluded.follow_up_at, updated_at = now()
      returning id, (xmax = 0) as created`,
      [`pl_${crypto.randomUUID().replaceAll("-", "")}`, String(target.name).slice(0, 80), "Prospect repéré dans Clients & prospects", actorId, targetId, due]);
    await accounts.audit(actorId, "CRM_PROSPECT_FOLLOW", null, `${row.id} ; relance ${due}`);
    return { id: row.id, created: row.created, followUpAt: due };
  }

  async function setFollowUp(actorId, itemId, date) {
    await accounts.requirePermission(actorId, "contenu.gerer");
    const value = date ? String(date) : null;
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)) || isoDay(new Date(value)) !== value)) throw badRequest("Date invalide.");
    const rows = await db.query("update ika_crm_pipeline set follow_up_at = $2, updated_at = now() where id = $1 returning id", [itemId, value]);
    if (!rows.length) throw notFound("Élément introuvable.");
    await accounts.audit(actorId, "CRM_PIPELINE_FOLLOW_UP", null, `${itemId} → ${value ?? "aucune"}`);
    return { id: itemId, followUpAt: value };
  }

  /** Ce qui demande une action aujourd'hui, limité aux modules ouverts à la personne connectée. */
  async function today(actorId) {
    await accounts.requireStaff(actorId, "ADMIN");
    const access = await ownerDelegations.accessFor(actorId);
    const can = (module) => access.all || access.modules.includes(module);
    const now = clock();
    const blocks = [
      { key: "relances", module: "pipeline", screen: "crm", label: "Relances à faire", sql: `select coalesce(contact_name, 'Sans nom') as title, to_char(follow_up_at, 'DD/MM/YYYY') as detail, count(*) over()::int as total
          from ika_crm_pipeline where follow_up_at <= $1::date and stage not in ('WON', 'LOST') order by follow_up_at, id limit 5`, params: [isoDay(now)] },
      { key: "visites", module: "crm", screen: "contacts", label: "Visites sans réponse", sql: `select coalesce(l.title, 'Annonce') as title, to_char(v.created_at at time zone 'UTC', 'DD/MM/YYYY') as detail, count(*) over()::int as total
          from ika_visit_requests v left join ika_listings l on l.id = v.listing_id where v.status = 'PENDING' order by v.created_at limit 5`, params: [] },
      { key: "expirations", module: null, screen: "expirations", label: "Annonces qui expirent sous 7 jours", sql: `select title, to_char(expires_at at time zone 'UTC', 'DD/MM/YYYY') as detail, count(*) over()::int as total
          from ika_listings where status = 'PUBLISHED' and expires_at >= $1 and expires_at < $1::timestamptz + interval '7 days' order by expires_at limit 5`, params: [now] },
      { key: "reclamations", module: "complaints", screen: "complaints", label: "Signalements d’annonces ouverts", sql: `select coalesce(l.title, 'Annonce') as title, to_char(r.created_at at time zone 'UTC', 'DD/MM/YYYY') as detail, count(*) over()::int as total
          from ika_reports r left join ika_listings l on l.id = r.listing_id where r.status in ('OPEN', 'IN_PROGRESS') order by r.created_at limit 5`, params: [] },
    ];
    const out = [];
    for (const b of blocks) {
      if (b.module ? !can(b.module) : !access.all) continue;
      const rows = await db.query(b.sql, b.params);
      out.push({ key: b.key, screen: b.screen, label: b.label, total: rows[0]?.total ?? 0, items: rows.map(({ title, detail }) => ({ title, detail })) });
    }
    return { date: isoDay(now), blocks: out };
  }

  async function digestText(adminId) {
    const d = await insights.audience(adminId, { days: "7" });
    const t = await today(adminId);
    return [`Résumé des 7 derniers jours — ${brand()}`, "",
      `Nouveaux membres : ${d.totals.new}`, `Membres actifs : ${d.totals.active}`, `Clients potentiels : ${d.totals.interested}`,
      ...d.funnel.slice(2).map((s) => `${s.label} (nouveaux inscrits) : ${s.value}`), "",
      "À faire :", ...t.blocks.map((b) => `- ${b.label} : ${b.total}`), "",
      "Détail dans l'Owner Center, écran « Clients & prospects »."].join("\n");
  }

  const digestState = async () => (await superadminSettings.get(DIGEST_KEY)) ?? {};

  async function getDigest(actorId) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const s = await digestState();
    return { enabled: s.enabled === true, emailReady: Boolean(sendEmail) };
  }

  async function setDigest(actorId, enabled) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    if (typeof enabled !== "boolean") throw badRequest("Choix invalide.");
    if (enabled && !sendEmail) throw badRequest("L'envoi d'e-mails n'est pas configuré sur le serveur.");
    // La semaine en cours est marquée faite : le premier résumé part le lundi suivant.
    await superadminSettings.set(actorId, DIGEST_KEY, { enabled, week: isoDay(weekStart(clock())) });
    await accounts.audit(actorId, "OWNER_DIGEST", null, enabled ? "activé" : "désactivé");
    return { enabled, emailReady: Boolean(sendEmail) };
  }

  async function testDigest(actorId) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    if (!sendEmail) throw badRequest("L'envoi d'e-mails n'est pas configuré sur le serveur.");
    const [me] = await db.query("select email from ika_users where id = $1", [actorId]);
    await sendEmail({ to: me.email, subject: `${brand()} : essai du résumé hebdomadaire`, text: await digestText(actorId) });
    return { ok: true };
  }

  /** Appelé par un minuteur : envoie au plus un résumé par semaine, même avec plusieurs instances. */
  async function runWeeklyDigest() {
    if (!sendEmail) return { sent: 0 };
    const start = weekStart(clock());
    if (clock() < start) return { sent: 0 };
    const week = isoDay(start);
    const claimed = await db.query(`update ika_superadmin_settings set value = jsonb_set(value, '{week}', to_jsonb($2::text))
      where key = $1 and value->>'enabled' = 'true' and coalesce(value->>'week', '') < $2 returning key`, [DIGEST_KEY, week]);
    if (!claimed.length) return { sent: 0 };
    let sent = 0;
    for (const admin of await superadmins()) {
      if (!admin.email) continue;
      try { await sendEmail({ to: admin.email, subject: `${brand()} : résumé de la semaine`, text: await digestText(admin.id) }); sent += 1; }
      catch (error) { logger?.error?.("resume_hebdo_echec", { error: String(error?.message ?? error) }); }
    }
    return { sent };
  }

  return { getPreferences, setPreferences, logExport, followProspect, setFollowUp, today, getDigest, setDigest, testDigest, runWeeklyDigest };
}
