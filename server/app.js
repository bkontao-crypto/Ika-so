import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { AppError, badRequest, unauthorized } from "./lib/errors.js";
import { createRateLimiter, parseCookies } from "./lib/security.js";
import { consentCspHosts } from "./lib/consent-services.js";
import { SESSION_COOKIE, clearedSessionCookie, securityHeaders, sameOriginOnly, sessionCookie } from "./lib/web.js";
import { createCounters, createLogger, requestLogger } from "./lib/logger.js";
import { buildRoutes } from "./routes/index.js";
import { buildMfaRoutes } from "./routes/mfa.js";
import { buildSeoRoutes } from "./routes/seo.js";
import { buildWhatsAppInboxRoutes } from "./routes/whatsapp-inbox.js";
import { buildContactCentralRoutes } from "./routes/contact-central.js";
import { buildExpirationRoutes } from "./routes/expirations.js";
import { buildJournalRoutes } from "./routes/economy-journal.js";
import { buildSplitRoutes } from "./routes/economy-split.js";
import { buildWalletRoutes, buildStaffWalletRoutes } from "./routes/economy-wallets.js";
import { buildPayoutRoutes, buildStaffPayoutRoutes } from "./routes/economy-payouts.js";
import { buildContactRoutes } from "./routes/contact.js";
import { buildVisitRoutes } from "./routes/visits.js";
import { buildInspectionRoutes } from "./routes/inspections.js";
import { createInspections } from "./services/inspections.js";
import { buildTransactionRoutes, buildStaffTransactionRoutes } from "./routes/transactions.js";
import { createContactMessages } from "./services/contact-messages.js";
import { createFinancialJournal } from "./services/financial-journal.js";
import { createWallets } from "./services/wallets.js";
import { createPayouts } from "./services/payouts.js";
import { createPayDunyaPayoutProvider } from "./lib/paydunya-payouts.js";
import { createVisitPlanning } from "./services/visit-planning.js";
import { createEmailSender } from "./lib/email.js";
import { readFile } from "node:fs/promises";
import { brand, brandLogoHtml, brandUpper } from "./lib/brand.js";
import { emailConfigured, smsConfigured, whatsappConfigured } from "./config.js";
import { describePaymentProviders } from "./payments/providers.js";

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public");

/**
 * État des canaux sortants, pour la supervision. Ne contient AUCUNE valeur de clé :
 * seulement « configuré ou non » et, le cas échéant, le nom des variables manquantes.
 */
function providerStatus(config) {
  const payments = describePaymentProviders(config);
  return {
    sms: { provider: config.sms?.provider || null, configured: smsConfigured(config) },
    whatsapp: { configured: whatsappConfigured(config), template: Boolean(config.whatsapp?.templatePremium) },
    email: { provider: config.email?.provider || null, configured: emailConfigured(config) },
    payments: {
      provider: config.payments?.provider || null,
      active: payments.some((p) => p.provider === config.payments?.provider && p.configured),
      providers: payments,
    },
  };
}

// `mfa` : { service, sessions } (voir server/index.js). Absent = aucune MFA (comportement d'avant, inchangé).
// `whatsappInbox` : historique WhatsApp (server/services/whatsapp-inbox.js). Absent = aucune boîte WhatsApp (comportement d'avant, inchangé).
function databaseRefusal(error) {
  switch (error?.code) {
    case "23503": return /update or delete/.test(error.message) ? [409, "Cet élément est encore utilisé ailleurs."] : [404, "Élément lié introuvable."];
    case "23505": return [409, "Cet élément existe déjà."];
    case "22P02": case "22003": case "22001": case "22007": case "22008": case "23502": case "23514": return [400, "Une valeur saisie n'est pas valide."];
    default: return null;
  }
}

export function createApp({ services, config, logger = createLogger({ level: "error" }), health = async () => undefined, mfa = null, whatsappInbox = null }) {
  const app = express();
  const counters = createCounters();
  app.disable("x-powered-by");
  // Nombre de sauts de proxys de confiance (1 sur Render) ; false = lire l'adresse de la connexion elle-même.
  if (config.trustProxy) app.set("trust proxy", config.trustProxy);
  const limiter = createRateLimiter();
  // Une seule fois au démarrage : nombre de relais devant l'application (aucune adresse notée), pour vérifier TRUST_PROXY.
  if (config.production) {
    let noted = false;
    app.use("/api", (req, res, next) => {
      const chain = req.headers["x-forwarded-for"];
      if (!noted && chain) { noted = true; logger.info("proxy_relais", { adresses: String(chain).split(",").length, reglage: config.trustProxy }); }
      next();
    });
  }

  app.use("/api", requestLogger(logger, counters));
  app.use(securityHeaders(config, services.consentServices ? async () => consentCspHosts(await services.consentServices.get()) : null));
  // Les agrégateurs de paiement (CinetPay, PayDunya) notifient en formulaire (application/x-www-form-urlencoded) : on garde le texte exact
  // de CETTE seule route, petit et borné. Le contenu n'est jamais cru tel quel : le fournisseur est ensuite interrogé pour confirmation.
  app.use("/api/payments/webhook", (req, res, next) => {
    if (req.method !== "POST" || !/application\/x-www-form-urlencoded/i.test(String(req.headers["content-type"] ?? ""))) return next();
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 32_768) { req.removeAllListeners("data"); req.resume(); return next(badRequest("Notification trop volumineuse.")); } chunks.push(c); });
    req.on("end", () => { if (size <= 32_768) { req.rawBody = Buffer.concat(chunks).toString("utf8"); req.body = {}; next(); } });
    req.on("error", () => next(badRequest("Notification illisible.")));
  });
  // Le texte exact reçu est gardé (req.rawBody) : la signature des paiements se calcule dessus.
  app.use(express.json({ limit: "3mb", verify: (req, res, buf) => { req.rawBody = buf.toString("utf8"); } }));
  app.use(sameOriginOnly);

  // Un caractère nul (%00) n'a aucune raison d'exister dans une requête, et PostgreSQL le refuse : réponse nette 400, pas une erreur serveur.
  app.use("/api", (req, res, next) => {
    let raw = "";
    try { raw = decodeURIComponent(req.originalUrl); } catch { /* adresse mal encodée : traitée plus loin */ }
    if (raw.includes("\u0000") || (req.rawBody ?? "").includes("\\u0000")) return next(badRequest("Caractère interdit dans la demande."));
    next();
  });

  // Limite générale par adresse, gardée en mémoire seulement (jamais stockée ni journalisée).
  // Les images ont leur propre compteur, plus large : une page d'annonces en charge une dizaine à la fois,
  // elles ne doivent pas épuiser le quota des vraies actions (connexion, publication, messages).
  app.use("/api", (req, res, next) => {
    try {
      if (String(req.originalUrl ?? req.url).split("?")[0].startsWith("/api/media/")) limiter.hit(`media:${req.ip}`, 1200, 60_000);
      // Les lectures ont une marge plus large : derrière un même opérateur mobile, beaucoup de visiteurs partagent une adresse.
      else if (req.method === "GET" || req.method === "HEAD") limiter.hit(`read:${req.ip}`, 900, 60_000);
      else limiter.hit(`ip:${req.ip}`, 240, 60_000);
      next();
    } catch (error) {
      next(error);
    }
  });

  // Session : cookie opaque, seul son hachage est en base. Un compte bloqué n'a plus de session.
  // MFA : pour un compte qui l'a activée, une session non vérifiée n'est PAS connectée (req.user = null) ; seules les routes /api/mfa/pending|login|cancel la voient.
  app.use("/api", async (req, res, next) => {
    try {
      const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
      req.sessionToken = token;
      req.user = token ? await services.accounts.sessionUser(token) : null;
      req.mfaPendingUserId = null;
      if (req.user && mfa) {
        const state = await mfa.sessions.state(token);
        if (state.enabled && !state.verified) {
          req.mfaPendingUserId = req.user.id;
          req.user = null;
        }
      }
      next();
    } catch (error) {
      next(error);
    }
  });

  // Santé : pour l'hébergeur et la supervision. Aucune donnée personnelle.
  app.get("/api/health", async (req, res) => {
    try {
      await health();
      // Public : seulement l'état. Compteurs et fournisseurs configurés sont réservés à l'équipe habilitée.
      let detail = false;
      if (req.user) detail = await services.accounts.requirePermission(req.user.id, "owner.stats").then(() => true, () => false);
      res.json(detail ? { ok: true, ...counters, providers: providerStatus(config) } : { ok: true });
    } catch (error) {
      logger.error("sante_base_indisponible", { id: req.id, error: String(error?.message ?? error) });
      res.status(503).json({ ok: false });
    }
  });

  if (mfa) services.accounts.setStaffGate?.((profile) => mfa.service.staffGate(profile)); // MFA obligatoire pour le personnel
  if (mfa) app.use("/api/mfa", buildMfaRoutes({ mfa, accounts: services.accounts, requireUser, limiter, clearSession }));
  if (whatsappInbox) {
    // Le webhook Meta existant (routes/index.js) reste l'unique point d'entrée : on y enregistre d'abord les messages (signature vérifiée), puis il continue comme avant.
    app.post("/api/webhooks/whatsapp", async (req, res, next) => {
      try {
        await whatsappInbox.captureWebhook({ rawBody: req.rawBody, signature: req.headers["x-hub-signature-256"], body: req.body });
      } catch (error) {
        // Ne pas acquitter Meta si l'historique n'a pas été enregistré : le fournisseur doit pouvoir relivrer.
        logger.error("whatsapp_enregistrement_echec", { error_code: error?.code ?? "DATABASE_ERROR" });
        return res.status(503).json({ error: "Enregistrement temporairement indisponible. Réessayez." });
      }
      next();
    });
    app.use("/api/whatsapp", buildWhatsAppInboxRoutes({ inbox: whatsappInbox, accounts: services.accounts, ownerDelegations: services.ownerDelegations, requireUser, limiter }));
  }
  // Gestion centralisée des contacts : réglages réservés au Superadmin, boîte commune réservée aux comptes désignés (contrôles faits par les services, côté serveur).
  if (services.contactCentral) app.use("/api/contact-central", buildContactCentralRoutes({ contactCentral: services.contactCentral, desk: services.centralDesk ?? null, modules: services.modules ?? null, requireUser, limiter }));
  // Durée de publication : montées avant les routes générales (traitent Vendu / Louée / Archiver / Prolonger côté serveur, laissent le reste passer).
  if (services.listingExpiry) app.use("/api", buildExpirationRoutes({ expiry: services.listingExpiry, accounts: services.accounts, analytics: services.analytics, requireUser, limiter }));
  // Journal financier (Phase 5, lot 2) : lecture seule, aucune route d'écriture. La permission « economie.revenus » est revérifiée par le service à chaque appel.
  if (services.db && services.accounts) app.use("/api/staff/economy/journal", buildJournalRoutes({ journal: createFinancialJournal({ db: services.db, accounts: services.accounts }), requireUser, limiter }));
  // Moteur de répartition (TASK-011 étape 4) : règles versionnées, simulation, interrupteur ; permission « economie.commissions » revérifiée par le service.
  if (services.revenueSplit) app.use("/api/staff/economy/split", buildSplitRoutes({ split: services.revenueSplit, requireUser, limiter }));
  // Portefeuilles de suivi (TASK-012 étape 1) : LECTURE SEULE, soldes issus du journal et des commissions d'apporteurs ; aucune route d'écriture ni de retrait.
  // L'apporteur ne voit que le sien ; l'équipe voit tous les portefeuilles (permission « economie.commissions » revérifiée par le service).
  if (services.db && services.accounts) {
    const wallets = createWallets({ db: services.db, accounts: services.accounts });
    app.use("/api/me/wallet", buildWalletRoutes({ wallets, requireUser, limiter }));
    app.use("/api/staff/economy/wallets", buildStaffWalletRoutes({ wallets, requireUser, limiter }));
    // Retraits (TASK-014 étape 1) : demandes et contrôle du solde, coupés par défaut (réglage « payouts ») ; aucun versement, aucune écriture au journal.
    const payoutProvider = createPayDunyaPayoutProvider(config.payments?.paydunyaPayout ?? {});
    const payouts = createPayouts({ db: services.db, accounts: services.accounts, provider: payoutProvider });
    app.use("/api/me/payouts", buildPayoutRoutes({ payouts, requireUser, limiter }));
    app.use("/api/staff/economy/payouts", buildStaffPayoutRoutes({ payouts, requireUser, limiter }));
    // Callback PayDunya : authentifier le hash puis interroger l'API de statut. Le callback seul ne déclenche jamais d'écriture financière.
    app.post("/api/webhooks/paydunya/payouts", express.urlencoded({ extended: false }), async (req, res, next) => {
      try {
        if (!payoutProvider.configured || !payoutProvider.verifyCallbackHash(req.body?.hash)) return res.status(401).json({ error: "Notification PayDunya non authentifiée." });
        limiter.hit("paydunya-payout-callback", 60, 60_000);
        await payouts.providerCallback(req.body ?? {});
        res.status(200).json({ ok: true });
      } catch (error) { next(error); }
    });
  }
  // Formulaire de contact du bas de page : enregistré pour le personnel (même boîte que les formulaires de l'accueil),
  // avec un e-mail d'alerte en plus quand le fournisseur d'e-mail et CONTACT_EMAIL_TO sont configurés.
  if (services.db) {
    const contactTo = String(config.contactEmailTo ?? process.env.CONTACT_EMAIL_TO ?? "").trim();
    app.use("/api/contact", buildContactRoutes({ contact: createContactMessages({ db: services.db, sendEmail: createEmailSender(config), to: contactTo, logger }), limiter }));
  }
  // TASK-015 : dossiers LOCATION / VENTE et justificatifs privés ; aucune commission ni écriture financière.
  if (services.transactions) {
    app.use("/api/me/transactions", buildTransactionRoutes({ transactions: services.transactions, requireUser, limiter }));
    app.use("/api/staff/transactions", buildStaffTransactionRoutes({ transactions: services.transactions, requireUser, limiter, ownerDelegations: services.ownerDelegations }));
  }
  // Planning des visites (Boîte > Visites) : liste complète + reporter, répondre au report, archiver. Les autres routes de visite restent celles de routes/index.js.
  if (services.db && services.accounts && services.engagement?.notify) {
    app.use("/api/me/visits", buildVisitRoutes({ planning: createVisitPlanning({ db: services.db, accounts: services.accounts, notify: services.engagement.notify }), requireUser, limiter }));
  }
  // Visites de vérification sur place (badge « Visité sur place ») : routes à part, avant le routeur général.
  if (services.db && services.accounts && services.engagement?.notify) {
    app.use("/api", buildInspectionRoutes({ inspections: createInspections({ db: services.db, accounts: services.accounts, notify: services.engagement.notify, modules: services.modules, fileStorage: services.fileStorage }), requireUser, limiter }));
  }
  app.use("/api", buildRoutes({ services, config, limiter, logger, counters, requireUser, setSession, clearSession }));

  app.use("/api", (req, res) => res.status(404).json({ error: "Introuvable." }));
  if (services.seo) app.use(buildSeoRoutes({ seo: services.seo, config }));
  app.get(["/whatsapp", "/whatsapp.html"], (req, res) => res.redirect(302, "/#/whatsapp")); // l'ancienne page autonome est intégrée au site
  app.get(["/admin", "/admin.html"], (req, res) => res.redirect(301, "/owner"));
  app.get(["/admin-settings", "/admin-settings.html"], (req, res) => res.redirect(301, "/owner#/customize"));
  // Pages et fichiers qui portent le nom du site : le nom choisi par le Superadmin est écrit à la volée ({{SITE_NAME}}).
  const TEMPLATES = { "/": ["index.html", "text/html"], "/index.html": ["index.html", "text/html"], "/owner": ["owner.html", "text/html"], "/owner.html": ["owner.html", "text/html"],
    "/crm-leads": ["crm-leads.html", "text/html"], "/crm-leads.html": ["crm-leads.html", "text/html"], "/admin-audit": ["admin-audit.html", "text/html"], "/admin-audit.html": ["admin-audit.html", "text/html"],
    "/manifest.webmanifest": ["manifest.webmanifest", "application/manifest+json"], "/favicon.svg": ["favicon.svg", "image/svg+xml"] };
  const escHtml = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const escJson = (v) => JSON.stringify(String(v)).slice(1, -1);
  app.get(Object.keys(TEMPLATES), async (req, res, next) => {
    const [file, type] = TEMPLATES[req.path];
    try {
      const esc = type === "application/manifest+json" ? escJson : escHtml;
      const body = (await readFile(join(PUBLIC_DIR, file), "utf8")).replaceAll("{{SITE_NAME_LOGO}}", brandLogoHtml(esc)).replaceAll("{{SITE_NAME_UPPER}}", esc(brandUpper())).replaceAll("{{SITE_NAME}}", esc(brand()));
      res.set("Content-Type", `${type}; charset=utf-8`).set("Cache-Control", config.production ? "no-cache" : "no-store").send(body);
    } catch (e) { next(e); }
  });
  app.use(express.static(PUBLIC_DIR, { extensions: ["html"], maxAge: config.production ? "1h" : 0 }));

  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error instanceof AppError) return res.status(error.status).json(error.code ? { error: error.message, code: error.code } : { error: error.message });
    if (error?.type === "entity.too.large") return res.status(413).json({ error: "Envoi trop volumineux." });
    if (error?.type === "entity.parse.failed") return res.status(400).json({ error: "Requête illisible." });
    // Saisie refusée par PostgreSQL (référence inconnue, nombre illisible, valeur hors limites) : réponse 4xx, pas « erreur serveur ».
    // Journalisée en avertissement pour qu'un défaut du serveur reste visible.
    const refused = databaseRefusal(error);
    if (refused) {
      logger.warn("saisie_refusee_base", { id: req.id, method: req.method, path: req.originalUrl.split("?")[0], code: error.code, constraint: error.constraint });
      return res.status(refused[0]).json({ error: refused[1] });
    }
    logger.error("erreur_serveur", { id: req.id, method: req.method, path: req.originalUrl.split("?")[0], error: String(error?.message ?? error), stack: String(error?.stack ?? "").split("\n").slice(0, 6).join(" | ") });
    res.status(500).json({ error: "Une erreur est survenue. Réessayez dans un instant.", requestId: req.id });
  });

  function requireUser(req) {
    if (!req.user) throw unauthorized();
    return req.user.id;
  }

  function setSession(res, token) {
    res.setHeader("Set-Cookie", sessionCookie(token, config));
  }

  function clearSession(res) {
    res.setHeader("Set-Cookie", clearedSessionCookie());
  }

  return app;
}
