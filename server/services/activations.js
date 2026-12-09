// Centre des activations (Super Administrateur) : une seule page pour les interrupteurs EXISTANTS.
// Aucune règle nouvelle : chaque bascule passe par l'écriture du service concerné. La lecture n'écrit rien.
//
// Apports de la feuille de route « Centralisation et activation intelligente des modules » :
//  - registre canonique des capacités (server/lib/capabilities.js) : une commande officielle par fonction,
//    dépendances obligatoires / options facultatives / protections distinguées ;
//  - moteur de dépendances appliqué CÔTÉ SERVEUR : une activation est refusée si une dépendance
//    obligatoire est fermée, même si l'interface l'autorisait ;
//  - états honnêtes et vérifiables : « Prêt » exige des contrôles réellement exécutés et réussis ;
//  - assistant guidé : étapes réellement manquantes, activation contrôlée, trace des vérifications ;
//  - protection contre les mises à jour concurrentes (état attendu).
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { POLICY_KEY, normalizePolicy } from "../lib/payment-policy.js";
import { CONSENT_SERVICES_KEY, normalizeConsentServices } from "../lib/consent-services.js";
import { emailConfigured, smsConfigured } from "../config.js";
import {
  CAPABILITIES, FAMILIES, REGISTRY_VERSION, REQUIREMENT_KIND, capability as registryCapability,
  dependencyClosure, validateRegistry,
} from "../lib/capabilities.js";
import { createHealthChecks } from "../lib/activation-checks.js";

const ACTION = "ACTIVATION_CHANGE";
const VERIFY_ACTION = "ACTIVATION_VERIFY";
const VERIFICATION_KEY = "activations_verification";
const APPEARANCE = "#/customize?tab=appearance";
const SECURITY = "#/customize?tab=security";
const SERVICES = "#/customize?tab=services";
const RULES = "#/rules";
const CUSTOMIZE = "#/customize";
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);

/**
 * Éléments recensés sans interrupteur. La feuille de route (§7) demande de ne PAS en faire
 * automatiquement des commandes : chacun est classé et la décision est écrite ici.
 */
export const WITHOUT_SWITCH = Object.freeze([
  { label: "Inscription (et sa fenêtre d’acceptation globale)", decision: "workflow", why: "Parcours d’entrée obligatoire : le couper fermerait le site. Aucune commande prévue." },
  { label: "Publication d’annonces", decision: "workflow", why: "Cœur du service ; les limites et permissions existantes suffisent. Une coupure globale serait une nouvelle règle métier." },
  { label: "Favoris", decision: "workflow", why: "Fonction de confort sans dépendance externe ; données conservées. À décider par le propriétaire avant toute commande." },
  { label: "Visites", decision: "workflow", why: "Suivi interne des visites d’annonce ; aucun service externe à activer." },
  { label: "Abonnements aux annonceurs", decision: "commercial", why: "Autorisation commerciale distincte : ne doit pas être ouverte par une activation technique." },
  { label: "Réclamations", decision: "workflow", why: "Circuit de traitement interne ; une coupure empêcherait le traitement des litiges." },
  { label: "Partenaires", decision: "commercial", why: "Catalogue commercial ; son ouverture relève d’une décision séparée." },
  { label: "Import d’annonces", decision: "workflow", why: "Outil d’administration ponctuel, sans interruption de service public à gérer." },
  { label: "Demandes de mise à la une", decision: "commercial", why: "Monétisation distincte : jamais activée par une commande technique." },
  { label: "Sauvegarde automatique et contrôle des incidents", decision: "protection", why: "Protection critique : ne doit jamais être coupée par une commande fonctionnelle." },
]);

/**
 * Réglages historiquement acceptés mais sans effet : décision explicite (feuille de route §7).
 */
export const WITHOUT_EFFECT = Object.freeze([
  {
    label: "Modules « carte » et « WhatsApp » du réglage d’apparence",
    status: "documented",
    decision: "Ne pas transformer en commande : « carte » recouvre la cartographie déjà pilotée par la présence du jeton Mapbox ; « WhatsApp » est un canal, dépendant de la configuration du fournisseur.",
    canonical: "Ces deux états sont affichés en lecture seule parmi les fournisseurs et intégrations.",
  },
  {
    label: "Langues et catégories",
    status: "documented",
    decision: "Réglage de présentation non lu par le site public : il reste dans son écran de gestion et n’est pas présenté comme une activation.",
    canonical: "#/i18n",
  },
]);

export function createActivations({ db, config, accounts, superadminSettings, ruleExceptions, ownerCenter, starBadge, analytics, consentServices, moderationAudit }) {
  const health = createHealthChecks({ db, config });
  const whatsappReady = () => { const w = config?.whatsapp ?? {}; return Boolean(w.token && w.phoneNumberId && w.templatePremium); };
  const providerSet = () => Boolean(config?.payments?.provider);

  /* ---------- Écritures : toujours par le service d'origine, en conservant les autres champs ---------- */
  const setModule = (key) => async (actorId, on) => {
    const main = (await superadminSettings.get("main")) ?? {};
    await superadminSettings.set(actorId, "main", { ...main, modules: { ...(main.modules ?? {}), [key]: on } });
  };
  const setRule = (key) => (actorId, on) => ruleExceptions.saveOfficial(actorId, { [key]: on });
  const moduleOn = (main, key) => main?.modules?.[key] !== false;

  // Chaque interrupteur : lecture (read), écriture (write), éventuel motif qui empêche d'allumer (blocked).
  const SWITCHES = [
    { key: "crm", group: "Modules", label: "CRM", scope: "server", screen: APPEARANCE, read: (s) => moduleOn(s.main, "crm"), write: setModule("crm"),
      off: "Les leads et les fonctions WhatsApp du CRM sont refusés. Les données sont conservées." },
    { key: "premium", group: "Modules", label: "Premium", scope: "server", screen: APPEARANCE, read: (s) => moduleOn(s.main, "premium"), write: setModule("premium"),
      off: "Nouvelles demandes, achats et centre de contrôle fermés. La durée des abonnements en cours continue de courir." },
    { key: "comments", group: "Communauté et annonces", label: "Commentaires", scope: "server", read: (s) => moduleOn(s.main, "comments"), write: setModule("comments"),
      off: "Aucun nouveau commentaire (annonces et publications). Les commentaires existants restent visibles ; signalement et modération restent ouverts." },
    { key: "reviews", group: "Communauté et annonces", label: "Avis sur les annonceurs", scope: "server", read: (s) => moduleOn(s.main, "reviews"), write: setModule("reviews"),
      off: "Aucun nouvel avis, modification ou réponse. Les avis existants restent visibles ; suppression, signalement et modération restent ouverts." },
    { key: "messaging", group: "Communauté et annonces", label: "Messagerie", scope: "server", read: (s) => moduleOn(s.main, "messaging"), write: setModule("messaging"),
      off: "Aucun envoi de message, y compris « Contacter » dans Découvrir. Les conversations restent lisibles ; blocage et signalement restent ouverts." },
    { key: "discover", group: "Communauté et annonces", label: "Découvrir", scope: "server", read: (s) => s.rules.discoverEnabled, write: setRule("discoverEnabled"), screen: RULES,
      off: "La liste est vide et les publications sont refusées." },
    { key: "videoLinks", group: "Communauté et annonces", label: "Liens vidéo dans Découvrir", scope: "server", read: (s) => s.rules.discoverVideoLinks, write: setRule("discoverVideoLinks"), screen: RULES,
      off: "L’ajout de nouveaux liens vidéo est refusé." },
    { key: "alerts", group: "Communauté et annonces", label: "Alertes programmées", scope: "server", read: (s) => s.rules.alertsEnabled, write: setRule("alertsEnabled"), screen: RULES,
      off: "La création d’alertes et la détection de nouvelles correspondances s’arrêtent." },
    { key: "advertiserApplication", group: "Communauté et annonces", label: "Demande « Devenir annonceur » obligatoire", scope: "server", read: (s) => s.rules.advertiserApplicationRequired, write: setRule("advertiserApplicationRequired"), screen: RULES,
      off: "Attention : c’est un contrôle. Désactivé, tout compte peut publier sans cette demande." },
    { key: "onlinePayment", group: "Paiements et badges", label: "Paiement en ligne", scope: "server", screen: "#/payment-settings", read: (s) => s.payment.onlineEnabled,
      write: async (actorId, on) => superadminSettings.set(actorId, POLICY_KEY, normalizePolicy({ ...normalizePolicy(await superadminSettings.get(POLICY_KEY)), onlineEnabled: on })),
      blocked: () => (providerSet() ? null : "Aucun fournisseur de paiement n’est configuré sur le serveur."),
      off: "Aucun paiement en ligne ne peut être démarré ; les demandes sont traitées à la main. Les paiements déjà lancés restent confirmés." },
    { key: "starBadge", group: "Paiements et badges", label: "Badge Étoile", scope: "server", screen: "#/star-settings", read: (s) => s.star.enabled,
      write: async (actorId, on) => starBadge.saveSettings(actorId, { ...(await starBadge.settings(actorId)), enabled: on }),
      off: "Les nouvelles démarches de badge sont fermées." },
    { key: "whatsappDecision", group: "Paiements et badges", label: "WhatsApp à la décision Premium", scope: "server", screen: RULES, read: (s) => s.rules.whatsappDecisionEnabled, write: setRule("whatsappDecisionEnabled"),
      blocked: () => (whatsappReady() ? null : "Jeton, numéro et modèle WhatsApp ne sont pas tous installés."),
      off: "La décision Premium n’est pas envoyée par WhatsApp." },
    { key: "analytics", group: "Mesure et sécurité", label: "Collecte d’audience", scope: "server", read: (s) => s.analytics.environment && s.analytics.setting,
      write: (actorId, on) => analytics.setSetting(on),
      blocked: (s) => (s.analytics.environment ? null : "Coupée par la variable ANALYTICS_ENABLED chez l’hébergeur."),
      off: "Plus aucun nouvel événement n’est écrit. Les événements existants restent. Avec plusieurs serveurs, compter jusqu’à une minute." },
    { key: "securityLog", group: "Mesure et sécurité", label: "Journal de connexions", scope: "server", screen: SECURITY, read: (s) => s.securityLog.enabled, write: (actorId, on) => ownerCenter.setSecurityLog(actorId, on),
      off: "Connexions et échecs de connexion ne sont plus journalisés." },
    { key: "preferences", group: "Services chez le visiteur", label: "Mémorisation « Préférences »", scope: "browser", screen: SERVICES, read: (s) => s.consent.preferences.enabled,
      write: async (actorId, on) => {
        const current = normalizeConsentServices(await superadminSettings.get(CONSENT_SERVICES_KEY));
        await superadminSettings.set(actorId, CONSENT_SERVICES_KEY, { ...current, preferences: { enabled: on } });
        consentServices?.invalidate();
      },
      off: "Le service n’est plus proposé au visiteur." },
  ];

  const switchOf = (key) => SWITCHES.find((x) => x.key === key);
  // Seules ces quatre commandes restent pilotables depuis le Centre de contrôle.
  const CENTRAL_KEYS = new Set(["comments", "reviews", "messaging", "analytics"]);

  async function snapshot(actorId) {
    const [main, rules, payment, star, analyticsState, securityLog, consent] = await Promise.all([
      superadminSettings.get("main"), ruleExceptions.official(), superadminSettings.get(POLICY_KEY), starBadge.settings(actorId), analytics.status(),
      ownerCenter.securityLogStatus(actorId), superadminSettings.get(CONSENT_SERVICES_KEY)]);
    return { main, rules, payment: normalizePolicy(payment), star, analytics: analyticsState, securityLog, consent: normalizeConsentServices(consent) };
  }

  /** État courant de chaque interrupteur (lecture seule, aucune écriture). */
  function enabledMap(s) {
    return Object.fromEntries(SWITCHES.map((sw) => [sw.key, sw.read(s) === true]));
  }

  /**
   * État affichable. Règles (feuille de route §3.3) :
   *  - désactivé : service volontairement arrêté ;
   *  - configuration requise : paramètres indispensables absents ;
   *  - bloqué par une dépendance : une capacité obligatoire est fermée ;
   *  - prêt — contrôle effectué : tous les contrôles définis ont réussi récemment ;
   *  - erreur / indisponible : un contrôle a échoué techniquement ;
   *  - non vérifié : activé, mais aucun contrôle suffisant exécuté récemment.
   */
  function resolveState({ enabled, blockedReason, closedDeps, verification }) {
    // Une configuration indispensable absente prime sur « désactivé » : le service ne peut pas
    // être allumé tant que le prérequis manque. Même règle que le socle TASK-021.
    if (blockedReason) return "configuration_required";
    if (closedDeps?.length) return "blocked_by_dependency";
    if (!enabled) return "disabled";
    if (!verification) return "unverified";
    if (verification.checks.some((c) => c.status === "unavailable")) return "error";
    if (verification.checks.some((c) => !c.ok)) return "configuration_required";
    return "ready";
  }

  /** Dépendances obligatoires fermées (transitives) pour chaque capacité. */
  function closedRequired(enabled) {
    const out = {};
    for (const cap of CAPABILITIES) {
      const closed = dependencyClosure(cap.id).order.filter((id) => enabled[id] !== true);
      if (closed.length) out[cap.id] = closed.map((id) => ({ id, label: registryCapability(id)?.label ?? id }));
    }
    return out;
  }

  /** Dernières vérifications enregistrées (clé de réglages dédiée : aucune migration). */
  async function verifications() {
    const raw = await superadminSettings.get(VERIFICATION_KEY);
    return raw && typeof raw === "object" ? raw : {};
  }

  async function saveVerification(actorId, key, checks) {
    const all = await verifications();
    const entry = { at: new Date().toISOString(), checks };
    all[key] = entry;
    await superadminSettings.set(actorId, VERIFICATION_KEY, all);
    await moderationAudit.log(actorId, {
      action: VERIFY_ACTION, targetType: "activation", targetId: key,
      details: { ok: checks.every((c) => c.ok), checks: checks.map((c) => ({ id: c.id, status: c.status })) },
    }).catch(() => {});
    return entry;
  }

  /** Éléments consultables seulement : leur réglage reste sur l'écran qui en porte les garde-fous. */
  async function readOnly(s) {
    const [offers] = await db.query("select count(*)::int as total, count(*) filter (where active)::int as active from ika_offers");
    const [boosts] = await db.query("select count(*)::int as total, count(*) filter (where active)::int as active from ika_boost_plans");
    const [mfaSetting] = await db.query("select value from ika_settings where key = 'mfa_required'");
    const pixels = Object.values(s.consent.marketing).filter((v) => v.enabled).length;
    const provider = (label, ok, detail) => ({ label, state: ok ? "configured" : "missing", detail: detail ?? null });
    const channels = health.channelChecks();
    return {
      elsewhere: [
        { label: "Offres Premium et mise à la une", value: `${offers.active} active(s) sur ${offers.total}`, screen: "#/payments" },
        { label: "Formules de boost", value: `${boosts.active} active(s) sur ${boosts.total}`, screen: "#/alerts" },
        { label: "Pixels marketing (Meta, Google, TikTok)", value: `${pixels} actif(s) — envoient des données à un tiers`, screen: CUSTOMIZE },
        { label: "Double authentification obligatoire", value: mfaSetting?.value === "true" ? "Activée" : "Désactivée", screen: "#/mfa" },
      ],
      providers: [
        provider("Connexion avec Google", config?.google?.enabled, "Identifiants et adresse publique HTTPS requis."),
        provider("SMS", smsConfigured(config), channels.sms.detail),
        provider("E-mail", emailConfigured(config), channels.email.detail),
        provider("WhatsApp (décision Premium)", whatsappReady(), "Jeton, numéro et modèle approuvé requis."),
        provider("Fournisseur de paiement", providerSet(), "PAYMENT_PROVIDER et secrets requis."),
        provider("Carte Mapbox", Boolean(config?.mapbox?.token), "Jeton public « pk. » requis."),
      ],
    };
  }

  async function history() {
    const rows = await db.query(
      `select a.details, a.target_id, a.created_at, p.full_name from ika_moderation_audit a left join ika_profiles p on p.user_id = a.actor_id
        where a.action = $1 order by a.created_at desc limit 30`, [ACTION]);
    return rows.map((r) => ({
      key: r.target_id, label: switchOf(r.target_id)?.label ?? registryCapability(r.target_id)?.label ?? r.target_id,
      enabled: r.details?.to === true, by: r.full_name ?? "Compte supprimé", at: iso(r.created_at),
      reason: r.details?.reason ?? null, guided: r.details?.guided === true,
    }));
  }

  /** Résolution complète d'une capacité : état, dépendances, options, écran canonique. */
  function resolveCapability(cap, s, enabled, closedDeps, saved) {
    const sw = switchOf(cap.id);
    const blockedReason = sw?.blocked?.(s) ?? null;
    const verification = saved[cap.id] ?? null;
    const met = (r) => (r.capability ? enabled[r.capability] === true : null);
    return {
      key: cap.id, family: cap.family, label: cap.label, description: cap.description,
      service: cap.service, sourceOfTruth: cap.sourceOfTruth,
      canonical: cap.command === "central" ? "central" : cap.screen,
      screen: cap.command === "central" ? null : cap.screen,
      central: cap.command === "central",
      scope: sw?.scope ?? "server",
      enabled: enabled[cap.id] === true,
      blocked: blockedReason,
      closedDependencies: closedDeps[cap.id] ?? [],
      state: resolveState({ enabled: enabled[cap.id] === true, blockedReason, closedDeps: closedDeps[cap.id], verification }),
      verifiedAt: verification?.at ?? null,
      checks: verification?.checks ?? null,
      requires: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.REQUIRED)
        .map((r) => ({ id: r.id, label: r.label, detail: r.detail, capability: r.capability ?? null, met: met(r) })),
      optional: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.OPTIONAL)
        .map((r) => ({ id: r.id, label: r.label, detail: r.detail, capability: r.capability ?? null, met: met(r), screen: r.capability ? registryCapability(r.capability)?.screen ?? null : null })),
      protections: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.PROTECTION).map((r) => ({ label: r.label, detail: r.detail })),
      dependencyOrder: dependencyClosure(cap.id).order,
      whenOff: sw?.off ?? null,
    };
  }

  async function overview(actorId) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const s = await snapshot(actorId);
    const saved = await verifications();
    const enabled = enabledMap(s);
    const closedDeps = closedRequired(enabled);
    const capabilities = CAPABILITIES.map((cap) => resolveCapability(cap, s, enabled, closedDeps, saved));

    const matrix = CAPABILITIES.map((cap) => ({
      key: cap.id, label: cap.label, family: cap.family,
      requires: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.REQUIRED).map((r) => ({ id: r.id, label: r.label, capability: r.capability ?? null, check: r.check ?? null })),
      optional: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.OPTIONAL).map((r) => ({ id: r.id, label: r.label, capability: r.capability ?? null })),
      protections: (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.PROTECTION).map((r) => r.label),
      closure: dependencyClosure(cap.id).order,
    }));

    return {
      families: FAMILIES,
      switches: capabilities.filter((x) => CENTRAL_KEYS.has(x.key)),
      elsewhereControls: capabilities.filter((x) => !CENTRAL_KEYS.has(x.key)),
      capabilities, matrix,
      registryVersion: REGISTRY_VERSION,
      registryProblems: validateRegistry(),
      ...(await readOnly(s)),
      withoutSwitch: WITHOUT_SWITCH, withoutEffect: WITHOUT_EFFECT,
      history: await history(),
    };
  }

  /** Contrôle serveur commun : clé connue, Superadmin, booléen strict. */
  async function prepare(actorId, key, enabled) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    if (!switchOf(key)) throw notFound("Interrupteur inconnu.");
    if (!CENTRAL_KEYS.has(key)) throw forbidden("Ce réglage conserve sa commande dans son écran métier officiel.");
    if (typeof enabled !== "boolean") throw badRequest("Indiquez enabled : true ou false.");
    return switchOf(key);
  }

  /** Refus motivé quand une dépendance obligatoire est fermée (moteur côté serveur). */
  function assertDependencies(key, enabled) {
    const closed = dependencyClosure(key).order.filter((id) => enabled[id] !== true);
    if (closed.length) {
      throw conflict(`Activation impossible : dépendance obligatoire fermée (${closed.map((id) => registryCapability(id)?.label ?? id).join(", ")}).`);
    }
  }

  async function performSet(actorId, key, enabled, { expected = null, reason = null } = {}) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const target = await prepare(actorId, key, enabled);
    const s = await snapshot(actorId);
    const before = target.read(s) === true;
    if (expected !== null && expected !== before) {
      throw conflict("L’état a changé entre-temps : rechargez la fiche avant de recommencer.");
    }
    if (before === enabled) return { key, enabled, changed: false };
    // Couper reste toujours possible ; seul l'allumage peut être empêché.
    if (enabled) {
      const blockedReason = target.blocked?.(s) ?? null;
      if (blockedReason) throw conflict(blockedReason);
      assertDependencies(key, enabledMap(s));
    }
    await target.write(actorId, enabled);
    await moderationAudit.log(actorId, {
      action: ACTION, targetType: "activation", targetId: key,
      details: { from: before, to: enabled, ...(reason ? { reason: String(reason).slice(0, 300) } : {}) },
    });
    return { key, enabled, changed: true };
  }

  /** Contrôles réels d'une capacité ; enregistre date et résultat (aucun secret renvoyé). */
  async function verify(actorId, key) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const cap = registryCapability(key);
    if (!cap || !switchOf(key)) throw notFound("Capacité inconnue.");
    const checks = await health.run(cap.checks ?? [], { tables: health.requiredTables(key) });
    const entry = await saveVerification(actorId, key, checks);
    const s = await snapshot(actorId);
    const enabled = enabledMap(s);
    const item = resolveCapability(cap, s, enabled, closedRequired(enabled), { [key]: entry });
    return { key, state: item.state, verifiedAt: entry.at, checks, requires: item.requires, optional: item.optional };
  }

  /**
   * Assistant guidé : calcule les étapes réellement manquantes. Ne modifie rien.
   * Un contrôle enregistré il y a moins de 10 minutes est réutilisé : les étapes réussies
   * ne sont pas répétées.
   */
  async function guide(actorId, key) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const cap = registryCapability(key);
    if (!cap || !switchOf(key)) throw notFound("Capacité inconnue.");
    const s = await snapshot(actorId);
    const sw = switchOf(key);
    const enabled = enabledMap(s);
    const blockedReason = sw.blocked?.(s) ?? null;
    const saved = (await verifications())[key] ?? null;
    const fresh = saved && Date.now() - new Date(saved.at).getTime() < 10 * 60 * 1000;
    const checks = fresh ? saved.checks : await health.run(cap.checks ?? [], { tables: health.requiredTables(key) });

    const steps = [];
    for (const req of cap.requirements ?? []) {
      if (req.kind === REQUIREMENT_KIND.REQUIRED && req.capability) {
        steps.push({
          id: `dep:${req.capability}`, kind: "dependency", label: `Dépendance obligatoire : ${req.label}`,
          detail: req.detail, done: enabled[req.capability] === true,
          screen: registryCapability(req.capability)?.screen ?? null, blocking: true,
        });
      } else if (req.kind === REQUIREMENT_KIND.REQUIRED) {
        const check = checks.find((c) => c.id === (req.check ?? req.id));
        // Une exigence sans contrôle exécutable est une condition de service documentée : elle est
        // affichée mais ne peut pas bloquer, faute de preuve mesurable (état « non vérifié » côté contrôle).
        steps.push({
          id: `cfg:${req.id}`, kind: "configuration", label: `Configuration : ${req.label}`,
          detail: req.detail, done: check ? check.ok : null, status: check?.status ?? "unverified",
          screen: sw.screen ?? null, blocking: Boolean(check), fix: check?.detail ?? null,
        });
      }
    }
    for (const check of checks) {
      if (steps.some((st) => st.id === `cfg:${check.id}`)) continue;
      steps.push({
        id: `check:${check.id}`, kind: "check", label: `Contrôle : ${check.id}`,
        detail: check.detail, done: check.ok, status: check.status,
        screen: sw.screen ?? null, blocking: true,
      });
    }
    for (const opt of (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.OPTIONAL)) {
      steps.push({
        id: `opt:${opt.id}`, kind: "optional", label: `Option facultative : ${opt.label}`,
        detail: opt.detail, done: opt.capability ? enabled[opt.capability] === true : null,
        screen: opt.capability ? registryCapability(opt.capability)?.screen ?? null : null, blocking: false,
      });
    }
    for (const prot of (cap.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.PROTECTION)) {
      steps.push({ id: `prot:${prot.id}`, kind: "protection", label: `Protection : ${prot.label}`, detail: prot.detail, done: true, blocking: false });
    }

    const blockingSteps = steps.filter((st) => st.blocking && st.done !== true);
    const commercial = ["onlinePayment", "starBadge", "premium"].includes(key);
    return {
      key, label: cap.label, family: cap.family, description: cap.description,
      enabled: enabled[key] === true, blocked: blockedReason,
      state: resolveState({ enabled: enabled[key] === true, blockedReason, closedDeps: dependencyClosure(key).order.filter((id) => enabled[id] !== true), verification: saved }),
      steps, ready: blockingSteps.length === 0 && !blockedReason,
      missing: blockingSteps.map((st) => ({ id: st.id, label: st.label, detail: st.detail, screen: st.screen })),
      confirmationRequired: commercial,
      sourceOfTruth: cap.sourceOfTruth,
      canonical: cap.command === "central" ? "central" : cap.screen,
      screen: cap.command === "central" ? null : cap.screen,
      registryVersion: REGISTRY_VERSION,
    };
  }

  /**
   * Activation guidée : exige des contrôles obligatoires réussis, applique les dépendances,
   * journalise les étapes. Ne déclare jamais un succès si un contrôle a échoué.
   */
  async function activate(actorId, key, { confirm = false, reason = null } = {}) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    await prepare(actorId, key, true);
    const plan = await guide(actorId, key);
    if (plan.enabled) return { key, changed: false, state: plan.state };
    if (!plan.ready) {
      throw conflict(`Activation non effectuée : ${plan.missing.length} étape(s) obligatoire(s) restante(s) — ${plan.missing.map((m) => m.label).join(" · ")}`);
    }
    if (plan.confirmationRequired && confirm !== true) {
      throw conflict("Cette activation a un impact commercial ou financier : confirmez explicitement (confirm: true).");
    }
    const s = await snapshot(actorId);
    assertDependencies(key, enabledMap(s));
    const checks = await health.run(registryCapability(key).checks ?? [], { tables: health.requiredTables(key) });
    if (checks.some((c) => !c.ok)) {
      await saveVerification(actorId, key, checks);
      throw conflict(`Activation annulée : un contrôle obligatoire a échoué (${checks.filter((c) => !c.ok).map((c) => c.id).join(", ")}).`);
    }
    await switchOf(key).write(actorId, true);
    await saveVerification(actorId, key, checks);
    await moderationAudit.log(actorId, {
      action: ACTION, targetType: "activation", targetId: key,
      details: { from: false, to: true, guided: true, ...(reason ? { reason: String(reason).slice(0, 300) } : {}) },
    });
    return { key, changed: true, state: "ready", verifiedAt: new Date().toISOString(), checks };
  }

  return {
    overview,
    // La garde de rôle est la première instruction de chaque entrée (aucun accès aux données avant).
    set: async (actorId, key, enabled, options = {}) => {
      await accounts.requireStaff(actorId, "SUPERADMIN");
      return performSet(actorId, key, enabled, options);
    },
    verify,
    guide,
    activate: async (actorId, key, options = {}) => {
      await accounts.requireStaff(actorId, "SUPERADMIN");
      return activate(actorId, key, options);
    },
  };
}
