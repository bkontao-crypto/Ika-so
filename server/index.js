// Point d'entrée : npm start
import { createApp } from "./app.js";
import { startScheduledRetention } from "./lib/retention.js";
import { startScheduledStoragePurge } from "./lib/storage-purge.js";
import { campaignMediaFromEnv, withCampaignMedia } from "./lib/storage-all.js";
import { createWebhookSink } from "./lib/error-sink.js";
import { createLogger } from "./lib/logger.js";
import { getConfig, smsConfigured, whatsappConfigured } from "./config.js";
import { createDb } from "./db.js";
import { migrate } from "./migrate.js";
import { createServices } from "./services/index.js";
import { loadBrand } from "./lib/brand.js";
import { createSmsSender } from "./lib/sms.js";
import { createEmailSender } from "./lib/email.js";
import { createNotifier } from "./lib/notifier.js";
import { createNotificationBilling } from "./services/notification-billing.js";
import { createNotificationQuota } from "./services/notification-quota.js";
import { createNotificationOutbox } from "./services/notification-outbox.js";
import { parseKey } from "./lib/totp.js";
import { createMfa } from "./services/mfa.js";
import { createMfaSessions } from "./services/mfa-session.js";
import { createWhatsAppInbox } from "./services/whatsapp-inbox.js";
import { loadRolePermissions, startRolePermissionsLoader } from "./services/permission-matrix.js";

const config = getConfig();
if (!config.databaseUrl) {
  console.error("DATABASE_URL est obligatoire (voir .env.example).");
  process.exit(1);
}
if (config.production && config.bootstrapAdmin && !config.bootstrapAdminEmail) {
  console.error("En production, BOOTSTRAP_ADMIN=true exige BOOTSTRAP_ADMIN_EMAIL (sinon n'importe qui peut devenir administrateur).");
  process.exit(1);
}

// Mode ambigu : sans NODE_ENV, config.production vaut false et le premier inscrit deviendrait SUPERADMIN.
if (!config.production && !["development", "test"].includes(config.nodeEnv)) {
  console.error("NODE_ENV doit valoir « production » (hébergement) ou « development » (poste local). Sans lui, le premier inscrit deviendrait administrateur.");
  process.exit(1);
}

// Double authentification : la clé qui chiffre les secrets vient de l'environnement (MFA_ENCRYPTION_KEY : 32 octets, 64 caractères hexadécimaux ou base64).
// Absente, la MFA ne peut pas être activée (refus 503) ; présente mais invalide, le démarrage est refusé pour ne jamais stocker un secret avec une mauvaise clé.
let mfaKey = null;
if (process.env.MFA_ENCRYPTION_KEY && process.env.MFA_ENCRYPTION_KEY.trim()) {
  try {
    mfaKey = parseKey(process.env.MFA_ENCRYPTION_KEY);
  } catch (error) {
    console.error(String(error?.message ?? error));
    process.exit(1);
  }
}

const db = createDb(config.databaseUrl);
await migrate(db); // idempotent ; sous verrou si plusieurs instances démarrent ensemble
// M-1 : la matrice rôle → permissions est lue depuis ika_role_permissions (repli sur le code si illisible).
await loadRolePermissions(db);

const logger = createLogger({ level: process.env.LOG_LEVEL ?? "info", sinks: [createWebhookSink(process.env.ERROR_WEBHOOK_URL)].filter(Boolean) });
// M-1 : relecture périodique de la matrice (un changement en base s'applique sans redéploiement).
startRolePermissionsLoader(db, { logger });
const sendSms = createSmsSender(config);
const sendEmail = createEmailSender(config);
const notificationBilling = createNotificationBilling({ db });
const notificationQuota = createNotificationQuota({ db });
// Alertes hors du site : seulement si un canal est configuré ET si la personne les a activées (désactivées par défaut).
// WhatsApp exige en plus un modèle approuvé : sans lui, l'envoi est refusé proprement (jamais une erreur brute).
const waReady = whatsappConfigured(config) && Boolean(config.whatsapp?.templatePremium);
const notifier = createNotifier({ db, config, billing: notificationBilling, quota: notificationQuota, sendEmail, sendSms: smsConfigured(config) ? sendSms : null, logger,
  sendWhatsapp: waReady ? async (to, kind) => {
    // La décision métier du propriétaire limite WhatsApp aux décisions finales Premium.
    const template = config.whatsapp.templatePremium;
    if (!template) return { skipped: "modèle WhatsApp non configuré pour ce type d'alerte" };
    try {
      return await services.whatsapp.sendTemplate(to, template, config.whatsapp.templateLanguage);
    } catch (error) {
      // Un échec WhatsApp ne doit jamais empêcher la notification dans l'application.
      logger.warn("alerte_whatsapp_echec", { code: error?.code ?? "UNKNOWN" });
      return { skipped: "whatsapp indisponible" };
    }
  } : null,
  whatsappOn: async () => (await services?.ruleExceptions.official().catch(() => null))?.whatsappDecisionEnabled === true });
const notificationOutbox = createNotificationOutbox({ db, deliver: notifier.deliver, logger });
const services = createServices({ db, config, sendSms, notificationOutbox, notifier, notificationBilling, logger, sendEmail });
await loadBrand(db); setInterval(() => { loadBrand(db).catch(() => undefined); }, 60_000).unref(); // nom du site (Superadmin), relu chaque minute
// Quartiers et pays : lus en base au démarrage, puis relus chaque minute (plusieurs instances voient ainsi les changements du Superadmin).
if (!(await services.places.reload())) logger.warn("quartiers_pays_non_lus", { effet: "les 10 quartiers d'origine servent ; lancez « npm run migrate » (migration 058)" });
setInterval(() => { services.places.reload().catch(() => undefined); }, 60_000).unref();
if (config.production && !config.trustProxyConfigured) {
  logger.warn("trust_proxy_absent", { effet: "tous les visiteurs partagent les mêmes compteurs anti-abus ; posez TRUST_PROXY=1 derrière Render" });
}
if (config.trustProxy === true) {
  logger.warn("trust_proxy_total", { effet: "un visiteur peut forger son adresse ; préférez un nombre de sauts (TRUST_PROXY=1)" });
}
if (config.bootstrapAdmin) {
  const claimed = await db.query("select 1 from ika_bootstrap where id = 1");
  if (!claimed.length) logger.warn("bootstrap_admin_ouvert", { effet: "le premier compte créé avec l'adresse prévue devient SUPERADMIN : créez-le maintenant, puis retirez BOOTSTRAP_ADMIN" });
}
if (config.production && !config.backup.dirConfigured) {
  logger.warn("backup_dir_absent", { effet: "les sauvegardes vont dans ./backups : sur un disque éphémère elles disparaissent au redéploiement ; posez BACKUP_DIR sur un disque persistant et copiez-les hors du serveur (scripts/backup.sh)" });
}
if (!mfaKey) logger.warn("mfa_non_configuree", { effet: "la double authentification ne peut pas être activée ; si mfa_required=true et que le délai de grâce est écoulé, les accès du personnel sont refusés jusqu'à restauration de MFA_ENCRYPTION_KEY" });
const mfa = { service: createMfa({ db, key: mfaKey, sendEmail, sendSms: smsConfigured(config) ? sendSms : null }), sessions: createMfaSessions({ db }) };
const whatsappInbox = createWhatsAppInbox({ db, whatsapp: services.whatsapp, logger });
const app = createApp({ services, config, logger, health: () => db.query("select 1"), mfa, whatsappInbox });
// Sauvegardes automatiques et alertes : démarrées ici (processus serveur), pas dans createApp, pour ne pas lancer de minuteries dans les tests.
services.stats.startScheduler();

const server = app.listen(config.port, "0.0.0.0", () => {
  logger.info("demarrage", { port: config.port, production: config.production, sms: Boolean(config.sms.provider) });
  if (!config.sms.provider) logger.warn("sms_non_configure", { effet: "aucun numéro ne sera vérifié par SMS" });
});

// Outbox externe : reprise durable après redémarrage, un canal par tâche et verrou PostgreSQL multi-instance.
let notificationOutboxRunning = false;
const runNotificationOutbox = () => {
  if (notificationOutboxRunning) return;
  notificationOutboxRunning = true;
  notificationOutbox.flush()
    .then((r) => { if (r.claimed) logger.info("notification_outbox_traitee", r); })
    .catch((error) => logger.error("notification_outbox_echec", { error: String(error?.message ?? error) }))
    .finally(() => { notificationOutboxRunning = false; });
};
runNotificationOutbox();
const notificationOutboxTimer = setInterval(runNotificationOutbox, 10_000);
notificationOutboxTimer.unref();

// Résumés quotidiens des alertes : toutes les 15 minutes, on envoie ceux qui sont dus (au plus un par compte et par jour).
// Un verrou en base évite l'envoi en double si plusieurs instances tournent ; en cas d'échec, la file reste intacte.
const digestTimer = setInterval(() => {
  services.engagement.flushDigests().then((r) => { if (r.sent) logger.info("resumes_envoyes", { nombre: r.sent }); })
    .catch((error) => logger.error("resumes_echec", { error: String(error?.message ?? error) }));
}, 15 * 60_000);
digestTimer.unref();

// Résumé hebdomadaire du Super Administrateur (désactivé par défaut) : vérifié toutes les heures, envoyé au plus une fois par semaine.
const weeklyDigestTimer = setInterval(() => {
  services.ownerActions.runWeeklyDigest().then((r) => { if (r.sent) logger.info("resume_hebdo_envoye", { nombre: r.sent }); })
    .catch((error) => logger.error("resume_hebdo_echec", { error: String(error?.message ?? error) }));
}, 60 * 60_000);
weeklyDigestTimer.unref();

// Durée de publication : chaque minute (et dès le démarrage, pour rattraper une période d'arrêt), on démarre les annonces programmées,
// on expire les annonces échues, on envoie les avertissements dus et on archive celles non traitées après le délai réglé par le Superadmin.
// Aucun état en mémoire : tout se déduit des dates en base, donc un redémarrage ne perd rien. Verrou en base contre les lancements simultanés.
let expiryRunning = false;
const runListingExpiry = () => {
  if (expiryRunning) return;
  expiryRunning = true;
  services.listingExpiry.runDue()
    .then((r) => { if (r.started || r.expired || r.archived || r.warned || r.sponsoring?.paused || r.sponsoring?.resumed) logger.info("expirations_traitees", r); })
    .catch((error) => logger.error("expirations_echec", { error: String(error?.message ?? error) }))
    .finally(() => { expiryRunning = false; });
};
runListingExpiry();
const expiryTimer = setInterval(runListingExpiry, 60_000);
expiryTimer.unref();

// Abonnements agences : transitions J-7, début de grâce et suspension après trois jours.
// Le traitement est rejouable ; les événements sont écrits en base et les notifications sont dédupliquées par transition.
let agencySubscriptionRunning = false;
const runAgencySubscriptions = () => {
  if (agencySubscriptionRunning) return;
  agencySubscriptionRunning = true;
  services.agencySubscriptions.runDue()
    .then((r) => { if (r.changed) logger.info("abonnements_agences_actualises", r); })
    .catch((error) => logger.error("abonnements_agences_echec", { error: String(error?.message ?? error) }))
    .finally(() => { agencySubscriptionRunning = false; });
};
runAgencySubscriptions();
const agencySubscriptionTimer = setInterval(runAgencySubscriptions, 15 * 60_000);
agencySubscriptionTimer.unref();

// Rappel avant la suppression des pièces des demandes annonceur (30 jours avant l'échéance, un seul rappel par échéance).
// Notification seulement : la suppression des pièces reste la commande manuelle `node scripts/retention.mjs`.
const docsReminderTimer = setInterval(() => {
  services.advertiserApplications.notifyExpiringDocuments().then((n) => { if (n) logger.info("rappels_pieces_envoyes", { nombre: n }); })
    .catch((error) => logger.error("rappels_pieces_echec", { error: String(error?.message ?? error) }));
}, 6 * 60 * 60_000);
docsReminderTimer.unref();

// Purge de conservation : coupée par défaut (RETENTION_AUTO=PURGER pour l'activer, après validation des durées et sauvegarde).
if (startScheduledStoragePurge(db, { logger, fileStorage: services.fileStorage && withCampaignMedia(services.fileStorage, campaignMediaFromEnv()) })) logger.info("purge_storage_automatique_active", {});
if (startScheduledRetention(db, { logger, fileStorage: services.fileStorage })) logger.info("conservation_automatique_active", {});

// Paiements restés en attente : marqués « expirés » après 24 h (une confirmation tardive du fournisseur reste honorée).
if (services.payments.enabled()) {
  const paymentExpiryTimer = setInterval(() => {
    services.payments.expirePending().then((n) => { if (n) logger.info("paiements_expires", { nombre: n }); })
      .catch((error) => logger.error("paiements_expiration_echec", { error: String(error?.message ?? error) }));
  }, 60 * 60_000);
  paymentExpiryTimer.unref();
}

// Commandes du catalogue : « Service activé » → « Service expiré » à l'échéance (l'effet lui-même s'arrête à sa date).
const orderExpiryTimer = setInterval(() => {
  services.orders.expireDue().then((n) => { if (n) logger.info("commandes_expirees", { nombre: n }); })
    .catch((error) => logger.error("commandes_expiration_echec", { error: String(error?.message ?? error) }));
}, 5 * 60_000);
orderExpiryTimer.unref();

// Recours publicitaires : escalade des dossiers dont le délai cible de 48 h est dépassé.
// Le verrou de ligne SKIP LOCKED évite les doubles traitements entre plusieurs instances.
let campaignAppealEscalationRunning = false;
const runCampaignAppealEscalation = () => {
  if (campaignAppealEscalationRunning) return;
  campaignAppealEscalationRunning = true;
  services.campaignModeration.escalateOverdueAppeals()
    .then((n) => { if (n) logger.warn("recours_publicitaires_escalades", { nombre: n }); })
    .catch((error) => logger.error("recours_publicitaires_escalade_echec", { error: String(error?.message ?? error) }))
    .finally(() => { campaignAppealEscalationRunning = false; });
};
runCampaignAppealEscalation();
const campaignAppealEscalationTimer = setInterval(runCampaignAppealEscalation, 60_000);
campaignAppealEscalationTimer.unref();

// Une erreur non prévue est journalisée avant l'arrêt ; l'hébergeur relance le processus.
process.on("unhandledRejection", (reason) => logger.error("rejet_non_gere", { error: String(reason?.message ?? reason) }));
process.on("uncaughtException", (error) => {
  logger.error("exception_non_geree", { error: String(error?.message ?? error), stack: String(error?.stack ?? "").split("\n").slice(0, 6).join(" | ") });
  process.exit(1);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  });
}
