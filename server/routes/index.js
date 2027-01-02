import { byteRange } from "../lib/voice.js";
import { CRITERIA } from "../lib/certification-criteria.js";
import { createLoginGuard } from "../lib/login-guard.js";
import { createDedupe, premiumOrigin } from "../lib/analytics-events.js";
import { leadsToPdf, moderationAuditToPdf } from "../lib/table-pdfs.js";
import { buildPdf } from "../lib/simple-pdf.js";
import { buildXlsx } from "../lib/xlsx.js";
import { POLICY_KEY, normalizePolicy } from "../lib/payment-policy.js";
import { STAR_POLICY_KEY, normalizeStarPolicy } from "../lib/star-badge-policy.js";
import { CONSENT_SERVICES_KEY, normalizeConsentServices, publicConsentServices } from "../lib/consent-services.js";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { AppError, badRequest, forbidden } from "../lib/errors.js";
import { sha256 } from "../lib/security.js";
import { normalizePhone } from "../lib/rules.js";
import { clean, readDraft } from "../lib/web.js";
import { formatReceiptEmail } from "../lib/receipt-email.js";
import { ficheHtml } from "../lib/fiche.js";
import { appFailPage, appReturnPage, authorizationUrl, clearedStateCookie, exchangeCode, fetchProfile, newState, packState, readStateCookie, safeNext, sameState, stateCookie, verifyIdToken } from "../lib/google-oauth.js";
import { brand, brandSlug } from "../lib/brand.js";

const LOGIN_FAIL_WINDOW_MS = 15 * 60_000;
const MAX_CAMPAIGN_VIDEO_BYTES = 50 * 1024 * 1024;

function readCampaignVideoBody(req, res, next) {
  const mimeType = String(req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  if (!["video/mp4", "video/webm"].includes(mimeType)) {
    req.resume();
    return next(badRequest("Formats vidéo acceptés : MP4 et WebM."));
  }
  let size = 0;
  let rejected = false;
  const chunks = [];
  req.on("data", (chunk) => {
    if (rejected) return;
    size += chunk.length;
    if (size > MAX_CAMPAIGN_VIDEO_BYTES) {
      rejected = true;
      chunks.length = 0;
      req.resume();
      next(badRequest("La vidéo ne doit pas dépasser 50 Mo."));
      return;
    }
    chunks.push(chunk);
  });
  req.on("end", () => {
    if (rejected) return;
    req.body = Buffer.concat(chunks);
    next();
  });
  req.on("error", () => {
    if (!rejected) next(badRequest("Le fichier vidéo n'a pas pu être lu."));
  });
}

export function buildRoutes({ services, config, limiter, logger, counters, requireUser, setSession, clearSession }) {

  /** Vrai la première fois en 24 heures pour cette clé (mémoire du serveur). */
  const firstToday = (key) => { try { limiter.hit(key, 1, 24 * 60 * 60_000); return true; } catch { return false; } };

  /** Lecture d'un écran commun : un compte non concerné reçoit une valeur vide plutôt qu'un refus dans la console. */
  const notForThisAccount = (empty) => (error) => { if (error?.status === 403) return empty; throw error; };

  const loginGuard = createLoginGuard({ db: services.db, limiter, windowMs: LOGIN_FAIL_WINDOW_MS });

  // Garde par module : SUPERADMIN global, ADMIN sur délégation explicite, MODERATOR limité au module moderation.
  async function requireOwnerGate(req, module) {
    const userId = requireUser(req);
    if (!(await services.ownerDelegations.gate(userId, module))) throw forbidden("Accès refusé à ce module.", "MODULE_NOT_DELEGATED");
    return userId;
  }
  // Contrôle d'accès Owner Center avec délégation (DEC-003)
  async function requireOwnerModule(req, module) {
    const userId = requireUser(req);
    // Une liste de modules signifie « l'un d'eux suffit » : réservé aux lectures partagées entre deux écrans.
    let ok = false;
    for (const m of [module].flat()) ok = ok || await services.ownerDelegations.canAccess(userId, m);
    if (!ok) throw forbidden("Accès refusé à ce module.", "MODULE_NOT_DELEGATED");
    return userId;
  }
  // Les modérateurs traitent les pièces personnelles via moderation ; les dossiers Agence relèvent du module trust délégué.
  async function requireTrustAccess(req) {
    const userId = requireUser(req);
    const profile = await services.accounts.requireStaff(userId, "MODERATOR");
    const module = profile.staff_role === "MODERATOR" ? "moderation" : "trust";
    const allowed = profile.staff_role === "MODERATOR"
      ? await services.ownerDelegations.gate(userId, module)
      : await services.ownerDelegations.canAccess(userId, module);
    if (!allowed) throw forbidden("Accès refusé à ce module.");
    return userId;
  }

  const { userCenter, featuredRequests, premiumRequests, starBadge, accounts, listings, moderation, moderationAudit, crm, whatsapp, superadminSettings, trust, engagement, imports, seo, payments, rights, reviews, notifier, notificationBilling, geo, advertiserProfiles, analytics, stats, homepageSettings, siteHeader, homeForms, partners, places, ownerCenter, observatory, advertiserCenter, advertiserApplications, campaignModeration } = services;
  // Événement d'usage : meilleur effort, jamais bloquant, éteint par défaut (voir services/analytics.js).
  const track = (req, type, fields) => analytics?.emit(type, fields, req);
  const router = Router();
  const isRepeat = createDedupe(); // doublons rapprochés de la mesure envoyée par le navigateur (10 s)
  const id = (req) => clean(req.params.id, 80);

  // Coupures de modules (CRM, Premium) : contrôle côté serveur, pour tous les comptes, Super Administrateur compris.
  const crmWhatsapp = services.crmWhatsapp;
  const moduleGate = (key) => async (_req, _res, next) => { await services.modules.assertOpen(key); next(); };
  router.use(["/me/crm", "/me/whatsapp"], moduleGate("crm"));
  const premiumGate = moduleGate("premium"); // placé sur chaque route concernée
  // Commentaires, avis, messagerie : seuls la publication et l'envoi sont fermés. Lecture, suppression, signalement, blocage et modération restent ouverts.
  const commentsGate = moduleGate("comments");
  const reviewsGate = moduleGate("reviews");
  const messagingGate = moduleGate("messaging");
  // Restent ouverts quand Premium est coupé : historique, factures, retrait d'une demande, webhook du fournisseur, traitement par l'équipe.

  // Images publiques stockées durablement dans PostgreSQL/Neon, jamais sur le disque éphémère Render.
  router.get("/media/:id", async (req, res) => {
    const fileId = id(req);
    // Le contenu d'un fichier ne change jamais pour un identifiant donné : l'identifiant sert d'ETag.
    const etag = `"${fileId}"`;
    const sameTag = String(req.headers["if-none-match"] ?? "").split(",").some((t) => t.trim() === etag);
    // Les droits sont toujours revérifiés ; seule la lecture du contenu binaire est évitée sur un 304.
    let file = await listings.publicImage(fileId, req.user?.id ?? null, { metaOnly: sameTag });
    if (!file) return res.status(404).json({ error: "Fichier introuvable." });
    // Image non publique : jamais de 304, le contenu est relu en entier.
    if (sameTag && !file.is_public) file = await listings.publicImage(fileId, req.user?.id ?? null);
    if (!file) return res.status(404).json({ error: "Fichier introuvable." });
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Vary", "Cookie");
    if (file.is_public) {
      // Image d'une annonce publiée : le navigateur la garde 5 minutes (cache privé, jamais partagé), puis revalide.
      res.setHeader("Cache-Control", "private, max-age=300, must-revalidate");
      res.setHeader("ETag", etag);
    } else {
      // Annonce non publiée, vue par son propriétaire ou le personnel : jamais de cache.
      res.setHeader("Cache-Control", "private, no-store");
    }
    if (file.is_public && sameTag) return res.status(304).end();
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Length", Buffer.byteLength(file.content));
    res.end(file.content);
  });

  // Médias de campagnes : bucket Supabase privé ; seuls le propriétaire, le personnel habilité
  // ou le public pendant une diffusion payée et active peuvent lire le fichier.
  router.get("/campaign-media/:ownerId/:campaignId/:fileName", async (req, res) => {
    const media = await campaignModeration.getMedia(
      req.user?.id ?? null,
      clean(req.params.ownerId, 100),
      clean(req.params.campaignId, 100),
      clean(req.params.fileName, 80),
    );
    if (!media) return res.status(404).json({ error: "Fichier publicitaire introuvable." });
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Vary", "Cookie");
    res.setHeader("Content-Type", media.mimeType || "application/octet-stream");
    res.setHeader("Cache-Control", media.is_public ? "private, max-age=300, must-revalidate" : "private, no-store");
    const buffer = media.buffer;
    let start = 0;
    let end = buffer.length - 1;
    if (String(media.mimeType || "").startsWith("video/")) {
      res.setHeader("Accept-Ranges", "bytes");
      const range = String(req.headers.range || "");
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) {
          res.setHeader("Content-Range", `bytes */${buffer.length}`);
          return res.status(416).end();
        }
        if (!match[1]) {
          const suffix = Number(match[2]);
          if (!Number.isSafeInteger(suffix) || suffix <= 0) {
            res.setHeader("Content-Range", `bytes */${buffer.length}`);
            return res.status(416).end();
          }
          start = Math.max(0, buffer.length - suffix);
        } else {
          start = Number(match[1]);
          if (match[2]) end = Number(match[2]);
        }
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= buffer.length || end < start) {
          res.setHeader("Content-Range", `bytes */${buffer.length}`);
          return res.status(416).end();
        }
        end = Math.min(end, buffer.length - 1);
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${buffer.length}`);
      }
    }
    res.setHeader("Content-Length", end - start + 1);
    res.end(buffer.subarray(start, end + 1));
  });

  // Erreurs vues par le navigateur : message et lieu seulement, 20 par heure et par adresse (en mémoire).
  router.post("/client-error", (req, res) => {
    limiter.hit(`cerr:${req.ip}`, 20, 60 * 60_000);
    counters.clientErrors += 1;
    logger.warn("erreur_navigateur", { message: clean(req.body?.message, 300), source: clean(req.body?.source, 200), page: clean(req.body?.page, 80) });
    res.status(204).end();
  });

  // ---------- Compte et session ----------
  router.post("/auth/register", async (req, res) => {
    limiter.hit(`auth:${req.ip}`, 10, 10 * 60_000);
    const { token, user } = await accounts.register(req.body ?? {});
    track(req, "user_registered", { userId: user.id });
    // Lien ou code d'un apporteur d'affaires (Phase 4) : au mieux, jamais bloquant pour l'inscription.
    if (req.body?.referralCode) await services.referrals.claimAtSignup(user.id, req.body.referralCode, req.body.referralOrigin);
    ownerCenter?.recordSecurity("REGISTER", { userId: user.id }, req);
    setSession(res, token);
    res.status(201).json({ user });
  });

  router.post("/auth/login", async (req, res) => {
    limiter.hit(`auth:${req.ip}`, 10, 10 * 60_000);
    // Frein par compte (en plus du frein par adresse) : voir lib/login-guard.js. L'e-mail inconnu compte pareil : rien ne révèle si le compte existe.
    const loginIdentifier = String(req.body?.identifier ?? req.body?.email ?? "").trim();
    const normalizedLoginIdentifier = normalizePhone(loginIdentifier) ?? loginIdentifier.replace(/^@/, "").toLowerCase();
    const attempt = await loginGuard.reserve(`loginfail:${sha256(normalizedLoginIdentifier.slice(0, 200))}`, req.ip);
    let result;
    try {
      result = await accounts.login(req.body ?? {});
    } catch (error) {
      if (error instanceof AppError && error.status === 401) { await attempt.failed(); ownerCenter?.recordSecurity("LOGIN_FAILED", {}, req); }
      else await attempt.cancel();
      throw error;
    }
    await attempt.succeeded();
    const { token, user } = result;
    track(req, "user_login", { userId: user.id });
    ownerCenter?.recordSecurity("LOGIN", { userId: user.id }, req);
    setSession(res, token);
    res.json({ user });
  });

  // ---------- Connexion avec Google (flux « code » côté serveur) ----------
  // Retour vers l'accueil (#/) ou la page demandée ; les erreurs reviennent sur /#/connexion?google=<code>.
  const googleBack = (path) => `/#${path}`;
  router.get("/auth/google", (req, res) => {
    limiter.hit(`oauth:${req.ip}`, 20, 10 * 60_000);
    res.setHeader("Cache-Control", "no-store");
    if (!config.google?.enabled) return res.redirect(302, googleBack("/connexion?google=indisponible"));
    // Liaison depuis « Mon profil » : compte déjà connecté, conditions déjà acceptées.
    if (req.query.link === "1") {
      if (!req.user) return res.redirect(302, googleBack("/connexion?google=connexion-requise"));
      const state = newState();
      res.setHeader("Set-Cookie", stateCookie(packState({ s: state, n: "/profil", t: 0, l: 1, a: 0 }), config));
      return res.redirect(302, authorizationUrl({ clientId: config.google.clientId, redirectUri: config.google.redirectUri, state }));
    }
    if (!["1", "all"].includes(req.query.terms)) return res.redirect(302, googleBack("/connexion?google=conditions"));
    if (req.query.app === "1" && !config.google.appBrowserLogin) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(appFailPage("indisponible"));
    }
    const state = newState();
    // a = 1 : connexion lancée depuis l'application Android (retour par ticket, voir /auth/app-handoff).
    res.setHeader("Set-Cookie", stateCookie(packState({ s: state, n: safeNext(req.query.next), t: req.query.terms === "all" || req.query.consent === "all" ? 2 : 1, l: 0, a: req.query.app === "1" ? 1 : 0 }), config));
    res.redirect(302, authorizationUrl({ clientId: config.google.clientId, redirectUri: config.google.redirectUri, state }));
  });

  router.get("/auth/google/callback", async (req, res) => {
    limiter.hit(`oauth:${req.ip}`, 20, 10 * 60_000);
    res.setHeader("Cache-Control", "no-store");
    const saved = readStateCookie(req.headers.cookie);
    const linking = saved?.l === 1;
    const fail = (code) => {
      res.setHeader("Set-Cookie", clearedStateCookie());
      if (saved?.a === 1 && !linking) { // connexion lancée depuis l'application : on explique l'échec ici, sans ouvrir le site (peut-être connecté à un autre compte)
        res.status(200);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(appFailPage(code));
      }
      return res.redirect(302, googleBack(`${linking ? "/profil" : "/connexion"}?google=${code}`));
    };
    if (!config.google?.enabled) return fail("indisponible");
    if (req.query.error) return fail("refus");
    if (!saved || !sameState(req.query.state, saved.s)) return fail("etat");
    try {
      const accessToken = await exchangeCode({ code: String(req.query.code ?? ""), clientId: config.google.clientId, clientSecret: config.google.clientSecret, redirectUri: config.google.redirectUri });
      const profile = await fetchProfile(accessToken);
      if (linking) {
        if (!req.user) return fail("connexion-requise");
        await accounts.linkGoogle(req.user.id, profile);
        ownerCenter?.recordSecurity("GOOGLE_LINK", { userId: req.user.id }, req);
        res.setHeader("Set-Cookie", clearedStateCookie());
        return res.redirect(302, googleBack("/profil?google=lie"));
      }
      if (saved.a === 1) {
        // Application : aucune session dans le navigateur ; un ticket à usage unique ramène l'application à la session.
        const { user } = await accounts.loginWithGoogle(profile, { acceptTerms: saved.t >= 1, dataConsent: saved.t === 2 ? "all" : "essential", session: false });
        track(req, "user_login", { userId: user.id });
        ownerCenter?.recordSecurity("LOGIN", { userId: user.id }, req);
        const ticket = await accounts.issueLoginTicket(user.id);
        res.setHeader("Set-Cookie", clearedStateCookie());
        res.status(200);
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(appReturnPage(ticket));
      }
      const { token, user } = await accounts.loginWithGoogle(profile, { acceptTerms: saved.t >= 1, dataConsent: saved.t === 2 ? "all" : "essential" });
      track(req, "user_login", { userId: user.id });
      ownerCenter?.recordSecurity("LOGIN", { userId: user.id }, req);
      setSession(res, token);
      res.append("Set-Cookie", clearedStateCookie());
      res.redirect(302, googleBack(saved.n));
    } catch (error) {
      logger.warn("connexion_google_echec", { status: error?.status ?? 0, liaison: linking });
      const code = linking
        ? (error?.status === 409 ? "deja-lie" : error?.status === 400 ? "email-different" : "echec")
        : (error?.status === 409 ? "compte-existant" : error?.status === 400 ? "conditions" : error?.status === 403 ? "bloque" : "echec");
      fail(code);
    }
  });

  // Application Android (connexion native) : le jeton Google obtenu par le sélecteur de compte est vérifié ici,
  // puis la session est posée dans la WebView par le cookie de la réponse. Pas de navigateur.
  router.post("/auth/google/native", async (req, res) => {
    limiter.hit(`oauth:${req.ip}`, 20, 10 * 60_000);
    res.setHeader("Cache-Control", "no-store");
    if (!config.google?.enabled) return res.status(503).json({ error: "La connexion avec Google n'est pas disponible pour le moment.", code: "indisponible" });
    const idToken = String(req.body?.idToken ?? "").slice(0, 4096);
    if (!idToken) return res.status(400).json({ error: "La connexion Google a échoué. Réessayez.", code: "echec" });
    if (req.body?.terms !== true) return res.status(400).json({ error: "Acceptez les conditions pour continuer.", code: "conditions" });
    try {
      const profile = await verifyIdToken(idToken, config.google.clientId);
      const { token, user } = await accounts.loginWithGoogle(profile, { acceptTerms: true, dataConsent: req.body?.dataConsent === "all" ? "all" : "essential" });
      track(req, "user_login", { userId: user.id });
      ownerCenter?.recordSecurity("LOGIN", { userId: user.id }, req);
      setSession(res, token);
      res.json({ ok: true });
    } catch (error) {
      logger.warn("connexion_google_native_echec", { status: error?.status ?? 0 });
      const code = error?.status === 409 ? "compte-existant" : error?.status === 400 ? "conditions" : error?.status === 403 ? "bloque" : "echec";
      const known = Number(error?.status) >= 400 && Number(error?.status) < 500;
      res.status(known ? error.status : 401).json({
        error: known ? error.message : "La connexion Google a échoué. Réessayez, ou utilisez votre mot de passe.",
        code,
      });
    }
  });

  // Application Android : le ticket (60 s, une fois) ouvre la session dans la WebView de l'application.
  router.get("/auth/app-handoff", async (req, res) => {
    limiter.hit(`handoff:${req.ip}`, 20, 10 * 60_000);
    res.setHeader("Cache-Control", "no-store");
    try {
      // Seule la WebView de l'application (agent « IkaSoApp/… ») échange un ticket, et jamais par-dessus une session ouverte :
      // un lien envoyé par un tiers ne doit pas connecter quelqu'un au compte de ce tiers.
      if (!config.google?.appBrowserLogin) return res.redirect(302, "/");
      if (!/\bIkaSoApp\//.test(String(req.headers?.["user-agent"] ?? ""))) throw forbidden("Lien réservé à l'application.");
      if (req.user) return res.redirect(302, "/");
      const { token } = await accounts.consumeLoginTicket(req.query.ticket);
      setSession(res, token);
      res.redirect(302, "/");
    } catch (error) {
      res.redirect(302, googleBack("/connexion?google=ticket-expire"));
    }
  });

  // Mot de passe oublié : réponse identique que le compte existe ou non ; frein par IP et identifiant normalisé.
  router.post("/auth/forgot", async (req, res) => {
    limiter.hit(`forgot:${req.ip}`, 10, 60 * 60_000);
    const raw = String(req.body?.identifier ?? req.body?.email ?? "").trim();
    const normalized = normalizePhone(raw) ?? raw.toLowerCase();
    limiter.hit(`forgotid:${sha256(normalized.slice(0, 200))}`, 5, 60 * 60_000);
    res.json(await accounts.requestPasswordReset(req.body ?? {}));
  });
  router.post("/auth/reset", async (req, res) => {
    limiter.hit(`reset:${req.ip}`, 10, 60 * 60_000);
    res.json(await accounts.resetPassword(req.body ?? {}));
  });
  router.post("/staff/accounts/:id/reset-link", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await accounts.staffResetLink(await requireOwnerModule(req, "users"), id(req)));
  });

  router.post("/auth/logout", async (req, res) => {
    if (req.user) { track(req, "user_logout", { userId: req.user.id }); ownerCenter?.recordSecurity("LOGOUT", { userId: req.user.id }, req); }
    await accounts.logout(req.sessionToken);
    clearSession(res);
    res.json({ ok: true });
  });

  // Visiteur anonyme : { user: null } (pas une erreur).
  router.get("/me", async (req, res) => {
    if (!req.user) return res.json({ user: null });
    res.json({ user: req.user, meta: await accounts.me(req.user.id) });
  });

  router.post("/me/otp", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`otp:${req.ip}`, 20, 60 * 60_000);
    res.json(await accounts.requestOtp(userId, req.body ?? {}));
  });

  router.post("/me/otp/verify", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`otpv:${userId}`, 20, 60 * 60_000);
    const out = await accounts.verifyOtp(userId, req.body?.code);
    track(req, "verification_completed", { userId, metadata: { from: "phone" } });
    res.json(out);
  });

  // Retrait du lien Google (refusé sans mot de passe, voir accounts.unlinkGoogle).
  router.delete("/me/google", async (req, res) => {
    res.json(await accounts.unlinkGoogle(requireUser(req)));
  });

  // Boutons de connexion affichés selon la configuration (aucun secret).
  router.get("/config/advertiser", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json({ applicationRequired: (await services.ruleExceptions.official()).advertiserApplicationRequired }); });
  router.get("/config/auth", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ google: Boolean(config.google?.enabled) });
  });

  router.get("/config/map", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ mapbox: config.mapbox?.token ? { token: config.mapbox.token } : null });
  });

  // ---------- Mesure de page vue (aucun identifiant visiteur/session sans décision juridique) ----------
  router.post("/e", (req, res) => {
    limiter.hit(`event:${req.ip}`, 30, 60_000);
    const pagePath = String(req.body?.pagePath ?? "/").split("?")[0].split("#")[0];
    if (!pagePath.startsWith("/") || pagePath.length > 160) return res.status(400).json({ error: "Page invalide." });
    if (!isRepeat(`vue|${req.ip}|${req.get?.("user-agent") ?? ""}|${pagePath}`)) track(req, "page_view", { pagePath });
    res.status(204).end();
  });

  // ---------- Catalogue public ----------
  router.get("/listings", async (req, res) => {
    const q = req.query;
    res.json(
      await listings.listPublic({
        transaction: clean(q.transaction), category: clean(q.category), zone: clean(q.zone, 120),
        maxPrice: q.maxPrice, minPrice: q.minPrice, minSurface: q.minSurface, bedrooms: q.bedrooms,
        query: clean(q.q, 80), sort: clean(q.sort, 20), limit: q.limit, offset: q.offset,
      }),
    );
  });


  // ---------- Insights CRM (E10) ----------
  router.get("/me/crm/insights", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const userId = requireUser(req);
    const stats = await crm.stats(userId);
    const leads = await crm.list(userId, { limit: 200 });
    const bySourceConv = {};
    for (const l of leads) {
      const src = l.source || "unknown";
      if (!bySourceConv[src]) bySourceConv[src] = { total: 0, won: 0 };
      bySourceConv[src].total++;
      if (l.status === "WON") bySourceConv[src].won++;
    }
    const conversionBySource = Object.fromEntries(
      Object.entries(bySourceConv).map(([k, v]) => [k, v.total ? Math.round(v.won / v.total * 100) : 0])
    );
    const toRelaunch = leads.filter(l =>
      (l.score || 0) >= 50 && ["NEW", "CONTACTED"].includes(l.status)
    ).slice(0, 10);
    res.json({
      ...stats,
      conversionBySource,
      toRelaunch: toRelaunch.map(l => ({ id: l.id, score: l.score, status: l.status, source: l.source, contact_name: l.contact_name })),
    });
  });

router.get("/listings/:id", async (req, res) => {
    const listing = await listings.getPublic(id(req));
    track(req, "listing_view", { listingId: listing?.id ?? id(req), userId: req.user?.id });
    res.json(listing);
  });
  // Durée de visionnage d'une fiche (secondes d'affichage réel, envoyées à la sortie de la page). Anonyme sauf accord du compte.
  router.post("/listings/:id/dwell", async (req, res) => {
    limiter.hit(`dwell:${req.ip}`, 60, 60_000);
    const seconds = Math.round(Number(req.body?.seconds));
    if (Number.isFinite(seconds) && seconds >= 2 && seconds <= 1800 && !isRepeat(`duree|${req.ip}|${req.get?.("user-agent") ?? ""}|${id(req)}|${seconds}`)) {
      // Une durée n'est comptée que pour une annonce qui existe ; une erreur de base ne gêne jamais la page.
      const known = await Promise.resolve(analytics?.listingExists?.(id(req))).catch(() => false);
      if (known) track(req, "listing_dwell", { listingId: id(req), userId: req.user?.id, metadata: { seconds } });
    }
    res.status(204).end();
  });
  router.get("/listings/:id/similar", async (req, res) => res.json(await listings.similarPublic(id(req))));
  router.get("/listings/:id/comments", async (req, res) => res.json(await listings.listComments(id(req))));

  // ---------- Cartographie immobilière : position GPS et parcelle (voir server/services/geo.js) ----------
  // Publique : renvoie { geo: null } sauf si l'annonceur a choisi d'afficher la position exacte d'une annonce publiée.
  router.get("/listings/:id/geo", async (req, res) => res.json(await geo.getPublic(id(req))));
  router.get("/me/geo", async (req, res) => res.json(await geo.mine(requireUser(req), { category: clean(req.query.category, 20) })));
  router.get("/me/listings/:id/geo", async (req, res) => res.json(await geo.getMine(requireUser(req), id(req))));
  router.post("/me/listings/:id/geo", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`geo:${userId}`, 60, 60 * 60_000);
    res.json(await geo.save(userId, id(req), { point: req.body?.point, polygon: req.body?.polygon, isPublic: req.body?.isPublic }));
  });
  router.post("/me/listings/:id/geo/delete", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`geo:${userId}`, 60, 60 * 60_000);
    res.json(await geo.remove(userId, id(req), { confirm: req.body?.confirm }));
  });

  // ---------- CRM leads (E07) ----------
  router.get("/me/crm/leads", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await crm.list(requireUser(req), {
      status: clean(req.query.status, 20) || undefined,
      limit: Number(req.query.limit) || 100,
      offset: Number(req.query.offset) || 0,
    }));
  });
  router.get("/me/crm/leads.pdf", async (req, res) => {
    const leads = await crm.list(requireUser(req), { status: clean(req.query.status, 20) || undefined, limit: 500, offset: 0 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=leads.pdf");
    res.setHeader("Cache-Control", "no-store");
    res.send(leadsToPdf(leads));
  });
  router.get("/me/crm/stats", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await crm.stats(requireUser(req)));
  });

  // ---------- Rappel leads chauds non traités (E08) ----------
  router.post("/me/crm/remind-hot", async (req, res) => {
    const userId = requireUser(req);
    const leads = await crm.list(userId, { status: "NEW", limit: 50 });
    const hot = leads.filter(l => (l.score || 0) >= 80);
    // Un rappel par jour au plus : sinon les notifications et les e-mails se répètent à volonté.
    if (hot.length && !firstToday(`remindhot:${userId}`)) return res.json({ reminded: 0 });
    if (hot.length) {
      // Notification dans l'application, puis e-mail si la personne l'a activé (jamais de SMS ni de WhatsApp : payants).
      await engagement.notify(userId, {
        kind: "CRM_LEAD",
        title: `${hot.length} lead(s) chaud(s) en attente`,
        body: `Vous avez ${hot.length} lead(s) prioritaire(s) non traité(s).`,
      }).catch(() => {});
    }
    res.json({ reminded: hot.length });
  });

  router.post("/me/crm/leads", async (req, res) => {
    const userId = requireUser(req);
    const created = await crm.create(userId, {
      listingId: clean(req.body?.listingId, 80),
      contactName: clean(req.body?.contactName, 120),
      contactPhone: clean(req.body?.contactPhone, 40),
      contactEmail: clean(req.body?.contactEmail, 120),
      source: clean(req.body?.source, 30) || "manual",
      status: clean(req.body?.status, 20) || "NEW",
      notes: clean(req.body?.notes, 2000),
    });
    // Notification nouveau lead (E08)
    if (created) {
      const isHot = (created.score || 0) >= 80;
      await engagement.notify(userId, {
        kind: "CRM_LEAD",
        title: isHot ? "Lead chaud" : "Nouveau lead",
        body: isHot
          ? `Un lead prioritaire (${created.score}) vient d'arriver.`
          : "Un nouveau lead a été ajouté à votre CRM.",
      }).catch(() => {});
    }
    res.status(201).json(created);
  });
  router.get("/me/crm/leads/:id", async (req, res) => {
    const row = await crm.get(requireUser(req), id(req));
    if (!row) return res.status(404).json({ error: "Lead introuvable" });
    res.json(row);
  });
  router.put("/me/crm/leads/:id", async (req, res) => {
    const updated = await crm.update(requireUser(req), id(req), {
      contactName: clean(req.body?.contactName, 120),
      contactPhone: clean(req.body?.contactPhone, 40),
      contactEmail: clean(req.body?.contactEmail, 120),
      status: clean(req.body?.status, 20),
      notes: clean(req.body?.notes, 2000),
      listingId: clean(req.body?.listingId, 80),
    });
    if (!updated) return res.status(404).json({ error: "Lead introuvable" });
    res.json(updated);
  });


  // ---------- WhatsApp Business (E07) ----------
  router.get("/webhooks/whatsapp", (req, res) => {
    const challenge = whatsapp.verifyWebhook(
      req.query["hub.mode"],
      req.query["hub.verify_token"],
      req.query["hub.challenge"]
    );
    if (challenge) return res.status(200).send(challenge);
    res.sendStatus(403);
  });

  router.post("/webhooks/whatsapp", async (req, res) => {
    // Signature Meta (X-Hub-Signature-256) vérifiée sur le texte exact reçu, avant tout traitement.
    const sig = whatsapp.verifySignature(req.rawBody, req.headers["x-hub-signature-256"]);
    if (sig === "not_configured") return res.sendStatus(503);
    if (sig !== "ok") return res.sendStatus(401);
    // Répondre vite à Meta
    res.sendStatus(200);
    try {
      const messages = whatsapp.parseIncoming(req.body);
      for (const msg of messages) {
        logger?.info?.("WhatsApp incoming", { from: msg.from, type: msg.type });
        if (!msg.from || !msg.text) continue;
        await crmWhatsapp.receive(msg.from, msg.text);
      }
    } catch (e) {
      logger?.error?.("WhatsApp webhook error", e);
    }
  });

  router.post("/me/crm/leads/:id/whatsapp", async (req, res) => {
    const userId = requireUser(req);
    const lead = await crm.get(userId, id(req));
    if (!lead) return res.status(404).json({ error: "Lead introuvable" });
    if (!lead.contact_phone) return res.status(400).json({ error: "Pas de téléphone sur ce lead" });
    if (!whatsapp.isConfigured()) return res.status(503).json({ error: "WhatsApp Business non configuré" });
    const text = clean(req.body?.text, 1000) || "Bonjour, suite à votre intérêt sur " + brand() + ".";
    const messageId = await crmWhatsapp.sendText(userId, lead, text);
    // Journaliser dans les notes du lead
    await crm.update(userId, id(req), {
      notes: (lead.notes ? lead.notes + "\n" : "") + `[WhatsApp envoyé] ${text.slice(0, 200)}`,
    }).catch(() => {});
    res.json({ ok: true, messageId });
  });

  router.get("/me/whatsapp/templates", async (req, res) => {
    const userId = requireUser(req);
    if (!whatsapp.isConfigured()) return res.status(503).json({ error: "WhatsApp non configuré" });
    res.json(await crmWhatsapp.listTemplates(userId));
  });

  router.post("/me/crm/leads/:id/whatsapp-template", async (req, res) => {
    const userId = requireUser(req);
    const lead = await crm.get(userId, id(req));
    if (!lead) return res.status(404).json({ error: "Lead introuvable" });
    if (!lead.contact_phone) return res.status(400).json({ error: "Pas de téléphone" });
    if (!whatsapp.isConfigured()) return res.status(503).json({ error: "WhatsApp non configuré" });
    const name = clean(req.body?.template, 80);
    if (!name) return res.status(400).json({ error: "Nom de template requis" });
    const messageId = await crmWhatsapp.sendTemplate(userId, lead, name, clean(req.body?.language, 10) || "fr", req.body?.components || []);
    await crm.update(userId, id(req), {
      notes: (lead.notes ? lead.notes + "\n" : "") + `[Template WhatsApp] ${name}`,
    }).catch(() => {});
    res.json({ ok: true, messageId });
  });

  // ---------- Biens (DEC-004) ----------
  router.get("/me/properties", async (req, res) => {
    res.json(await services.properties.mine(requireUser(req)));
  });
  router.post("/me/properties", async (req, res) => {
    const userId = requireUser(req);
    const title = String(req.body?.title || "").trim();
    if (!title) return res.status(400).json({ error: "Titre requis" });
    res.json(await services.properties.create(userId, req.body));
  });
  router.get("/me/properties/:id", async (req, res) => {
    const row = await services.properties.get(requireUser(req), id(req));
    if (!row) return res.status(404).json({ error: "Bien introuvable" });
    res.json(row);
  });

  // Fiche imprimable (HTML, propriétaire seulement, jamais mise en cache ni indexée).
  router.get("/me/listings/:id/fiche", async (req, res) => {
    const { geo: shape, listing } = await geo.fiche(requireUser(req), id(req));
    res.status(200).setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    // Jamais de fond Mapbox côté serveur : le paramètre d'URL n'est pas une preuve de consentement.
    // La page charge le fond elle-même, seulement si le consentement « Cartes » est enregistré dans ce navigateur (public/js/fiche.js).
    res.end(ficheHtml({ geo: shape, listing }));
  });
  router.get("/staff/listings/:id/geo", async (req, res) => res.json(await geo.getForStaff(requireUser(req), id(req))));

  // ---------- Annonceur ----------
  router.get("/me/listings", async (req, res) => res.json(await listings.listMine(requireUser(req))));
  router.get("/me/listings/:id", async (req, res) => res.json(await listings.getOwn(requireUser(req), id(req))));
  router.get("/me/favorites", async (req, res) => res.json(await listings.listFavorites(requireUser(req))));

  // Brouillon « nouvelle annonce » : un par compte, remplacé à chaque enregistrement automatique.
  router.get("/me/draft", async (req, res) => res.json(await listings.getDraft(requireUser(req))));
  router.put("/me/draft", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`draft:${userId}`, 120, 10 * 60_000);
    res.json(await listings.saveDraft(userId, req.body));
  });
  router.delete("/me/draft", async (req, res) => res.json(await listings.deleteDraft(requireUser(req))));

  router.post("/listings", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`create:${userId}`, 10, 60 * 60_000);
    const draft = readDraft(req.body);
    // Coût d'entrée coupé : rien de nouveau n'est enregistré.
    if (!(await services.modules.isOpen("entryCost"))) Object.assign(draft, { depositMonths: null, advanceMonths: null, agencyFee: null });
    const created = await listings.create(userId, draft);
    const propertyId = clean(req.body?.propertyId, 80) || clean(req.body?.property_id, 80);
    if (propertyId && created?.id) {
      await services.properties.linkListing(userId, propertyId, created.id).catch(() => {});
    }
    if (created?.id) await services.requestsHub.notifyStaff({ kind: "LISTING_PENDING", title: `Annonce à valider : ${clean(draft?.title, 80) || "nouvelle annonce"}`, body: "Une annonce attend votre validation.", link: "/owner#/requests", exceptUserId: userId, module: "moderation" });
    track(req, "listing_created", { userId, listingId: created?.id });
    res.status(201).json(created);
  });

  router.put("/listings/:id", async (req, res) => {
    const userId = requireUser(req);
    const changes = readDraft(req.body);
    // Coût d'entrée coupé : les valeurs déjà saisies sont conservées telles quelles.
    if (!(await services.modules.isOpen("entryCost"))) Object.assign(changes, { depositMonths: null, advanceMonths: null, agencyFee: null, keepEntryCost: true });
    const out = await listings.update(userId, id(req), changes);
    const propertyId = clean(req.body?.propertyId, 80) || clean(req.body?.property_id, 80);
    if (propertyId) {
      await services.properties.linkListing(userId, propertyId, id(req)).catch(() => {});
    }
    track(req, "listing_updated", { userId, listingId: id(req) });
    res.json(out);
  });

  router.post("/listings/:id/outcome", async (req, res) => {
    const userId = requireUser(req);
    const outcome = clean(req.body?.outcome);
    const out = await listings.setOutcome(userId, id(req), outcome);
    if (outcome === "ARCHIVED") track(req, "listing_archived", { userId, listingId: id(req) });
    res.json(out);
  });

  // ---------- Engagement ----------
  router.post("/listings/:id/favorite", async (req, res) => {
    const userId = requireUser(req);
    const out = await listings.toggleFavorite(userId, id(req));
    track(req, out?.on ? "listing_favorite_added" : "listing_favorite_removed", { userId, listingId: id(req) });
    res.json(out);
  });

  router.post("/listings/:id/contact", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`contact:${userId}`, 30, 10 * 60_000);
    const whatsapp = req.body?.kind === "WHATSAPP";
    const source = whatsapp ? "WHATSAPP" : "CALL";
    const out = await listings.recordContact(userId, id(req), source);
    const cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => {
      const at = part.indexOf("="); return at < 0 ? ["", ""] : [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }).filter(([key]) => key));
    const attributedCampaign = clean(req.body?.campaignId, 80);
    const visitorId = clean(cookies.ika_ad_visitor, 80);
    if (attributedCampaign) {
      await stats.recordSponsoredContact(attributedCampaign, id(req), whatsapp ? "WHATSAPP" : "PHONE", /^[0-9a-f-]{36}$/i.test(visitorId) ? sha256(visitorId) : null).catch(() => false);
    }
    track(req, "contact_clicked", { userId, listingId: id(req), metadata: { from: "listing" } });
    track(req, whatsapp ? "whatsapp_clicked" : "phone_clicked", { userId, listingId: id(req), metadata: { from: "listing" } });
    // Création automatique d'un lead pour le propriétaire de l'annonce
    const ownerId = await listings.ownerOf(id(req)).catch(() => null);
    if (ownerId) {
      await crm.create(ownerId, {
        listingId: id(req),
        source,
        status: "NEW",
        notes: `Contact depuis la fiche annonce (${source})`,
      }).catch(() => {});
    }
    res.json(out);
  });

  router.post("/listings/:id/comments", commentsGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`comment:${userId}`, 10, 10 * 60_000);
    const comment = await listings.addComment(userId, id(req), clean(req.body?.body, 1000));
    track(req, "comment_created", { userId, listingId: id(req) });
    res.status(201).json(comment);
  });

  router.post("/listings/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`report:${userId}`, 10, 60 * 60_000);
    const out = await listings.report(userId, id(req), { reason: clean(req.body?.reason), details: clean(req.body?.details, 1000) });
    track(req, "report_created", { userId, listingId: id(req), metadata: { target: "listing" } });
    res.status(201).json(out);
  });

  // Consentement aux statistiques : disponible même collecte éteinte (le choix est enregistré d'avance).
  router.get("/me/analytics-consent", async (req, res) => res.json(await analytics.getConsent(requireUser(req))));
  router.put("/me/analytics-consent", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`consent:${userId}`, 20, 60 * 60_000);
    res.json(await analytics.setConsent(userId, req.body?.accepted === true));
  });

  // ---------- Profil public de l'annonceur et avis ----------
  // ---------- Annuaire des annonceurs et centre de contrôle Premium ----------
  router.get("/advertisers", async (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(await advertiserCenter.directory({ q: clean(req.query.q, 80), kind: clean(req.query.kind, 20), limit: req.query.limit, offset: req.query.offset }));
  });
  router.get("/advertisers/boosted-partners", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    const placementSettings = await superadminSettings.get("sponsored_placements").catch(() => null);
    if (placementSettings?.sidebar?.right === false) return res.json({ items: [], disabled: true });
    const directory = await advertiserCenter.directory({ kind: "boosted-certified", limit: 8, offset: 0 });
    return res.json({ items: directory.items.slice(0, 8) });
  });
  router.get("/me/score", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await advertiserCenter.myScore(requireUser(req))); });
  router.put("/me/identity", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`identity:${userId}`, 10, 60 * 60_000);
    res.json(await accounts.updateName(userId, req.body?.fullName));
  });
  router.get("/me/center/access", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json({ ...(await advertiserCenter.access(requireUser(req))), moduleOpen: await services.modules.isOpen("premium") }); });
  router.get("/me/center", premiumGate, async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await advertiserCenter.overview(requireUser(req), { days: Number(req.query.days) || 7 })); });
  router.get("/me/center/standard", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await advertiserCenter.standardOverview(requireUser(req))); });

  // Demandes pour devenir annonceur
  router.get("/me/featured-requests", async (req, res) => res.json(await featuredRequests.mine(requireUser(req))));
  router.post("/me/featured-requests", async (req, res) => res.status(201).json(await featuredRequests.create(requireUser(req), { listingId: clean(req.body?.listingId, 80), message: clean(req.body?.message, 500) })));
  router.get("/staff/featured-requests", async (req, res) => res.json(await featuredRequests.listForStaff(await requireOwnerGate(req, "moderation"), { status: req.query?.status === "DONE" ? "DONE" : "PENDING" })));
  router.post("/staff/featured-requests/:id/decision", async (req, res) => res.json(await featuredRequests.decide(await requireOwnerGate(req, "moderation"), id(req), { action: clean(req.body?.action, 10), note: clean(req.body?.note, 500), months: req.body?.months })));
  router.get("/me/advertiser-applications", async (req, res) => res.json(await advertiserApplications.listMine(requireUser(req))));
  router.post("/me/advertiser-applications", async (req, res) => res.status(201).json(await advertiserApplications.submit(requireUser(req), req.body ?? {})));
  router.post("/me/advertiser-applications/:id/reply", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`appreply:${userId}`, 10, 60 * 60_000);
    res.json(await advertiserApplications.reply(userId, id(req), clean(req.body?.message, 1000)));
  });
  router.post("/me/advertiser-applications/:id/documents", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`appdoc:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await advertiserApplications.addDocument(userId, id(req), { label: clean(req.body?.label, 30), fileData: String(req.body?.fileData ?? "").slice(0, 1_000_000) }));
  });
  router.post("/me/advertiser-applications/:id/documents/renew", async (req, res) => res.json(await advertiserApplications.renewDocuments(requireUser(req), id(req))));
  router.get("/staff/advertiser-applications/:id/documents/:documentId", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await advertiserApplications.viewDocument(await requireOwnerGate(req, "agencies"), id(req), clean(req.params.documentId, 80)));
  });
  router.get("/staff/advertiser-applications", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await advertiserApplications.listForStaff(await requireOwnerGate(req, "agencies"), { status: req.query.status || "PENDING" })); });
  router.post("/staff/advertiser-applications/:id/decide", async (req, res) => res.json(await advertiserApplications.decide(await requireOwnerGate(req, "agencies"), req.params.id, req.body ?? {})));
  // Campagnes publicitaires SPONSORED : soumission, historique, corrections et recours.
  router.get("/me/sponsored-campaigns", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await campaignModeration.listMine(requireUser(req)));
  });
  router.post("/me/sponsored-campaigns", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-submit:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await campaignModeration.submit(userId, req.body ?? {}));
  });
  router.post("/me/sponsored-campaigns/:id/media", (req, res, next) => {
    try {
      const userId = requireUser(req);
      limiter.hit(`campaign-video:${userId}`, 10, 60 * 60_000);
      req.campaignVideoUserId = userId;
      next();
    } catch (error) { next(error); }
  }, readCampaignVideoBody, async (req, res) => {
    const mimeType = String(req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    res.status(201).json(await campaignModeration.attachVideo(req.campaignVideoUserId, id(req), {
      buffer: req.body, mimeType,
    }));
  });
  router.post("/me/sponsored-campaigns/:id/sponsorship-order", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-order:${userId}`, 5, 10 * 60_000);
    res.status(201).json(await campaignModeration.createSponsorshipOrder(userId, id(req), {
      durationDays: req.body?.durationDays, termsVersion: req.body?.termsVersion ?? null, acceptTerms: req.body?.acceptTerms === true,
    }));
  });
  router.get("/me/sponsored-campaigns/:id/metrics", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await campaignModeration.metricsMine(requireUser(req), id(req), {
      from: clean(req.query.from, 30), to: clean(req.query.to, 30),
    }));
  });
  router.get("/me/sponsored-campaigns/:id/metrics.csv", async (req, res) => {
    const data = await campaignModeration.metricsMine(requireUser(req), id(req), {
      from: clean(req.query.from, 30), to: clean(req.query.to, 30),
    });
    const csvValue = (value) => {
      let raw = String(value ?? "");
      if (/^[=+@-]/.test(raw)) raw = "'" + raw;
      return "\"" + raw.replace(/"/g, "\"\"") + "\"";
    };
    const lines = [
      ["Indicateur", "Valeur"],
      ["Campagne", data.campaign.name],
      ["Période début", data.period.from],
      ["Période fin", data.period.to],
      ["Généré le", data.generatedAt],
      ["Impressions", data.impressions.total],
      ["Portée unique", data.impressions.uniqueReach],
      ["Clics", data.clicks.total],
      ["Clics liens externes", data.clicks.external],
      ["Clics téléphone", data.clicks.phone],
      ["Clics WhatsApp", data.clicks.whatsapp],
      ["Contacts initiés attribués", data.conversions.attributedContactClicks],
      ["Messages envoyés attribués", data.conversions.messagesSent],
      ["Taux de contact attribué (%)", data.conversions.rate],
      [],
      ["Devise", "Montant payé", "Montant remboursé", "Net encaissé", "Commandes payées"],
      ...data.financials.map((row) => [row.currency, row.paid, row.refunded, row.net, row.paidOrders]),
      [],
      ["Pays", "Ville", "Commune", "Quartier", "Impressions", "Portée"],
      ...data.geography.map((row) => [row.country, row.city, row.commune, row.neighborhood, row.impressions, row.reach]),
      [],
      ["Jour", "Impressions", "Clics", "Contacts initiés", "Messages envoyés"],
      ...data.daily.map((row) => [row.day, row.impressions, row.clicks, row.contacts, row.messages]),
      [],
      ["Définition portée", data.definitions.reach],
      ["Définition clics", data.definitions.clicks],
      ["Définition contacts", data.definitions.conversions],
      ["Définition finances", data.definitions.financials],
    ];
    const csv = "\uFEFF" + lines.map((row) => row.map(csvValue).join(";")).join("\r\n");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="ika-so-campagne-${id(req)}.csv"`);
    res.send(csv);
  });
  router.get("/me/sponsored-campaigns/:id/metrics.xlsx", async (req, res) => {
    const data = await campaignModeration.metricsMine(requireUser(req), id(req), {
      from: clean(req.query.from, 30), to: clean(req.query.to, 30),
    });
    const workbook = buildXlsx([
      { name: "Synthèse", rows: [
        ["Indicateur", "Valeur"],
        ["Campagne", data.campaign.name],
        ["Période début", data.period.from],
        ["Période fin", data.period.to],
        ["Généré le", data.generatedAt],
        ["Impressions", data.impressions.total],
        ["Portée unique", data.impressions.uniqueReach],
        ["Clics", data.clicks.total],
        ["Clics liens externes", data.clicks.external],
        ["Clics téléphone", data.clicks.phone],
        ["Clics WhatsApp", data.clicks.whatsapp],
        ["Contacts initiés attribués", data.conversions.attributedContactClicks],
        ["Messages envoyés attribués", data.conversions.messagesSent],
        ["Taux de contact attribué (%)", data.conversions.rate],
        ["Conversions", "Les contacts initiés ne prouvent pas un appel ou message abouti"],
        [],
        ["Devise", "Montant payé", "Montant remboursé", "Net encaissé", "Commandes payées"],
        ...data.financials.map((row) => [row.currency, row.paid, row.refunded, row.net, row.paidOrders]),
        ["Budget restant", "Non défini dans le modèle actuel"],
        [],
        ["Définition portée", data.definitions.reach],
        ["Définition clics", data.definitions.clicks],
        ["Définition contacts", data.definitions.conversions],
        ["Définition finances", data.definitions.financials],
      ], widths: [2, 3] },
      { name: "Géographie", rows: [
        ["Pays", "Ville", "Commune", "Quartier", "Impressions", "Portée"],
        ...data.geography.map((row) => [row.country || "", row.city || "", row.commune || "", row.neighborhood || "", row.impressions, row.reach]),
      ], widths: [2, 2, 2, 2, 1, 1] },
      { name: "Par jour", rows: [
        ["Jour", "Impressions", "Clics", "Contacts initiés", "Messages envoyés"],
        ...data.daily.map((row) => [String(row.day).slice(0, 10), row.impressions, row.clicks, row.contacts, row.messages]),
      ], widths: [2, 1, 1] },
    ]);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="ika-so-campagne-${id(req)}.xlsx"`);
    res.send(workbook);
  });
  router.get("/me/sponsored-campaigns/:id/metrics.pdf", async (req, res) => {
    const data = await campaignModeration.metricsMine(requireUser(req), id(req), {
      from: clean(req.query.from, 30), to: clean(req.query.to, 30),
    });
    const pdf = buildPdf({
      title: "Rapport de campagne publicitaire",
      subtitle: `${data.campaign.name} · du ${data.period.from.slice(0, 10)} au ${data.period.to.slice(0, 10)} · généré le ${data.generatedAt.slice(0, 16).replace("T", " ")} UTC`,
      sections: [
        { heading: "Indicateurs de performance", blocks: [{ kpis: [
          { label: "Impressions", value: data.impressions.total },
          { label: "Portée unique", value: data.impressions.uniqueReach },
          { label: "Clics", value: data.clicks.total },
          { label: "Clics externes", value: data.clicks.external },
          { label: "Téléphone", value: data.clicks.phone },
          { label: "WhatsApp", value: data.clicks.whatsapp },
          { label: "Contacts initiés", value: data.conversions.attributedContactClicks },
          { label: "Messages envoyés", value: data.conversions.messagesSent },
        ] }] },
        { heading: "Rapprochement financier — cumul de la campagne", blocks: [{ table: {
          head: ["Devise", "Payé", "Remboursé", "Net encaissé", "Commandes payées"],
          rows: data.financials.map((row) => [row.currency, row.paid, row.refunded, row.net, row.paidOrders]),
        } }] },
        { heading: "Répartition géographique", blocks: [{ table: {
          head: ["Pays", "Ville", "Commune", "Quartier", "Impressions", "Portée"],
          rows: data.geography.map((row) => [row.country || "—", row.city || "—", row.commune || "—", row.neighborhood || "—", row.impressions, row.reach]),
        } }] },
        { heading: "Évolution quotidienne", blocks: [{ table: {
          head: ["Jour", "Impressions", "Clics", "Contacts", "Messages envoyés"],
          rows: data.daily.map((row) => [String(row.day).slice(0, 10), row.impressions, row.clicks, row.contacts, row.messages]),
        } }] },
        { heading: "Périmètre et limites", blocks: [{ notes: [
          data.definitions.reach, data.definitions.clicks, data.definitions.conversions, data.definitions.financials,
        ] }] },
      ],
      footer: `${brand()} · Rapport de performance publicitaire`,
    });
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="ika-so-campagne-${id(req)}.pdf"`);
    res.send(pdf);
  });
  router.get("/me/sponsored-campaigns/:id/history", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await campaignModeration.historyMine(requireUser(req), id(req)));
  });
  router.post("/me/sponsored-campaigns/:id/resubmit", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-resubmit:${userId}`, 10, 60 * 60_000);
    res.json(await campaignModeration.resubmit(userId, id(req), req.body ?? {}));
  });
  router.post("/me/sponsored-campaign-cases/:caseId/appeal", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-appeal:${userId}`, 5, 60 * 60_000);
    res.json(await campaignModeration.appeal(userId, clean(req.params.caseId, 80), clean(req.body?.reason, 2000)));
  });
  // File de revue réservée au module de modération ; l'ouverture de la file déclenche l'escalade des recours échus.
  router.get("/staff/sponsored-campaigns", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    await campaignModeration.escalateOverdueAppeals();
    res.setHeader("Cache-Control", "no-store");
    res.json(await campaignModeration.listForStaff(staffId, { status: req.query.status, limit: req.query.limit }));
  });
  router.post("/staff/sponsored-campaign-cases/:caseId/review", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    res.json(await campaignModeration.startReview(staffId, clean(req.params.caseId, 80), req.body?.phase ?? "INITIAL"));
  });
  router.post("/staff/sponsored-campaign-cases/:caseId/decision", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    res.json(await campaignModeration.decide(staffId, clean(req.params.caseId, 80), {
      action: clean(req.body?.action, 30), reason: clean(req.body?.reason, 2000),
    }));
  });
  router.post("/staff/sponsored-campaign-cases/:caseId/appeal/decision", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    res.json(await campaignModeration.decideAppeal(staffId, clean(req.params.caseId, 80), {
      action: clean(req.body?.action, 30), reason: clean(req.body?.reason, 2000),
    }));
  });
  router.get("/me/center/map", premiumGate, async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await advertiserCenter.mapPins(requireUser(req))); });
  router.post("/staff/premium/:id", async (req, res) => res.json(await advertiserCenter.grantPremium(requireUser(req), id(req), { days: req.body?.days, reason: clean(req.body?.reason, 300) })));

  router.get("/advertisers/:id", async (req, res) => res.json(await reviews.publicProfile(id(req), req.user?.id ?? null)));
  router.post("/advertisers/:id/follow", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`follow:${userId}`, 30, 60 * 60_000);
    res.json(await reviews.toggleFollow(userId, id(req), { anonymous: typeof req.body?.anonymous === "boolean" ? req.body.anonymous : undefined }));
  });
  router.put("/advertisers/:id/follow", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`follow:${userId}`, 30, 60 * 60_000);
    res.json(await reviews.setFollowAnonymity(userId, id(req), req.body?.anonymous === true));
  });
  // Mes abonnés (visibles par moi seul) et mes abonnements avec le choix « identité visible / anonyme ».
  router.get("/me/followers", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await reviews.followers(requireUser(req), { limit: req.query.limit, offset: req.query.offset })); });
  router.get("/me/following", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await reviews.following(requireUser(req))); });
  router.get("/me/follow-settings", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await reviews.followSettings(requireUser(req))); });
  router.put("/me/follow-settings", async (req, res) => res.json(await reviews.setFollowSettings(requireUser(req), { anonymousByDefault: req.body?.anonymousByDefault === true, applyToExisting: req.body?.applyToExisting === true })));
  // Équipes entre comptes
  router.post("/advertisers/:id/team-request", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`teamreq:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await reviews.sendTeamRequest(userId, id(req), { role: clean(req.body?.role, 80) }));
  });
  router.get("/me/team-requests", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await reviews.myTeam(requireUser(req))); });
  router.post("/me/team-requests/:id/accept", async (req, res) => res.json(await reviews.respondTeamRequest(requireUser(req), id(req), true)));
  router.post("/me/team-requests/:id/decline", async (req, res) => res.json(await reviews.respondTeamRequest(requireUser(req), id(req), false)));
  router.post("/me/team-requests/:id/remove", async (req, res) => res.json(await reviews.removeTeamLink(requireUser(req), id(req))));
  router.post("/me/publications", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`pub:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await reviews.addPublication(userId, { content: clean(req.body?.content, 2000), imageUrl: clean(req.body?.imageUrl, 500) }));
  });
  // « Découvrir » : lecture publique ; publier, écrire à l'auteur et signaler demandent un compte.
  router.get("/discover/settings", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.discover.settings()); });
  router.get("/discover", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await services.discover.feed(req.user?.id ?? null, { kind: clean(req.query?.kind, 20), category: clean(req.query?.category, 40), before: clean(req.query?.before, 40) }));
  });
  router.get("/discover/:id", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.discover.get(req.user?.id ?? null, id(req))); });
  // ---------- Réactions : j'aime, commentaires, républication ----------
  router.post("/social/stats", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.social.stats(req.user?.id ?? null, req.body?.items)); });
  router.post("/social/:type/:id/like", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`like:${userId}`, 120, 60 * 60_000);
    res.json(await services.social.toggleLike(userId, String(req.params.type).toUpperCase(), id(req)));
  });
  router.get("/social/:type/:id/comments", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.social.listComments(req.user?.id ?? null, String(req.params.type).toUpperCase(), id(req))); });
  router.post("/social/:type/:id/comments", commentsGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`comment:${userId}`, 10, 10 * 60_000);
    res.status(201).json(await services.social.addComment(userId, String(req.params.type).toUpperCase(), id(req), clean(req.body?.body, 1000)));
  });
  router.post("/social/:type/:id/repost", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`repost:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await services.discover.create(userId, { content: clean(req.body?.comment, 2000), kind: "ACTUALITE", photos: [], shared: { type: String(req.params.type).toUpperCase(), id: id(req) } }));
  });
  router.post("/me/discover", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`disc:${userId}`, 20, 60 * 60_000);
    const photos = Array.isArray(req.body?.photos) ? req.body.photos.slice(0, 7).map((x) => String(x)) : [];
    res.status(201).json(await services.discover.create(userId, { content: clean(req.body?.content, 2000), kind: clean(req.body?.kind, 20), category: clean(req.body?.category, 40), zone: clean(req.body?.zone, 80), photos, videoUrl: clean(req.body?.videoUrl, 300) }));
  });
  router.post("/discover/:id/contact", messagingGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`disccontact:${userId}`, 30, 60 * 60_000);
    res.status(201).json(await services.discover.contact(userId, id(req), clean(req.body?.body, 1000)));
  });
  router.post("/discover/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`discreport:${userId}`, 20, 60 * 60_000);
    res.json(await services.discover.report(userId, id(req), clean(req.body?.reason, 80)));
  });
  router.post("/discover/:id/favorite", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`discfav:${userId}`, 120, 60 * 60_000);
    res.json(await services.discover.toggleFavorite(userId, id(req)));
  });
  router.get("/me/publication-favorites", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.discover.listFavorites(requireUser(req))); });
  router.get("/staff/discover/reports", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json({ items: await services.discover.reported(await requireOwnerModule(req, "moderation")) }); });
  router.post("/staff/discover/:id/hide", async (req, res) => res.json(await services.discover.hide(await requireOwnerGate(req, "moderation"), id(req), clean(req.body?.reason, 300))));
  router.post("/staff/discover/:id/dismiss", async (req, res) => res.json(await services.discover.dismiss(await requireOwnerGate(req, "moderation"), id(req))));
  router.post("/me/discover/contest", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`discontest:${userId}`, 3, 60 * 60_000);
    res.json(await services.discover.contest(userId, clean(req.body?.message, 1000)));
  });
  router.post("/staff/discover/:id/restore", async (req, res) => res.json(await services.discover.restore(await requireOwnerGate(req, "moderation"), id(req))));
  router.post("/me/publications/:id/delete", async (req, res) => res.json(await reviews.deletePublication(requireUser(req), id(req))));
  router.post("/me/team", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`team:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await reviews.addTeamMember(userId, { name: clean(req.body?.name, 80), role: clean(req.body?.role, 80) }));
  });
  router.post("/me/team/:id/delete", async (req, res) => res.json(await reviews.deleteTeamMember(requireUser(req), id(req))));
  router.post("/me/services", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`svc:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await reviews.addService(userId, { title: clean(req.body?.title, 120), description: clean(req.body?.description, 500) }));
  });
  router.post("/me/services/:id/delete", async (req, res) => res.json(await reviews.deleteService(requireUser(req), id(req))));
  router.get("/advertisers/:id/reviews", async (req, res) =>
    res.json(await reviews.listReviews(id(req), clean(req.query?.kind, 10), { limit: Number(req.query?.limit), offset: Number(req.query?.offset) })));
  router.post("/advertisers/:id/reviews", reviewsGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`review:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await reviews.submitReview(userId, id(req), { rating: req.body?.rating, body: req.body?.body }));
  });
  // ---------- Profil public : vitrine du titulaire, contact depuis le profil, signalement en cas de litige ----------
  router.get("/me/public-profile", async (req, res) => res.json(await advertiserProfiles.mine(requireUser(req))));
  router.put("/me/public-profile", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`pubprofile:${userId}`, 30, 60 * 60_000);
    res.json(await advertiserProfiles.update(userId, req.body));
  });
  router.post("/me/public-profile/image", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`pubimage:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await advertiserProfiles.setImage(userId, clean(req.body?.kind, 10), String(req.body?.fileData ?? "").slice(0, 3_000_000)));
  });
  router.post("/me/public-profile/image/delete", async (req, res) => res.json(await advertiserProfiles.removeImage(requireUser(req), clean(req.body?.kind, 10))));
  router.post("/advertisers/:id/contact", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`pcontact:${userId}`, 30, 10 * 60_000);
    const whatsapp = req.body?.kind === "WHATSAPP";
    const source = whatsapp ? "WHATSAPP" : "CALL";
    const out = await advertiserProfiles.recordContact(userId, id(req), source);
    track(req, "contact_clicked", { userId, advertiserId: id(req), metadata: { from: "profile" } });
    track(req, whatsapp ? "whatsapp_clicked" : "phone_clicked", { userId, advertiserId: id(req), metadata: { from: "profile" } });
    // Création automatique d'un lead CRM pour l'annonceur contacté : un par visiteur, par moyen et par jour.
    if (firstToday(`plead:${userId}:${id(req)}:${source}`)) await crm.create(id(req), {
      source,
      status: "NEW",
      notes: `Contact depuis le profil public (${source})`,
      contactName: null,
      contactPhone: null,
      contactEmail: null,
    }).catch(() => {});
    res.json(out);
  });
  router.post("/advertisers/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`preport:${userId}`, 10, 60 * 60_000);
    const out = await advertiserProfiles.report(userId, id(req), { reason: clean(req.body?.reason, 80), details: clean(req.body?.details, 1000) });
    track(req, "report_created", { userId, advertiserId: id(req), metadata: { target: "profile" } });
    res.status(201).json(out);
  });
  router.post("/advertisers/:id/reviews/delete", async (req, res) => res.json(await reviews.deleteMyReview(requireUser(req), id(req))));
  router.post("/reviews/:id/reply", reviewsGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`rvreply:${userId}`, 20, 60 * 60_000);
    res.json(await reviews.replyToReview(userId, id(req), req.body?.body));
  });
  router.post("/reviews/:id/reply/delete", async (req, res) => res.json(await reviews.deleteMyReply(requireUser(req), id(req))));
  router.post("/reviews/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`rvreport:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await reviews.reportReview(userId, id(req), clean(req.body?.reason)));
  });
  router.post("/staff/reviews/:id/hide", async (req, res) => res.json(await reviews.hide(requireUser(req), id(req))));
  router.post("/staff/reviews/:id/dismiss-reports", async (req, res) => res.json(await reviews.dismissReports(requireUser(req), id(req))));
  // Liste des avis signalés : sans elle, le module `reviews` était délégable sans aucun écran pour le traiter.
  router.get("/staff/reviews/reported", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await reviews.reportsOpen(await requireOwnerGate(req, "reviews"))); });

  // ---------- Alertes hors du site (désactivées par défaut ; choix de la personne) ----------
  router.get("/me/notification-wallet", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await notificationBilling.wallet(requireUser(req))); });
  router.get("/me/notify-prefs", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await notifier.getPrefs(requireUser(req))); });
  router.put("/me/notify-prefs", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`nprefs:${userId}`, 20, 60 * 60_000);
    await accounts.requireActive(userId);
    res.json(await notifier.setPrefs(userId, {
      email: req.body?.email === true,
      sms: req.body?.sms === true,
      whatsapp: req.body?.whatsapp === true,
    }));
  });

  // ---------- Droits des personnes (Loi n° 2013-015) ----------
  router.get("/me/export", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`export:${userId}`, 3, 60 * 60_000);
    const data = await rights.exportData(userId);
    res.setHeader("Content-Disposition", `attachment; filename="mes-donnees-${brandSlug()}.json"`);
    res.setHeader("Cache-Control", "no-store");
    res.json(data);
  });
  router.post("/me/delete", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`delacct:${userId}`, 5, 60 * 60_000);
    const result = await rights.deleteAccount(userId, { password: req.body?.password, confirm: req.body?.confirm, sessionToken: req.sessionToken });
    clearSession(res);
    res.json(result);
  });

  // ---------- Confiance : pièces, signalement de commentaires ----------
  router.post("/me/proofs", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`proof:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await trust.submitProof(userId, { kind: clean(req.body?.kind), listingId: clean(req.body?.listingId, 80), fileData: String(req.body?.fileData ?? "").slice(0, 1_000_000) }));
  });
  router.get("/me/proofs", async (req, res) => res.json(await trust.myProofs(requireUser(req))));
  router.post("/comments/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`creport:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await trust.reportComment(userId, id(req), clean(req.body?.reason)));
  });

  // ---------- Engagement : alertes, messages, visites ----------
  router.get("/me/searches", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.listSearches(requireUser(req))); });
  router.post("/me/searches", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`search:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await engagement.saveSearch(userId, { label: clean(req.body?.label, 80), filters: req.body?.filters ?? {} }));
  });
  router.get("/me/alert-prefs", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.getAlertPrefs(requireUser(req))); });
  router.put("/me/alert-prefs", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`alertprefs:${userId}`, 20, 60 * 60_000);
    res.json(await engagement.setAlertPrefs(userId, clean(req.body?.mode, 20)));
  });
  // ---------- Alertes programmées (recherches enregistrées étendues) ----------
  router.get("/me/alerts", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.alerts.list(requireUser(req))); });
  router.post("/me/alerts", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`alert:${userId}`, 20, 60 * 60_000);
    res.status(201).json(await services.alerts.create(userId, { label: clean(req.body?.label, 80), filters: req.body?.filters ?? {}, startsOn: clean(req.body?.startsOn, 10), endsOn: clean(req.body?.endsOn, 10) }));
  });
  router.put("/me/alerts/:id", async (req, res) => res.json(await services.alerts.update(requireUser(req), id(req), { label: clean(req.body?.label, 80), filters: req.body?.filters ?? {}, startsOn: clean(req.body?.startsOn, 10), endsOn: clean(req.body?.endsOn, 10) })));
  router.post("/me/alerts/:id/pause", async (req, res) => res.json(await services.alerts.setPaused(requireUser(req), id(req), req.body?.paused !== false)));
  router.post("/me/alerts/:id/extend", async (req, res) => res.json(await services.alerts.extend(requireUser(req), id(req), clean(req.body?.endsOn, 10))));
  router.post("/me/alerts/:id/delete", async (req, res) => res.json(await services.alerts.remove(requireUser(req), id(req))));
  router.get("/me/alerts/:id/history", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.alerts.history(requireUser(req), id(req))); });
  router.get("/staff/alerts", async (req, res) => res.json(await services.alerts.listAll(await requireOwnerModule(req, "alerts"), { status: clean(req.query?.status, 20) || undefined })));
  router.post("/staff/alerts/:id/suspend", async (req, res) => res.json(await services.alerts.suspend(await requireOwnerModule(req, "alerts"), id(req), clean(req.body?.reason, 300), req.body?.suspend !== false)));
  router.get("/staff/boost-plans", async (req, res) => res.json(await services.alerts.plans(await requireOwnerModule(req, "alerts"))));
  router.put("/staff/boost-plans/:id", async (req, res) => res.json(await services.alerts.savePlan(requireUser(req), id(req), req.body ?? {})));
  router.post("/me/searches/:id/delete", async (req, res) => res.json(await engagement.deleteSearch(requireUser(req), id(req))));
  router.get("/me/notifications", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.notifications(requireUser(req))); });
  router.get("/me/unread", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.unreadCounts(requireUser(req))); });
  router.post("/me/notifications/read", async (req, res) => res.json(await engagement.markRead(requireUser(req), clean(req.body?.id, 80))));
  router.post("/listings/:id/messages", messagingGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`msg:${userId}`, 30, 60 * 60_000);
    const sent = await engagement.sendToListing(userId, id(req), clean(req.body?.body, 1000));
    const attributedCampaign = clean(req.body?.campaignId, 80);
    const cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => {
      const at = part.indexOf("="); return at < 0 ? ["", ""] : [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }).filter(([key]) => key));
    const visitorId = clean(cookies.ika_ad_visitor, 80);
    if (attributedCampaign) {
      await stats.recordSponsoredContact(attributedCampaign, id(req), "MESSAGE", /^[0-9a-f-]{36}$/i.test(visitorId) ? sha256(visitorId) : null).catch(() => false);
    }
    track(req, "contact_request_created", { userId, listingId: id(req) });
    track(req, "message_sent", { userId, listingId: id(req), metadata: { from: "listing" } });
    res.status(201).json(sent);
  });
  router.get("/me/threads", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.threads(requireUser(req))); });
  router.get("/me/threads/:id", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.thread(requireUser(req), id(req))); });
  router.post("/me/threads/:id/messages", messagingGate, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`msg:${userId}`, 30, 60 * 60_000);
    const attachment = req.body?.attachment ?? null;
    const voice = req.body?.voice ?? null;
    if (voice) await services.modules.assertOpen("voice");
    if (attachment || voice) limiter.hit(`att:${userId}`, voice ? 30 : 10, 60 * 60_000);
    const sent = await engagement.reply(userId, id(req), clean(req.body?.body, 1000), attachment, voice);
    track(req, "message_sent", { userId, metadata: { from: "thread" } });
    res.status(201).json(sent);
  });
  router.get("/me/threads/:id/attachments/:messageId", async (req, res) => {
    const file = await engagement.attachment(requireUser(req), id(req), req.params.messageId);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Disposition", `${file.mime_type.startsWith("image/") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.file_name)}`);
    res.end(file.content);
  });
  router.get("/me/threads/:id/voice/:messageId", async (req, res) => {
    const file = await engagement.voice(requireUser(req), id(req), req.params.messageId);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Accept-Ranges", "bytes");
    const size = file.content.length;
    const range = byteRange(req.headers.range, size);
    if (!range) return res.end(file.content);
    res.status(206).setHeader("Content-Range", `bytes ${range.start}-${range.end}/${size}`);
    res.end(file.content.subarray(range.start, range.end + 1));
  });
  router.post("/me/threads/:id/presence", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await engagement.presence(requireUser(req), id(req), req.body?.typing === true));
  });
  router.post("/me/threads/:id/block", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`block:${userId}`, 30, 60 * 60_000);
    res.json(await engagement.blockFromThread(userId, id(req)));
  });
  router.post("/me/threads/:id/unblock", async (req, res) => res.json(await engagement.unblockFromThread(requireUser(req), id(req))));
  router.post("/me/threads/:id/report", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`ureport:${userId}`, 10, 60 * 60_000);
    const out = await engagement.reportFromThread(userId, id(req), { reason: clean(req.body?.reason), details: clean(req.body?.details, 1000) });
    track(req, "report_created", { userId, metadata: { target: "user" } });
    res.status(201).json(out);
  });
  router.post("/listings/:id/visit", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`visit:${userId}`, 10, 60 * 60_000);
    const visit = await engagement.requestVisit(userId, id(req), { proposedAt: clean(req.body?.proposedAt, 40), note: clean(req.body?.note, 300) });
    track(req, "visit_requested", { userId, listingId: id(req) });
    res.status(201).json(visit);
  });
  router.get("/me/visits", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await engagement.visits(requireUser(req))); });
  router.post("/me/visits/:id/answer", async (req, res) => res.json(await engagement.answerVisit(requireUser(req), id(req), { accept: req.body?.accept === true, note: clean(req.body?.note, 300) })));
  router.post("/me/visits/:id/cancel", async (req, res) => res.json(await engagement.cancelVisit(requireUser(req), id(req))));

  // ---------- Espace agence : import CSV, tableau de bord ; repères de prix publics ----------
  router.get("/prices", async (req, res) => res.json(await seo.benchmarks(clean(req.query.zone, 120) || null)));
  router.get("/me/agency", async (req, res) => res.json(await imports.agencyStats(requireUser(req))));
  router.post("/me/import", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`import:${userId}`, 10, 60 * 60_000);
    res.json(await imports.importCsv(userId, String(req.body?.csv ?? ""), { dryRun: req.body?.dryRun === true }));
  });
  // Import Excel : modèle à remplir (même droit que l'import), statut du droit, envoi du fichier .xlsx en base64.
  router.get("/me/import/statut", async (req, res) => res.json(await imports.importStatus(requireUser(req))));
  router.get("/me/import/modele.xlsx", async (req, res) => {
    await imports.assertCanImport(requireUser(req));
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="modele-import-${brandSlug()}.xlsx"`);
    res.setHeader("Cache-Control", "no-store");
    res.send(imports.modeleXlsx());
  });
  router.post("/me/import/xlsx", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`import:${userId}`, 10, 60 * 60_000);
    const buffer = Buffer.from(String(req.body?.file ?? ""), "base64");
    res.json(await imports.importXlsx(userId, buffer, { dryRun: req.body?.dryRun === true }));
  });


  // ---------- Personnalisation Superadmin (E09) ----------
  router.get("/staff/superadmin-settings", async (req, res) => {
    await accounts.requireStaff(requireUser(req), "SUPERADMIN");
    res.setHeader("Cache-Control", "no-store");
    res.json(await superadminSettings.getAll());
  });
  router.get("/staff/superadmin-settings/:key", async (req, res) => {
    await accounts.requireStaff(requireUser(req), "SUPERADMIN");
    const value = await superadminSettings.get(req.params.key);
    if (value == null) return res.json({ key: req.params.key, value: null }); // réglage jamais enregistré : valeur vide, pas une erreur
    res.json({ key: req.params.key, value });
  });
  router.put("/staff/superadmin-settings/:key", async (req, res) => {
    const staffId = requireUser(req);
    await accounts.requireStaff(staffId, "SUPERADMIN");
    const raw = req.body?.value ?? req.body;
    const value = req.params.key === POLICY_KEY ? normalizePolicy(raw) : req.params.key === STAR_POLICY_KEY ? normalizeStarPolicy(raw) : req.params.key === CONSENT_SERVICES_KEY ? normalizeConsentServices(raw, { strict: true }) : raw;
    const out = await superadminSettings.set(staffId, req.params.key, value, { audit: true });
    if (req.params.key === CONSENT_SERVICES_KEY) services.consentServices?.invalidate();
    res.json(out);
  });

  // Services « Préférences » et « Marketing » activés par le Super Administrateur (lecture publique : le navigateur ne charge rien sans l'accord de l'utilisateur).
  router.get("/config/consent-services", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(publicConsentServices(await services.consentServices?.get()));
  });

  // Lecture publique des réglages d'affichage (pour le frontend)
  router.get("/superadmin-settings/public", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    const all = await superadminSettings.getAll();
    res.json(superadminSettings.publicView(all.main));
  });

  // ---------- Paiements (mise à la une) ----------
  router.get("/offers", async (req, res) => res.json(await payments.offers()));

  // ---------- Demandes Premium à la main (paiement en ligne fermé) ----------
  router.get("/premium/requests/mine", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await premiumRequests.mine(requireUser(req))); });
  router.post("/premium/requests", async (req, res) => res.status(201).json(await premiumRequests.create(requireUser(req), { months: req.body?.months, accountType: req.body?.accountType, phone: req.body?.phone, message: req.body?.message, acceptTerms: req.body?.acceptTerms })));
  router.post("/premium/requests/:id/cancel", async (req, res) => res.json(await premiumRequests.cancel(requireUser(req), id(req))));
  router.get("/staff/requests-hub", async (req, res) => { res.setHeader("Cache-Control", "no-store"); const userId = requireUser(req); await services.accounts.requireStaff(userId, "MODERATOR"); res.json(await services.requestsHub.summary(userId)); });
  // ---------- Badge Étoile (compte identifié) : indépendant du Premium ----------
  router.get("/star-badge/info", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await starBadge.publicInfo()); });
  router.get("/star-badge/mine", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await starBadge.mine(requireUser(req))); });
  router.post("/star-badge/documents", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`star-doc:${userId}`, 30, 60 * 60_000);
    res.status(201).json(await starBadge.addDocument(userId, { accountType: clean(req.body?.accountType, 20), kind: clean(req.body?.kind, 30), fileData: String(req.body?.fileData ?? "").slice(0, 1_000_000) }));
  });
  router.post("/star-badge/submit", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`star-submit:${userId}`, 10, 60 * 60_000);
    res.status(201).json(await starBadge.submit(userId, { phone: req.body?.phone, message: req.body?.message, acceptTerms: req.body?.acceptTerms }));
  });
  router.post("/star-badge/cancel", async (req, res) => res.json(await starBadge.cancel(requireUser(req))));
  // Réglages du badge : Superadmin uniquement ; revue des dossiers réservée aux ADMIN habilités.
  router.get("/staff/star-badge-settings", async (req, res) => { const staffId = await requireOwnerGate(req, "trust"); res.setHeader("Cache-Control", "no-store"); res.json(await starBadge.settings(staffId)); });
  router.put("/staff/star-badge-settings", async (req, res) => res.json(await starBadge.saveSettings(await requireOwnerGate(req, "trust"), req.body?.value ?? req.body)));
  router.get("/staff/star-badge-requests", async (req, res) => { const staffId = await requireOwnerGate(req, "trust"); res.setHeader("Cache-Control", "no-store"); res.json(await starBadge.listForStaff(staffId)); });
  router.post("/staff/star-badge-requests/:id/steps/:step", async (req, res) => res.json(await starBadge.completeStep(await requireOwnerGate(req, "trust"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/star-badge-requests/:id/steps/:step/undo", async (req, res) => res.json(await starBadge.undoStep(await requireOwnerGate(req, "trust"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/star-badge-requests/:id/decision", async (req, res) => res.json(await starBadge.decide(await requireOwnerGate(req, "trust"), id(req), { action: clean(req.body?.action, 10), note: clean(req.body?.note, 300) })));
  router.post("/staff/star-badge-requests/:id/revoke", async (req, res) => res.json(await starBadge.revoke(await requireOwnerGate(req, "trust"), id(req), { note: clean(req.body?.note, 300) })));
  router.post("/staff/star-badge-sweep", async (req, res) => res.json(await starBadge.sweep(await requireOwnerGate(req, "trust"))));
  router.get("/staff/star-badge-requests/:id/documents/:docId", async (req, res) => { const staffId = await requireOwnerGate(req, "trust"); res.setHeader("Cache-Control", "no-store"); res.json(await starBadge.viewDocument(staffId, id(req), clean(req.params.docId, 80))); });

  router.get("/staff/premium-requests", async (req, res) => res.json(await premiumRequests.listForStaff(await requireOwnerGate(req, "payments"))));
  router.post("/staff/premium-requests/:id/steps/:step", async (req, res) => res.json(await premiumRequests.completeStep(await requireOwnerGate(req, "payments"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/premium-requests/:id/steps/:step/undo", async (req, res) => res.json(await premiumRequests.undoStep(await requireOwnerGate(req, "payments"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/premium-refunds/:id/steps/:step", async (req, res) => res.json(await premiumRequests.completeRefundStep(await requireOwnerGate(req, "payments"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/premium-refunds/:id/steps/:step/undo", async (req, res) => res.json(await premiumRequests.undoRefundStep(await requireOwnerGate(req, "payments"), id(req), req.params.step, { note: clean(req.body?.note, 300) })));
  router.post("/staff/premium-requests/:id/decision", async (req, res) => res.json(await premiumRequests.decide(await requireOwnerGate(req, "payments"), id(req), { action: clean(req.body?.action, 10), months: req.body?.months, note: clean(req.body?.note, 300) })));
  router.post("/notification-wallet/checkout", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit("notify-wallet:" + userId, 5, 60 * 60_000);
    res.status(201).json(await payments.checkoutNotificationCredits(userId, req.body?.amountXof));
  });
  router.get("/staff/notification-billing", async (req, res) => res.json(await notificationBilling.adminOverview(requireUser(req))));
  router.post("/staff/notification-billing/reservations/:id/reconcile", async (req, res) => {
    const actorId = requireUser(req);
    res.json(await notificationBilling.reconcileReservation(actorId, id(req), {
      sent: req.body?.sent, reason: clean(req.body?.reason, 300),
    }));
  });
  router.put("/staff/notification-billing/prices/:channel", async (req, res) => {
    const actorId = requireUser(req);
    res.json(await notificationBilling.setPrice(actorId, clean(req.params.channel, 20), {
      priceXof: req.body?.priceXof, enabled: req.body?.enabled === true,
    }));
  });
  router.post("/staff/notification-wallet/:userId/credit", async (req, res) => {
    const actorId = requireUser(req);
    const userId = clean(req.params.userId, 80);
    res.status(201).json(await notificationBilling.creditManually(actorId, userId, req.body?.amountXof, clean(req.body?.reason, 200)));
  });

  router.post("/payments/checkout", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`pay:${userId}`, 10, 10 * 60_000);
    const origin = premiumOrigin(clean(req.body?.from, 40));
    const out = await payments.checkout(userId, { offerCode: clean(req.body?.offerCode, 40), listingId: clean(req.body?.listingId, 80), from: origin });
    if (out?.payment?.kind === "PREMIUM") track(req, "premium_checkout_started", { userId, metadata: { from: origin } });
    res.status(201).json(out);
  });
  // Clic sur une invitation Premium (visiteur connecté ou non). Meilleur effort : ne renvoie jamais d'erreur au navigateur.
  router.post("/premium/click", async (req, res) => {
    limiter.hit(`pclick:${req.user?.id ?? req.ip}`, 60, 10 * 60_000);
    if (await services.modules.isOpen("premium")) track(req, "premium_cta_clicked", { userId: req.user?.id, metadata: { from: premiumOrigin(clean(req.body?.from, 40)) } });
    res.status(204).end();
  });
  router.get("/me/payments", async (req, res) => res.json(await payments.mine(requireUser(req))));
  router.get("/me/payments/:id/invoice", async (req, res) => res.json(await payments.invoice(requireUser(req), id(req))));
  // Appelé par le fournisseur, pas par un navigateur : pas de session, la signature fait foi.
  router.post("/payments/webhook", async (req, res) => {
    limiter.hit(`hook:${req.ip}`, 120, 60_000);
    const result = await payments.webhook(req.rawBody, req.headers);
    // Notification best-effort après paiement confirmé (E08) : `paidPayment` n'existe que si CETTE notification fait passer le paiement à PAID.
    const paid = result?.paidPayment;
    if (paid?.user_id) {
      const receipt = formatReceiptEmail({ reference: paid.provider_ref || paid.id, amountXof: paid.amount_xof, offerName: paid.offer_code, date: paid.paid_at });
      // Application, puis e-mail si la personne l'a activé (jamais de SMS ni de WhatsApp : payants).
      await engagement.notify(paid.user_id, { kind: "PAYMENT", title: receipt.subject, body: receipt.text }).catch(() => {});
    }
    res.json(result);
  });
  router.get("/staff/offers", async (req, res) => res.json(await payments.adminOffers(await requireOwnerGate(req, "payments"))));
  router.post("/staff/offers/:id", async (req, res) => res.json(await payments.setOffer(await requireOwnerGate(req, "payments"), id(req), { priceXof: req.body?.priceXof, active: req.body?.active === true })));
  router.get("/staff/payments/reconcile", async (req, res) => res.json(await payments.reconcile(await requireOwnerGate(req, "payments"))));
  router.post("/staff/payments/:id/refund", async (req, res) => res.json(await payments.markRefunded(await requireOwnerGate(req, "payments"), id(req), clean(req.body?.reason, 300), { refundRef: clean(req.body?.refundRef, 120) })));

  // ---------- Campagnes sponsorisées (public, sans compte) ----------
  router.get("/campaigns/sponsored", async (req, res) => {
    // Cookie aléatoire sans identité : seul son hash est conservé pour plafonner l'exposition.
    res.setHeader("Cache-Control", "no-store");
    const placement = (clean(req.query.placement, 30) || "HOMEPAGE").toUpperCase();
    const placementSettings = await superadminSettings.get("sponsored_placements").catch(() => null);
    const surface = (clean(req.query.context, 30) || placement).toUpperCase();
    if (placementSettings?.sponsored?.[placement] === false || placementSettings?.surfaces?.[surface] === false) return res.json([]);
    const enabledPlacements = ["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"]
      .filter((slot) => placementSettings?.sponsored?.[slot] !== false);
    const cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => {
      const at = part.indexOf("="); return at < 0 ? ["", ""] : [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }).filter(([key]) => key));
    let visitorId = cookies.ika_ad_visitor || "";
    if (!/^[0-9a-f-]{36}$/i.test(visitorId)) {
      visitorId = randomUUID();
      res.append("Set-Cookie", `ika_ad_visitor=${visitorId}; Max-Age=31536000; Path=/; SameSite=Lax; HttpOnly${req.secure ? "; Secure" : ""}`);
    }
    res.json(await stats.publicSponsored({
      placement,
      country: clean(req.query.country, 80), city: clean(req.query.city, 120),
      commune: clean(req.query.commune, 120), neighborhood: clean(req.query.neighborhood, 120),
      category: clean(req.query.category, 80), context: clean(req.query.context, 30),
      visitorHash: sha256(visitorId), enabledPlacements,
    }));
  });
  router.get("/campaigns/sponsored/:id/click", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    limiter.hit(`sponsored-click:${req.ip}`, 60, 60_000);
    const cookies = Object.fromEntries(String(req.headers.cookie || "").split(";").map((part) => {
      const at = part.indexOf("="); return at < 0 ? ["", ""] : [part.slice(0, at).trim(), part.slice(at + 1).trim()];
    }).filter(([key]) => key));
    let visitorId = cookies.ika_ad_visitor || "";
    if (!/^[0-9a-f-]{36}$/i.test(visitorId)) {
      visitorId = randomUUID();
      res.append("Set-Cookie", `ika_ad_visitor=${visitorId}; Max-Age=31536000; Path=/; SameSite=Lax; HttpOnly${req.secure ? "; Secure" : ""}`);
    }
    const destination = await stats.recordSponsoredClick(id(req), {
      visitorHash: sha256(visitorId),
      placement: clean(req.query.placement, 30),
      country: clean(req.query.country, 80),
      city: clean(req.query.city, 120),
      commune: clean(req.query.commune, 120),
      neighborhood: clean(req.query.neighborhood, 120),
    });
    res.redirect(302, destination);
  });
  router.get("/campaigns/sidebar", async (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    const placement = ["home", "annonces", "both"].includes(req.query.placement) ? req.query.placement : "home";
    const placementSettings = await superadminSettings.get("sponsored_placements").catch(() => null);
    const surface = (clean(req.query.context, 30) || "HOMEPAGE").toUpperCase();
    const column = clean(req.query.column, 10).toLowerCase();
    if (column === "left" && placementSettings?.sidebar?.left === false) return res.json([]);
    if (placementSettings?.surfaces?.[surface] === false) return res.json([]);
    if (placement === "both") {
      const home = placementSettings?.sidebar?.home !== false ? await stats.publicSidebar("home") : [];
      const listings = placementSettings?.sidebar?.annonces !== false ? await stats.publicSidebar("annonces") : [];
      return res.json([...new Map([...home, ...listings].map((ad) => [ad.id, ad])).values()]);
    }
    if (placementSettings?.sidebar?.[placement] === false) return res.json([]);
    res.json(await stats.publicSidebar(placement));
  });

  // ---------- Personnalisation de la page d’accueil ----------
  // En-tête du site : onglets, logo, couleurs (lecture publique ; modification réservée à « contenu.gerer »).
  router.get("/site-header", async (_req, res) => res.json(await siteHeader.get()));
  router.get("/site-footer", async (_req, res) => res.json(await siteHeader.getFooter()));
  router.get("/staff/site-footer", async (req, res) => { await accounts.requirePermission(requireUser(req), "contenu.gerer"); res.json(await siteHeader.getFooter()); });
  router.put("/staff/site-footer", async (req, res) => res.json(await siteHeader.saveFooter(requireUser(req), req.body ?? {})));
  // Formulaire de l'accueil : dépôt public (limité par adresse et par bloc), lecture/traitement réservés à « contenu.gerer ».
  router.post("/home-forms/:blockId", async (req, res) => {
    limiter.hit(`hform:${req.ip}`, 5, 60 * 60_000);
    limiter.hit(`hform:${req.params.blockId}`, 300, 60 * 60_000); // large : ne doit pas pouvoir être épuisé par quelques adresses
    res.status(201).json(await homeForms.submit({ ...(req.body ?? {}), blockId: req.params.blockId }));
  });
  router.get("/staff/home-forms", async (req, res) => res.json({ items: await homeForms.list(requireUser(req), req.query.status), newCount: await homeForms.count(requireUser(req)) }));
  router.post("/staff/home-forms/:id/handle", async (req, res) => res.json(await homeForms.handle(requireUser(req), req.params.id)));
  router.delete("/staff/home-forms/:id", async (req, res) => res.json(await homeForms.remove(requireUser(req), req.params.id)));
  router.get("/home-layout", async (_req, res) => res.json(await siteHeader.getLayout()));
  router.get("/staff/home-layout", async (req, res) => res.json(await siteHeader.getLayoutForStaff(requireUser(req))));
  router.post("/staff/home-block-image", async (req, res) => res.status(201).json(await siteHeader.uploadBlockImage(requireUser(req), req.body?.dataUrl)));
  router.get("/staff/home-layout-preview", async (req, res) => res.json(await siteHeader.previewLayout(requireUser(req))));
  router.put("/staff/home-layout/draft", async (req, res) => res.json(await siteHeader.saveLayoutDraft(requireUser(req), req.body ?? {})));
  router.delete("/staff/home-layout/draft", async (req, res) => res.json(await siteHeader.discardLayoutDraft(requireUser(req))));
  router.put("/staff/home-layout", async (req, res) => res.json(await siteHeader.saveLayout(requireUser(req), req.body ?? {})));
  router.get("/staff/site-header", async (req, res) => res.json(await siteHeader.getForStaff(requireUser(req))));
  router.put("/staff/site-header", async (req, res) => res.json(await siteHeader.save(requireUser(req), req.body ?? {})));
  router.post("/staff/site-header/logo", async (req, res) => res.status(201).json(await siteHeader.uploadLogo(requireUser(req), req.body?.dataUrl)));
  router.put("/staff/site-header/logo", async (req, res) => res.json(await siteHeader.saveLogo(requireUser(req), req.body ?? {})));
  router.get("/homepage-settings", async (_req, res) => res.json(await homepageSettings.get()));
  router.get("/platform-settings", async (_req, res) => res.json(await stats.publicPlatform()));
  // Langues et catégories actives : lues par le site public (sélecteur de langue, filtres et formulaire d'annonce).
  router.get("/config/taxonomy", async (_req, res) => {
    res.setHeader("Cache-Control", "public, max-age=60");
    res.json(await stats.publicTaxonomy());
  });
  router.put("/staff/homepage-settings", async (req, res) => res.json(await homepageSettings.save(requireUser(req), req.body ?? {})));
  router.post("/staff/homepage-image", async (req, res) => res.status(201).json(await homepageSettings.uploadImage(requireUser(req), req.body?.dataUrl)));

  // Partenaires : liste publique (actifs) ; ajout, modification, masquage, retrait et logo réservés aux administrateurs.
  // ---------- Quartiers et pays : lecture publique, gestion SUPERADMIN (contrôlé dans le service) ----------
  router.get("/places", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await places.listPublic()); });
  
  // ---------- Délégations Owner Center (DEC-003) ----------
  router.get("/staff/owner/access", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const userId = requireUser(req);
    const access = await services.ownerDelegations.accessFor(userId);
    // P1 : le serveur déclare aussi les écrans autorisés ; le menu ne décide plus rien.
    // Droits utiles à l'interface : elle ne propose que les actions que le serveur acceptera.
    const permissions = [];
    for (const p of ["contenu.gerer", "moderation.review"]) {
      try { await services.accounts.requirePermission(userId, p); permissions.push(p); }
      catch (error) { if (error?.status !== 403) throw error; }
    }
    const contactDesk = (await services.contactCentral.deskMembers()).includes(userId);
    res.json({ ...access, screens: await services.ownerDelegations.screensFor(userId), permissions, contactDesk });
  });
  router.get("/staff/owner/delegations", async (req, res) => {
    res.json(await services.ownerDelegations.list(requireUser(req)));
  });
  router.post("/staff/owner/delegations", async (req, res) => {
    const { userId, module } = req.body ?? {};
    res.json(await services.ownerDelegations.grant(requireUser(req), userId, module));
  });
  router.post("/staff/owner/delegations/revoke", async (req, res) => {
    const { userId, module } = req.body ?? {};
    res.json(await services.ownerDelegations.revoke(requireUser(req), userId, module));
  });

  // ---------- Permissions nommées accordées à titre individuel (BUG-004) : réservé à `permissions.grant`, contrôlé dans le service ----------
  router.get("/staff/permissions", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await services.permissionGrants.list(requireUser(req)));
  });
  router.post("/staff/permissions/grant", async (req, res) => {
    const { userId, permission, reason, days } = req.body ?? {};
    res.json(await services.permissionGrants.grant(requireUser(req), { userId, permission, reason, days }));
  });
  router.post("/staff/permissions/revoke", async (req, res) => {
    const { userId, permission } = req.body ?? {};
    res.json(await services.permissionGrants.revoke(requireUser(req), { userId, permission }));
  });

router.get("/staff/owner/places", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await places.listForOwner(requireUser(req))); });
  router.post("/staff/owner/zones", async (req, res) => res.status(201).json(await places.createZone(requireUser(req), req.body ?? {})));
  router.post("/staff/owner/zones/bulk", async (req, res) => res.status(201).json(await places.createZones(requireUser(req), { countryCode: clean(req.body?.countryCode, 2), lines: clean(req.body?.lines, 30000) })));
  router.put("/staff/owner/zones/:id", async (req, res) => res.json(await places.updateZone(requireUser(req), id(req), req.body ?? {})));
  router.post("/staff/owner/zones/:id/active", async (req, res) => res.json(await places.setZoneActive(requireUser(req), id(req), req.body?.active)));
  router.post("/staff/owner/zones/:id/delete", async (req, res) => res.json(await places.removeZone(requireUser(req), id(req))));
  router.post("/staff/owner/countries", async (req, res) => res.status(201).json(await places.createCountry(requireUser(req), req.body ?? {})));
  router.put("/staff/owner/countries/:code", async (req, res) => res.json(await places.updateCountry(requireUser(req), clean(req.params.code, 2), req.body ?? {})));
  router.post("/staff/owner/countries/:code/active", async (req, res) => res.json(await places.setCountryActive(requireUser(req), clean(req.params.code, 2), req.body?.active)));
  router.post("/staff/owner/countries/:code/delete", async (req, res) => res.json(await places.removeCountry(requireUser(req), clean(req.params.code, 2))));
  router.get("/partners", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await partners.listPublic()); });
  router.get("/staff/partners", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); res.setHeader("Cache-Control", "no-store"); res.json(await partners.listForStaff(staffId)); });
  router.post("/staff/partners", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); return res.status(201).json(await partners.create(staffId, req.body ?? {})); });
  router.put("/staff/partners/:id", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); res.json(await partners.update(staffId, id(req), req.body ?? {})); });
  router.post("/staff/partners/:id/status", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); res.json(await partners.setStatus(staffId, id(req), clean(req.body?.status, 10))); });
  router.post("/staff/partners/:id/delete", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); res.json(await partners.remove(staffId, id(req))); });
  router.post("/staff/partner-logo", async (req, res) => { const staffId = await requireOwnerModule(req, "partners"); return res.status(201).json(await partners.uploadLogo(staffId, req.body?.dataUrl)); });

  router.get("/staff/moderation-audit.pdf", async (req, res) => {
    await accounts.requirePermission(requireUser(req), "audit.read");
    const rows = await moderationAudit.list({ targetType: req.query.targetType || undefined, targetId: req.query.targetId || undefined, actorId: req.query.actorId || undefined, limit: 500, offset: 0 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=audit-moderation.pdf");
    res.setHeader("Cache-Control", "no-store");
    res.send(moderationAuditToPdf(rows));
  });
  // ---------- Centre de contrôle (droits vérifiés par chaque service) ----------
  router.get("/staff/queue", async (req, res) => res.json(await moderation.queue(await requireOwnerGate(req, "moderation"))));
  // ---------- Journal d'audit de modération (E09) ----------
  router.get("/staff/moderation-audit", async (req, res) => {
    await accounts.requirePermission(requireUser(req), "audit.read");
    res.setHeader("Cache-Control", "no-store");
    res.json(await moderationAudit.list({
      targetType: req.query.targetType || undefined,
      targetId: req.query.targetId || undefined,
      actorId: req.query.actorId || undefined,
      limit: Number(req.query.limit) || 50,
      offset: Number(req.query.offset) || 0,
    }));
  });
  // ---------- Owner Control Center v2 : tableau de bord, journal des mouvements, traçage (SUPERADMIN, contrôlé dans le service) ----------
  const feedQuery = (q) => ({ sources: clean(q.sources, 400), categories: clean(q.categories, 200), q: clean(q.q, 80), actor: clean(q.actor, 80), from: clean(q.from, 40), to: clean(q.to, 40), before: clean(q.before, 40), limit: q.limit });
  router.get("/staff/owner/dashboard", async (req, res) => res.json(await ownerCenter.dashboard(await requireOwnerModule(req, ["dashboard", "overview"]), { days: Number(req.query.days) || 30 })));
  // Centre « Utilisateurs » : annuaire filtrable, agrégats, export, analyse d'un compte.
  const userFilters = (q) => ({ q: clean(q.q, 80), segment: clean(q.segment, 12), status: clean(q.status, 12), role: clean(q.role, 12), advertiser: clean(q.advertiser, 12), listings: clean(q.listings, 8), premium: clean(q.premium, 4), verified: clean(q.verified, 4), dateField: clean(q.dateField, 8), from: clean(q.from, 10), to: clean(q.to, 10), sort: clean(q.sort, 10), dir: clean(q.dir, 4), page: q.page, pageSize: q.pageSize });
  router.get("/staff/owner/users", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await userCenter.directory(await requireOwnerModule(req, "users"), userFilters(req.query))); });
  router.get("/staff/owner/users/aggregates", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await userCenter.aggregates(await requireOwnerModule(req, "users"))); });
  router.get("/staff/owner/users/export.csv", async (req, res) => {
    const userId = await requireOwnerModule(req, "users");
    limiter.hit(`users-export:${userId}`, 10, 60 * 60_000);
    const body = await userCenter.exportCsv(userId, userFilters(req.query));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=utilisateurs.csv");
    res.setHeader("Cache-Control", "no-store");
    res.send(body);
  });
  router.get("/staff/owner/users/:id/analysis", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const actor = await requireOwnerModule(req, "users");
    const out = await userCenter.analysis(actor, id(req));
    // Validations Premium (qui, quand), exceptions accordées (jurisprudence) et conditions officielles : lecture seule, côté équipe.
    const [premiumFiles, ruleExceptions, rules, acquired, premiumState] = await Promise.all([premiumRequests.historyForAccount(actor, id(req)).catch(() => []), services.ruleExceptions.listForUser(id(req)).catch(() => []), services.ruleExceptions.official().catch(() => null), services.ruleExceptions.acquired(id(req)).catch(() => null), services.ruleExceptions.premiumState(id(req)).catch(() => null)]);
    res.json({ ...out, premiumFiles, ruleExceptions, rules, acquired, premiumState, exceptionCatalogue: services.ruleExceptions.catalogue });
  });
  router.post("/staff/owner/users/:id/rule-exceptions", async (req, res) => res.status(201).json(await services.ruleExceptions.grant(await requireOwnerGate(req, "users"), id(req), { rule: clean(req.body?.rule, 40), reason: clean(req.body?.reason, 500), days: req.body?.days })));
  router.post("/staff/owner/users/:id/premium-unlimited", async (req, res) => res.json(await services.ruleExceptions.setPremiumUnlimited(await requireOwnerGate(req, "users"), id(req), { on: req.body?.on === true, reason: clean(req.body?.reason, 500) })));
  router.post("/staff/rule-exceptions/:id/revoke", async (req, res) => res.json(await services.ruleExceptions.revoke(await requireOwnerGate(req, "users"), id(req), { reason: clean(req.body?.reason, 300) })));
  // Conditions officielles : lecture pour l'équipe, décision du superadmin seul (contrôle dans le service).
  const whatsappState = () => { const w = config.whatsapp ?? {}; return { token: Boolean(w.token), phoneNumberId: Boolean(w.phoneNumberId), template: Boolean(w.templatePremium), ready: Boolean(w.token && w.phoneNumberId && w.templatePremium) }; };
  router.get("/staff/rules", async (req, res) => { await requireOwnerModule(req, "rules"); res.setHeader("Cache-Control", "no-store"); res.json({ rules: await services.ruleExceptions.official(), criteria: Object.entries(CRITERIA).map(([code, label]) => ({ code, label })), catalogue: services.ruleExceptions.catalogue, whatsapp: whatsappState() }); });
  router.put("/staff/rules", async (req, res) => {
    const value = req.body?.value ?? req.body;
    if (value?.whatsappDecisionEnabled === true && !whatsappState().ready) throw new AppError(409, "WhatsApp ne peut pas être activé : jeton, identifiant du numéro et modèle de message ne sont pas tous installés sur le serveur.");
    res.json(await services.ruleExceptions.saveOfficial(requireUser(req), value));
  });
  router.get("/staff/owner/activity/catalog", async (req, res) => { res.setHeader("Cache-Control", "private, no-store"); res.json(await ownerCenter.catalog(await requireOwnerModule(req, "activity"))); });
  router.get("/staff/owner/activity/summary", async (req, res) => { res.setHeader("Cache-Control", "private, no-store"); res.json(await ownerCenter.summary(await requireOwnerModule(req, "activity"), { days: Number(req.query.days) || 7 })); });
  router.get("/staff/owner/activity/connections", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await ownerCenter.connections(await requireOwnerModule(req, "activity"), { days: Number(req.query.days) || 30 })); });
  for (const format of ["csv", "pdf"]) {
    router.get(`/staff/owner/activity/connections.${format}`, async (req, res) => {
      const userId = await requireOwnerModule(req, "activity");
      limiter.hit(`activity-export:${userId}`, 10, 60 * 60_000);
      const file = await ownerCenter.exportConnections(userId, { days: Number(req.query.days) || 30, format });
      res.setHeader("Content-Type", file.type);
      res.setHeader("Content-Disposition", `attachment; filename=${file.filename}`);
      res.setHeader("Cache-Control", "no-store");
      res.send(file.body);
    });
  }
  router.get("/staff/owner/activity/trace", async (req, res) => { res.setHeader("Cache-Control", "private, no-store"); res.json(await ownerCenter.trace(await requireOwnerModule(req, "activity"), { type: clean(req.query.type, 10), id: clean(req.query.id, 80), before: clean(req.query.before, 40), limit: req.query.limit })); });
  router.get("/staff/owner/activity/export.pdf", async (req, res) => {
    const userId = await requireOwnerModule(req, "activity");
    limiter.hit(`activity-export:${userId}`, 10, 60 * 60_000);
    const pdf = await ownerCenter.exportPdf(userId, feedQuery(req.query ?? {}));
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=mouvements-${brandSlug()}.pdf`);
    res.setHeader("Cache-Control", "no-store");
    res.send(pdf);
  });
  router.get("/staff/owner/activity/export.csv", async (req, res) => {
    const userId = await requireOwnerModule(req, "activity");
    limiter.hit(`activity-export:${userId}`, 10, 60 * 60_000);
    const csv = await ownerCenter.exportCsv(userId, feedQuery(req.query ?? {}));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=mouvements-${brandSlug()}.csv`);
    res.setHeader("Cache-Control", "no-store");
    res.send(csv);
  });
  router.get("/staff/owner/activity", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await ownerCenter.feed(await requireOwnerModule(req, "activity"), feedQuery(req.query ?? {}))); });
  router.get("/staff/owner/security-log", async (req, res) => { res.setHeader("Cache-Control", "private, no-store"); res.json(await ownerCenter.securityLogStatus(requireUser(req))); });
  router.put("/staff/owner/security-log", async (req, res) => { res.setHeader("Cache-Control", "private, no-store"); res.json(await ownerCenter.setSecurityLog(requireUser(req), req.body?.enabled === true)); });
  // Gestion économique (cahier du 28/11/2026) : Monetization Manager et catalogue. Permissions « economie.* » contrôlées dans le service.
  const economyBody = (req) => ({ enabled: req.body?.enabled, confirm: req.body?.confirm === true });
  router.get("/staff/economy/monetization", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.monetization.overview(requireUser(req))); });
  router.put("/staff/economy/monetization/global", async (req, res) => res.json(await services.monetization.setGlobal(requireUser(req), economyBody(req))));
  router.put("/staff/economy/monetization/modules/:code", async (req, res) => res.json(await services.monetization.setModule(requireUser(req), clean(req.params.code, 40), economyBody(req))));
  router.put("/staff/economy/monetization/modules/:code/categories/:category", async (req, res) =>
    res.json(await services.monetization.setCategory(requireUser(req), clean(req.params.code, 40), clean(req.params.category, 20), economyBody(req))));
  router.put("/staff/economy/monetization/modules/:code/countries/:country", async (req, res) =>
    res.json(await services.monetization.setCountry(requireUser(req), clean(req.params.code, 40), clean(req.params.country, 2), economyBody(req))));
  router.post("/staff/economy/monetization/simulate", async (req, res) => res.json(await services.monetization.simulate(requireUser(req), clean(req.body?.userId, 80),
    { module: clean(req.body?.module, 40), productCode: req.body?.productCode ? clean(req.body.productCode, 40) : null, country: req.body?.country ? clean(req.body.country, 2) : null })));
  router.get("/staff/economy/products", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.monetization.products(requireUser(req), { module: req.query.module ? clean(req.query.module, 40) : null })); });
  router.put("/staff/economy/products", async (req, res) => res.json(await services.monetization.saveProduct(requireUser(req), req.body ?? {})));
  router.put("/staff/economy/products/:code/active", async (req, res) =>
    res.json(await services.monetization.setProductActive(requireUser(req), clean(req.params.code, 40), { active: req.body?.active, confirm: req.body?.confirm === true })));
  // Commandes du catalogue (Phase 2). Le client n'envoie ni prix ni devise : tout est lu en base par le service.
  router.post("/orders", async (req, res) => res.status(201).json(await services.orders.create(requireUser(req), {
    productCode: clean(req.body?.productCode, 40), country: clean(req.body?.country, 2), quantity: req.body?.quantity ?? 1,
    durationMonths: req.body?.durationMonths ?? null, termsVersion: req.body?.termsVersion ?? null,
    target: req.body?.target ? { type: clean(req.body.target.type, 30), id: clean(req.body.target.id, 80) } : null })));
  router.post("/orders/:id/pay", async (req, res) => res.json(await services.orders.pay(requireUser(req), id(req))));
  router.post("/orders/:id/cancel", async (req, res) => res.json(await services.orders.cancel(requireUser(req), id(req))));
  router.post("/orders/:id/refund-request", async (req, res) => res.json(await services.orders.requestRefund(requireUser(req), id(req), clean(req.body?.reason, 300))));
  router.get("/me/orders", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.orders.mine(requireUser(req), { page: req.query.page })); });
  // Mise en avant professionnelle : produit distinct de la mise à la une d'une annonce.
  router.get("/me/partner-boost/products", async (req, res) => {
    const userId = requireUser(req);
    res.setHeader("Cache-Control", "no-store");
    const profile = (await advertiserCenter.directory({ onlyId: userId })).items?.[0] ?? null;
    const products = profile?.certified
      ? await services.monetization.availableProducts(userId, { module: "SPONSORED", country: "ML", prefix: "PARTNER_BOOST_" })
      : [];
    res.json({ eligible: profile?.certified === true, currentUntil: profile?.partnerBoostUntil ?? null, products });
  });
  router.post("/me/partner-boost/orders", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`partner-boost:${userId}`, 5, 60 * 60_000);
    const productCode = clean(req.body?.productCode, 40).toUpperCase();
    if (!productCode.startsWith("PARTNER_BOOST_")) throw forbidden("Produit de mise en avant professionnelle invalide.");
    res.status(201).json(await services.orders.createOrder(userId, {
      productCode, country: "ML", quantity: 1, termsVersion: req.body?.termsVersion ?? null,
      target: { type: "professional", id: userId },
    }));
  });

  // Abonnements agences : le serveur contrôle le statut d'agence, les avantages et la durée facturée.
  router.get("/me/agency-plans", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.agencySubscriptions.availablePlans(requireUser(req))); });
  router.get("/me/agency-subscription", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.agencySubscriptions.mine(requireUser(req)).catch(notForThisAccount(null))); });
  router.post("/me/agency-subscription/orders", async (req, res) => res.status(201).json(await services.agencySubscriptions.createOrder(requireUser(req), {
    planCode: clean(req.body?.planCode, 30), months: req.body?.months, termsVersion: req.body?.termsVersion ?? null,
  })));
  // Compatibilité API : les anciennes URL restent acceptées, mais création et commande
  // passent désormais obligatoirement par le workflow unique de soumission/modération.
  router.get("/me/campaigns", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.agencySubscriptions.myCampaigns(requireUser(req)).catch(notForThisAccount([]))); });
  router.post("/me/campaigns", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-submit:${userId}`, 10, 60 * 60_000);
    const linkUrl = clean(req.body?.linkUrl, 500) || (clean(req.body?.listingId, 80) ? "#/annonces" : "");
    const destinationType = /^https:\/\//i.test(linkUrl) ? "EXTERNAL" : "INTERNAL";
    res.status(201).json(await campaignModeration.submit(userId, {
      name: clean(req.body?.name, 80),
      objective: clean(req.body?.objective, 120) || "Présenter l'offre et générer des contacts",
      format: "IMAGE",
      content: clean(req.body?.content, 500),
      placement: clean(req.body?.placement, 30),
      city: clean(req.body?.city, 120),
      neighborhood: clean(req.body?.neighborhood, 120),
      category: clean(req.body?.category, 80),
      listingId: clean(req.body?.listingId, 80),
      imageUrl: clean(req.body?.imageUrl, 300),
      imageData: typeof req.body?.imageData === "string" ? req.body.imageData.slice(0, 2_900_000) : undefined,
      destination: { type: destinationType, value: linkUrl },
      ctaLabel: clean(req.body?.ctaLabel, 30),
    }));
  });
  router.post("/me/campaigns/:id/sponsorship-order", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`campaign-order:${userId}`, 5, 10 * 60_000);
    res.status(201).json(await campaignModeration.createSponsorshipOrder(userId, id(req), {
      durationDays: req.body?.durationDays, termsVersion: req.body?.termsVersion ?? null, acceptTerms: req.body?.acceptTerms === true,
    }));
  });
  router.get("/staff/economy/agency-plans", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.agencySubscriptions.adminPlans(requireUser(req))); });
  router.put("/staff/economy/agency-plans/:code", async (req, res) => res.json(await services.agencySubscriptions.updatePlan(requireUser(req), clean(req.params.code, 30), req.body ?? {})));
  router.post("/staff/economy/agency-subscriptions/:id/cancel", async (req, res) => res.json(await services.agencySubscriptions.cancel(requireUser(req), id(req), clean(req.body?.reason, 500))));
  // Apporteurs d'affaires (Phase 4) : aucun montant, statut ni commission n'est lu depuis le navigateur d'un apporteur.
  router.get("/referral/rules", async (_req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.referrals.rules()); });
  router.get("/me/referral", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.referrals.me(requireUser(req))); });
  router.post("/referral/apply", async (req, res) => res.status(201).json(await services.referrals.apply(requireUser(req), req.body ?? {})));
  router.post("/referral/claim", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`referral-claim:${userId}`, 10, 60 * 60_000);
    res.json(await services.referrals.claim(userId, clean(req.body?.code, 20)));
  });
  router.post("/referral/disputes", async (req, res) => res.status(201).json(await services.referrals.dispute(requireUser(req), {
    claimId: req.body?.claimId ? clean(req.body.claimId, 80) : null, commissionId: req.body?.commissionId ? clean(req.body.commissionId, 80) : null, reason: clean(req.body?.reason, 2000) })));
  router.get("/staff/economy/referral", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.referrals.adminOverview(requireUser(req))); });
  router.put("/staff/economy/referral/settings", async (req, res) => res.json(await services.referrals.saveSettings(requireUser(req), { attributionDays: req.body?.attributionDays, rulesText: req.body?.rulesText })));
  router.put("/staff/economy/referral/rates", async (req, res) => res.json(await services.referrals.saveRate(requireUser(req), {
    activity: clean(req.body?.activity, 40), country: clean(req.body?.country, 2), amount: req.body?.amount, active: req.body?.active, confirm: req.body?.confirm === true })));
  router.post("/staff/economy/referral/partners/:id/decision", async (req, res) => res.json(await services.referrals.decidePartner(requireUser(req), id(req), { action: clean(req.body?.action, 20), note: clean(req.body?.note, 500) })));
  // Interrupteur « referral_journal » (TASK-012 étape 2) : écriture des commissions validées au journal financier ; coupé par défaut.
  router.get("/staff/economy/referral/journal", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.referralJournal.status(requireUser(req))); });
  router.put("/staff/economy/referral/journal", async (req, res) => res.json(await services.referralJournal.setEnabled(requireUser(req), req.body?.enabled, { confirm: req.body?.confirm === true })));
  router.post("/staff/economy/referral/commissions/:id/decision", async (req, res) => res.json(await services.referrals.decideCommission(requireUser(req), id(req), { to: clean(req.body?.to, 20), note: clean(req.body?.note, 500) })));
  router.post("/staff/economy/referral/disputes/:id/decision", async (req, res) => res.json(await services.referrals.decideDispute(requireUser(req), id(req), { accept: req.body?.accept === true, note: clean(req.body?.note, 500) })));
  router.get("/me/publication-credits", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.publicationCredits.balance(requireUser(req))); });
  router.get("/orders/catalog/:module", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.orders.available(requireUser(req), { module: req.params.module, country: req.query.country ?? null })); });
  router.get("/staff/economy/orders", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.orders.adminList(requireUser(req), { status: req.query.status ? clean(req.query.status, 20) : null, page: req.query.page })); });
  router.get("/staff/economy/orders/:id", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.orders.adminDetail(requireUser(req), id(req))); });
  router.post("/staff/economy/orders/:id/reject-refund", async (req, res) => res.json(await services.orders.rejectRefund(requireUser(req), id(req), clean(req.body?.note, 300))));
  // Centre des activations : réservé au Superadmin (contrôle dans le service).
  router.get("/staff/owner/activations", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.activations.overview(requireUser(req))); });
  router.put("/staff/owner/activations/:key", async (req, res) => res.json(await services.activations.set(requireUser(req), clean(req.params.key, 40), req.body?.enabled, {
    expected: typeof req.body?.expected === "boolean" ? req.body.expected : null,
    reason: clean(req.body?.reason, 300) || null,
  })));
  // Contrôles réels d'une capacité (aucune écriture métier, aucun secret renvoyé).
  router.post("/staff/owner/activations/:key/verify", async (req, res) => res.json(await services.activations.verify(requireUser(req), clean(req.params.key, 40))));
  // Assistant guidé : plan d'activation, étapes manquantes, activation contrôlée.
  router.get("/staff/owner/activations/:key/guide", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.activations.guide(requireUser(req), clean(req.params.key, 40))); });
  router.post("/staff/owner/activations/:key/activate", async (req, res) => res.json(await services.activations.activate(requireUser(req), clean(req.params.key, 40), {
    confirm: req.body?.confirm === true, reason: clean(req.body?.reason, 300) || null,
  })));
  router.get("/staff/owner/observatory", async (req, res) => { res.setHeader("Cache-Control", "no-store"); await requireOwnerModule(req, "observatory"); res.json(await observatory.report({ from: clean(req.query.from, 10), to: clean(req.query.to, 10) })); });
  // Statistiques en lecture seule : bandeau par écran (droits de l'écran) et connaissance des membres (Superadmin).
  router.get("/staff/owner/insights/:screen", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.insights.screen(requireUser(req), clean(req.params.screen, 40), { days: clean(req.query.days, 4) })); });
  router.get("/staff/owner/audience", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.insights.audience(requireUser(req), { days: clean(req.query.days, 4) })); });
  // Actions de l'Owner Center : préférences, journal des exports, suivi des prospects, liste du jour, résumé hebdomadaire.
  router.get("/staff/owner/preferences", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.ownerActions.getPreferences(requireUser(req))); });
  router.put("/staff/owner/preferences", async (req, res) => res.json(await services.ownerActions.setPreferences(requireUser(req), req.body?.prefs)));
  router.post("/staff/owner/exports", async (req, res) => res.json(await services.ownerActions.logExport(requireUser(req), { screen: req.body?.screen, rows: req.body?.rows, columns: req.body?.columns })));
  router.post("/staff/owner/audience/:id/follow", async (req, res) => res.json(await services.ownerActions.followProspect(requireUser(req), id(req), { days: req.body?.days })));
  router.get("/staff/owner/today", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.ownerActions.today(requireUser(req))); });
  router.get("/staff/owner/digest", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await services.ownerActions.getDigest(requireUser(req))); });
  router.put("/staff/owner/digest", async (req, res) => res.json(await services.ownerActions.setDigest(requireUser(req), req.body?.enabled)));
  router.post("/staff/owner/digest/test", async (req, res) => res.json(await services.ownerActions.testDigest(requireUser(req))));
  router.get("/staff/owner/overview", async (req, res) => res.json(await stats.ownerOverview(await requireOwnerModule(req, "overview"))));
  router.get("/staff/owner/crm", async (req, res) => res.json(await stats.crmOverview(await requireOwnerModule(req, "crm"), { limit: Number(req.query.limit) || 50 })));
  router.get("/staff/owner/report.pdf", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const staffId = await requireOwnerModule(req, "report.pdf");
    const pdf = await stats.reportPdf(staffId);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=owner-report.pdf");
    res.send(pdf);
  });
  router.get("/staff/owner/premium-funnel", async (req, res) => res.json(await stats.premiumFunnel(await requireOwnerModule(req, "premium-funnel"), req.query.days)));
  router.get("/staff/owner/regions", async (req, res) => res.json(await stats.regionsOverview(await requireOwnerModule(req, "regions"))));
  // Offres : une seule implémentation, celle de `payments` (permission `offres.tarifs` pour l'écriture,
  // `payments.manage` pour la lecture). L'ancienne implémentation `stats.manageOffers` a été retirée :
  // deux gates différents sur le même objet laissaient un ADMIN lire les tarifs par une porte et pas par l'autre.
  router.get("/staff/owner/offers", async (req, res) => res.json(await payments.adminOffers(await requireOwnerGate(req, "payments"))));
  router.post("/staff/owner/offers", async (req, res) => res.status(201).json(await payments.createOffer(requireUser(req), req.body ?? {})));
  router.post("/staff/owner/offers/toggle", async (req, res) => res.json(await payments.toggleOffer(requireUser(req), req.body?.code)));
  router.get("/staff/owner/restores", async (req, res) => res.json(await stats.listRestores(requireUser(req))));
  router.post("/staff/owner/restores", async (req, res) => res.status(201).json(await stats.logRestore(requireUser(req), req.body?.backupId, req.body?.note)));
  router.get("/staff/owner/subscriptions", async (req, res) => res.json(await stats.subscriptionsOverview(await requireOwnerModule(req, "subscriptions"))));
  router.post("/staff/owner/ai/write", async (req, res) => res.json(await stats.aiWriteAssist(requireUser(req), req.body ?? {})));
  router.get("/staff/owner/ai", async (req, res) => res.json(await stats.aiAssist(requireUser(req))));
  router.get("/staff/owner/report", async (req, res) => res.json(await stats.fullReport(await requireOwnerModule(req, "report"))));
  router.get("/staff/owner/logo", async (req, res) => res.json(await stats.getLogo(requireUser(req))));
  // Ancienne route conservée pour compatibilité : elle délègue au propriétaire canonique du logo.
  router.put("/staff/owner/logo", async (req, res) => res.json(await siteHeader.saveLogo(requireUser(req), req.body ?? {})));
  router.get("/staff/owner/newsletters", async (req, res) => res.json(await stats.listNewsletters(requireUser(req))));
  router.get("/staff/owner/newsletters/:id/deliveries", async (req, res) => res.json(await stats.newsletterDeliverySummary(requireUser(req), id(req))));
  router.post("/staff/owner/newsletters", async (req, res) => res.status(201).json(await stats.createNewsletter(requireUser(req), req.body ?? {})));
  router.post("/staff/owner/newsletters/:id/send", async (req, res) => res.json(await stats.sendNewsletter(requireUser(req), id(req))));
  router.get("/staff/owner/legal", async (req, res) => res.json(await stats.getLegalPages(requireUser(req))));
  router.put("/staff/owner/legal", async (req, res) => res.json(await stats.saveLegalPages(requireUser(req), req.body ?? {})));
  // Ancienne adresse du plan du site (URLs en « #/ », non indexables) : le vrai plan est servi par /sitemap.xml (pages rendues côté serveur).
  router.get("/sitemap.xml", (req, res) => res.redirect(301, "/sitemap.xml"));
  router.get("/staff/owner/seo", async (req, res) => res.json(await stats.getSeoSettings(requireUser(req))));
  router.put("/staff/owner/seo", async (req, res) => res.json(await stats.saveSeoSettings(requireUser(req), req.body ?? {})));
  router.post("/staff/owner/broadcast", async (req, res) => {
    const out = await stats.broadcastNotification(requireUser(req), req.body ?? {});
    res.status(201).json(out);
  });
  router.get("/staff/owner/pipeline", async (req, res) => res.json(await stats.crmPipeline(await requireOwnerModule(req, ["pipeline", "crm"]))));
  router.post("/staff/owner/pipeline", async (req, res) => res.status(201).json(await stats.createPipelineItem(await requireOwnerModule(req, "pipeline"), req.body ?? {})));
  router.post("/staff/owner/pipeline/:id/follow-up", async (req, res) => res.json(await services.ownerActions.setFollowUp(await requireOwnerModule(req, "pipeline"), id(req), req.body?.date)));
  router.post("/staff/owner/pipeline/:id/stage", async (req, res) => res.json(await stats.updatePipelineStage(await requireOwnerModule(req, "pipeline"), id(req), String(req.body?.stage || ""))));
  router.get("/staff/owner/languages", async (req, res) => res.json(await stats.getLanguages(requireUser(req))));
  router.post("/staff/owner/languages/toggle", async (req, res) => res.json(await stats.toggleLanguage(requireUser(req), req.body?.code)));
  router.get("/staff/owner/redirects", async (req, res) => res.json(await stats.getRedirects(requireUser(req))));
  router.post("/staff/owner/redirects", async (req, res) => res.status(201).json(await stats.createRedirect(requireUser(req), req.body ?? {})));
  router.get("/staff/owner/categories", async (req, res) => res.json(await stats.getCategories(requireUser(req))));
  router.post("/staff/owner/categories/family", async (req, res) => res.json(await stats.setCategoryFamily(requireUser(req), req.body?.code, req.body?.family)));
  router.post("/staff/owner/categories/toggle", async (req, res) => res.json(await stats.toggleCategory(requireUser(req), req.body?.code)));
  router.get("/staff/owner/trends", async (req, res) => res.json(await stats.trends(await requireOwnerModule(req, ["trends", "regions"]), { days: Number(req.query.days) || 90 })));
  router.get("/staff/owner/charts", async (req, res) => res.json(await stats.chartData(await requireOwnerModule(req, "charts"), { days: Number(req.query.days) || 30 })));
  router.post("/staff/owner/visits/:id/status", async (req, res) => {
    const out = await stats.updateVisitStatus(await requireOwnerModule(req, "visits"), id(req), String(req.body?.status || ""));
    res.json(out);
  });
  router.get("/me/newsletter", async (req, res) => res.json(await stats.newsletterOptIn(requireUser(req))));
  router.put("/me/newsletter", async (req, res) => res.json(await stats.setNewsletterOptIn(requireUser(req), req.body?.subscribed === true)));
  router.get("/me/newsletter/history", async (req, res) => res.json(await stats.newsletterConsentHistory(requireUser(req))));
  router.get("/me/complaints", async (req, res) => res.json(await stats.myComplaints(requireUser(req))));
  router.post("/me/complaints", async (req, res) => res.status(201).json(await stats.createMyComplaint(requireUser(req), req.body ?? {})));
  router.get("/me/complaints/:id", async (req, res) => res.json(await stats.myComplaintDetail(requireUser(req), id(req))));
  router.post("/me/complaints/:id/comment", async (req, res) => res.json(await stats.addMyComment(requireUser(req), id(req), req.body?.content)));
  router.get("/staff/owner/complaints/:id", async (req, res) => res.json(await stats.getComplaint(await requireOwnerModule(req, "complaints"), id(req))));
  router.post("/staff/owner/complaints/:id/assign", async (req, res) => res.json(await stats.assignComplaint(await requireOwnerModule(req, "complaints"), id(req), req.body?.assigneeId)));
  router.post("/staff/owner/complaints/:id/comment", async (req, res) => res.json(await stats.addComplaintComment(await requireOwnerModule(req, "complaints"), id(req), req.body?.content, req.body?.visible === true)));
  router.post("/staff/owner/complaints/:id/close", async (req, res) => res.json(await stats.closeComplaint(await requireOwnerModule(req, "complaints"), id(req))));
  router.post("/staff/owner/complaints/:id/resolve", async (req, res) => res.json(await stats.resolveComplaint(await requireOwnerModule(req, "complaints"), id(req), req.body?.resolution)));
  router.get("/staff/owner/incidents", async (req, res) => res.json(await stats.listIncidents(await requireOwnerModule(req, ["incidents", "monitoring"]))));
  router.post("/staff/owner/incidents", async (req, res) => res.status(201).json(await stats.createIncident(await requireOwnerModule(req, "incidents"), req.body ?? {})));
  router.post("/staff/owner/incidents/:id/resolve", async (req, res) => res.json(await stats.resolveIncident(await requireOwnerModule(req, "incidents"), id(req))));
  router.get("/staff/owner/complaints", async (req, res) => res.json(await stats.complaintsOverview(await requireOwnerModule(req, "complaints"))));
  router.post("/staff/owner/backup/auto", async (req, res) => res.json(await stats.autoBackupNow(requireUser(req))));
  router.post("/staff/owner/incidents/check", async (req, res) => res.json(await stats.autoCheckIncidentsNow(requireUser(req))));
  // Les fichiers de sauvegarde survivent-ils à une mise en ligne ? (BACKUP_DIR réglé ; toujours vrai hors production.) Droits : ceux de la liste.
  router.get("/staff/owner/backups/storage", async (req, res) => {
    await stats.listBackups(requireUser(req));
    res.json({ persistent: !config.production || Boolean(config.backup?.dirConfigured) });
  });
  router.get("/staff/owner/backups", async (req, res) => res.json(await stats.listBackups(requireUser(req))));
  router.post("/staff/owner/backups/:id/verify", async (req, res) => res.json(await stats.verifyBackup(requireUser(req), id(req))));
  router.post("/staff/owner/backups", async (req, res) => res.status(201).json(await stats.logBackup(requireUser(req), req.body?.note)));
  // Paramètres généraux de la plateforme : implémentation unique (`stats.getSettings`/`saveSettings`),
  // gardée par le même gate que `/staff/superadmin-settings` (SUPERADMIN seulement, non délégable).
  router.get("/staff/owner/settings", async (req, res) => res.json(await stats.getSettings(await requireOwnerGate(req, "settings"))));
  router.put("/staff/owner/settings", async (req, res) => res.json(await stats.saveSettings(await requireOwnerGate(req, "settings"), req.body ?? {})));
  router.put("/staff/owner/campaigns/:id", async (req, res) => res.json(await stats.updateCampaign(await requireOwnerModule(req, "campaigns"), id(req), req.body ?? {})));
  router.post("/staff/owner/campaigns/:id/status", async (req, res) => res.json(await stats.setCampaignStatus(await requireOwnerModule(req, "campaigns"), id(req), clean(req.body?.status, 12))));
  router.get("/staff/owner/marketing", async (req, res) => res.json(await stats.marketingOverview(await requireOwnerModule(req, "marketing"))));
  router.post("/staff/owner/campaigns", async (req, res) => res.status(201).json(await stats.createCampaign(await requireOwnerModule(req, "campaigns"), req.body ?? {})));
  router.get("/staff/owner/monitoring", async (req, res) => res.json(await stats.advancedMonitoring(await requireOwnerModule(req, "monitoring"))));
  router.get("/staff/owner/health", async (req, res) => res.json(await stats.health(await requireOwnerModule(req, "health"))));
  router.get("/staff/owner/agencies", async (req, res) => res.json(await stats.agenciesOverview(await requireOwnerModule(req, "agencies"))));
  router.get("/staff/owner/listings.csv", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const csv = await stats.listingsReportCsv(await requireOwnerModule(req, "report"));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=listings-report.csv");
    res.send(csv);
  });
  router.get("/staff/owner/listings.pdf", async (req, res) => {
    const pdf = await stats.listingsReportPdf(await requireOwnerModule(req, "report.pdf"));
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "attachment; filename=listings-report.pdf");
    res.setHeader("Cache-Control", "no-store");
    res.send(pdf);
  });
  router.get("/staff/owner/export.csv", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const csv = await stats.ownerExportCsv(await requireOwnerModule(req, "report"));
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=owner-overview.csv");
    res.send(csv);
  });
  router.get("/staff/stats/overview", async (req, res) => {
    const q = req.query ?? {};
    res.json(await stats.overview(await requireOwnerModule(req, "report"), { days: Number(q.days), from: clean(q.from, 10) || undefined, to: clean(q.to, 10) || undefined }));
  });
  router.get("/staff/stats/rankings", async (req, res) => {
    const q = req.query ?? {};
    res.json(await stats.rankings(await requireOwnerModule(req, "report"), { days: Number(q.days), from: clean(q.from, 10) || undefined, to: clean(q.to, 10) || undefined }));
  });
  router.get("/staff/stats/advertisers/:id", async (req, res) => {
    const q = req.query ?? {};
    res.json(await stats.advertiserSheet(await requireOwnerModule(req, "report"), id(req), { days: Number(q.days), from: clean(q.from, 10) || undefined, to: clean(q.to, 10) || undefined }));
  });
  router.get("/staff/stats/compare", async (req, res) => {
    const q = req.query ?? {};
    res.json(await stats.compareAdvertisers(await requireOwnerModule(req, "report"), clean(q.a, 80), clean(q.b, 80), { days: Number(q.days), from: clean(q.from, 10) || undefined, to: clean(q.to, 10) || undefined }));
  });
  router.post("/staff/stats/weights", async (req, res) => {
    const userId = requireUser(req);
    await accounts.requirePermission(userId, "owner.stats");
    limiter.hit(`weights:${userId}`, 20, 60 * 60_000);
    const b = req.body ?? {};
    res.json(await stats.setWeights(userId, { view: b.view, favorite: b.favorite, contactClick: b.contactClick, reason: clean(b.reason, 300) }));
  });
  router.get("/staff/accounts", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await moderation.listAccounts(await requireOwnerModule(req, "users"))); });

  router.post("/staff/listings/:id/decision", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    const action = clean(req.body?.action);
    const out = await moderation.decide(staffId, id(req), action, clean(req.body?.reason, 500));
    if (action === "APPROVE") track(req, "listing_published", { userId: staffId, listingId: id(req) });
    res.json(out);
  });
  router.post("/staff/listings/:id/feature", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    const on = Boolean(req.body?.on);
    const out = await moderation.setFeatured(staffId, id(req), on);
    res.json(out);
  });
  router.post("/staff/reports/:id/dismiss", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    const out = await moderation.dismissReport(staffId, id(req));
    res.json(out);
  });
  router.post("/staff/comments/:id/hide", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    const out = await moderation.hideComment(staffId, id(req));
    track(req, "comment_deleted", { userId: staffId, listingId: out.listingId });
    res.json({ ok: true });
  });
  router.post("/staff/accounts/:id/status", async (req, res) => {
    const staffId = await requireOwnerGate(req, "moderation");
    const status = clean(req.body?.status);
    const reason = clean(req.body?.reason, 500);
    const out = await moderation.setAccountStatus(staffId, id(req), status, reason, req.body?.until ?? null);
    if (status === "ACTIVE") await services.discover.dismissAccountReports(staffId, id(req)).catch(() => {});
    res.json(out);
  });
  router.post("/staff/accounts/:id/role", async (req, res) => {
    const staffId = requireUser(req);
    const role = clean(req.body?.role);
    const out = await moderation.setStaffRole(staffId, id(req), role);
    res.json(out);
  });

  router.get("/staff/trust", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const staffId = await requireTrustAccess(req);
    const [proofs, alerts, commentReports, userReports, reviewReports] = await Promise.all([trust.proofQueue(staffId), trust.alertsOpen(staffId), trust.commentReportsOpen(staffId), engagement.userReportsOpen(staffId), reviews.reportsOpen(staffId)]);
    res.json({ proofs, alerts, commentReports, userReports, reviewReports });
  });
  router.get("/staff/proofs/history", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await trust.proofHistory(await requireTrustAccess(req), { status: clean(req.query.status, 10) })); });
  router.get("/staff/proofs/:id/file", async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await trust.viewProof(await requireTrustAccess(req), id(req))); });
  router.post("/staff/proofs/:id/decision", async (req, res) => {
    const staffId = await requireTrustAccess(req);
    const action = clean(req.body?.action);
    const note = clean(req.body?.note, 500);
    const out = await trust.decideProof(staffId, id(req), { action, note, agencyName: clean(req.body?.agencyName, 120) });
    if (action === "ACCEPT") track(req, "verification_completed", { userId: out.ownerId, listingId: out.listingId });
    res.json({ ok: true });
  });
  router.post("/staff/badges/revoke", async (req, res) => {
    const staffId = await requireOwnerModule(req, "trust");
    const listingId = clean(req.body?.listingId, 80);
    const userId = clean(req.body?.userId, 80);
    const reason = clean(req.body?.reason, 500);
    const out = await trust.revokeBadge(staffId, { listingId, userId, reason });
    res.json(out);
  });
  router.post("/staff/alerts/:id/close", async (req, res) => res.json(await trust.closeAlert(await requireOwnerGate(req, "moderation"), id(req))));
  router.post("/staff/profiles/:id/images", async (req, res) => res.json(await advertiserProfiles.setImagesHidden(await requireOwnerGate(req, "moderation"), id(req), req.body?.hidden !== false, clean(req.body?.reason, 300))));
  router.post("/staff/user-reports/:id/dismiss", async (req, res) => res.json(await engagement.dismissUserReports(await requireOwnerGate(req, "moderation"), id(req))));
  router.post("/staff/comments/:id/dismiss-reports", async (req, res) => res.json(await trust.dismissCommentReports(await requireOwnerGate(req, "moderation"), id(req))));
  router.get("/staff/blacklist", async (req, res) => res.json(await trust.blacklistList(await requireOwnerModule(req, "trust"))));
  router.post("/staff/blacklist", async (req, res) =>
    res.status(201).json(await trust.blacklistAdd(await requireOwnerModule(req, "trust"), { kind: clean(req.body?.kind), value: clean(req.body?.value, 254), reason: clean(req.body?.reason, 300) })));
  router.post("/staff/blacklist/:id/remove", async (req, res) => res.json(await trust.blacklistRemove(await requireOwnerModule(req, "trust"), id(req))));

  return router;
}
