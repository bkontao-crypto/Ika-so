// Registre canonique des capacités activables (feuille de route « Centralisation et activation
// intelligente des modules », phases 2 et 3).
//
// Principe : une seule source de vérité décrit, pour chaque capacité, son identifiant stable, sa
// famille, sa commande officielle (canonique), ses dépendances OBLIGATOIRES, ses options
// FACULTATIVES, les configurations indispensables et les contrôles qui autorisent à dire « prêt ».
// Le service `activations` applique ce registre côté serveur : aucun écran ne décide seul.
//
// Classifications (feuille de route §3.2) :
//   activation     : autorise le fonctionnement d'un service (commande ON/OFF)
//   dependance     : capacité réellement nécessaire au module (obligatoire)
//   option         : amélioration qui ne doit jamais bloquer le service de base (facultative)
//   configuration  : paramètres indispensables, renseignés dans l'écran officiel
//   permission     : qui peut administrer ou utiliser la fonction
//   protection     : contrôle de sécurité qui ne doit pas être retiré par une commande ordinaire
//   commercial     : autorisation d'une offre ou d'une monétisation, distincte de l'activation
//
// Version du registre : incrémenter à chaque modification de structure ou de dépendance.

export const REGISTRY_VERSION = 1;

/** Familles de navigation (les six familles conservées par TASK-021). */
export const FAMILIES = Object.freeze([
  "Comptes et accès",
  "Annonces et communauté",
  "Services et notifications",
  "Vérification et confiance",
  "Finances et offres",
  "Pilotage et sécurité",
]);

/**
 * Nature d'une exigence :
 *   required   : obligatoire — son absence bloque l'activation et l'état ne peut pas être « prêt »
 *   optional   : facultative — signalée, mais ne bloque jamais le service de base
 *   protection : contrôle de sécurité — jamais retiré par une commande fonctionnelle
 */
export const REQUIREMENT_KIND = Object.freeze({ REQUIRED: "required", OPTIONAL: "optional", PROTECTION: "protection" });

/**
 * Capacités. Chaque entrée :
 *   id            identifiant stable (jamais renommé : il est stocké dans les réglages et l'audit)
 *   label         nom fonctionnel affiché
 *   family        l'une des six familles
 *   service       service backend qui porte la source de vérité
 *   sourceOfTruth clé de réglage effective (documentée, vérifiable dans le code)
 *   command       où se trouve la commande principale : "central" (ce Centre) ou "#/..." (écran métier)
 *   requirements  exigences obligatoires / facultatives / protections
 *   checks        contrôles exécutables par le serveur (identifiants : voir HEALTH_CHECKS)
 *   screen        écran métier officiel, quand la commande n'est pas centrale
 */
export const CAPABILITIES = Object.freeze([
  /* ---------------- Annonces et communauté ---------------- */
  {
    id: "comments",
    label: "Commentaires",
    family: "Annonces et communauté",
    service: "modules",
    sourceOfTruth: "ika_superadmin_settings.main.modules.comments",
    command: "central",
    description: "Commentaires sous les annonces et les publications de Découvrir.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Un compte connecté est nécessaire pour écrire un commentaire." },
      { id: "publication", kind: "required", label: "Publication d'annonces", capability: null, detail: "Les commentaires portent sur des annonces ou des publications existantes." },
      { id: "moderation", kind: "protection", label: "Modération et signalement", capability: null, detail: "Signalement, masquage et modération restent ouverts même commentaires coupés." },
    ],
    checks: ["db", "tables"],
  },
  {
    id: "reviews",
    label: "Avis sur les annonceurs",
    family: "Annonces et communauté",
    service: "modules",
    sourceOfTruth: "ika_superadmin_settings.main.modules.reviews",
    command: "central",
    description: "Avis déposés sur un annonceur et réponses de l'annonceur.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Seul un compte vérifié peut déposer un avis." },
      { id: "announceur", kind: "required", label: "Annonceur existant", capability: null, detail: "Un avis se rattache à un annonceur." },
      { id: "moderation", kind: "protection", label: "Modération et signalement", capability: null, detail: "Suppression et modération restent ouvertes avis coupés." },
    ],
    checks: ["db", "tables"],
  },
  {
    id: "messaging",
    label: "Messagerie",
    family: "Annonces et communauté",
    service: "modules",
    sourceOfTruth: "ika_superadmin_settings.main.modules.messaging",
    command: "central",
    description: "Conversations entre membres, bouton « Contacter » de Découvrir et pièces jointes.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Deux comptes authentifiés sont nécessaires à une conversation." },
      { id: "tables", kind: "required", label: "Tables de conversations", capability: null, detail: "Le service de conversations doit exister et répondre." },
      { id: "moderation", kind: "protection", label: "Blocage et signalement", capability: null, detail: "Blocage et signalement restent ouverts même messagerie coupée." },
      { id: "attachments", kind: "optional", label: "Pièces jointes", capability: null, detail: "La messagerie de base fonctionne sans envoi de fichiers." },
      { id: "email", kind: "optional", label: "Notification par e-mail", capability: null, detail: "Facultatif : n'empêche pas les conversations." },
      { id: "sms", kind: "optional", label: "Notification par SMS", capability: null, detail: "Facultatif : n'empêche pas les conversations." },
    ],
    checks: ["db", "tables"],
  },
  {
    id: "discover",
    label: "Découvrir (publications communautaires)",
    family: "Annonces et communauté",
    service: "ruleExceptions",
    sourceOfTruth: "ika_superadmin_settings.account_rules.discoverEnabled",
    command: "#/rules",
    screen: "#/rules",
    description: "Fil de publications de la communauté : lecture et publication.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "La publication exige un compte." },
      { id: "moderation", kind: "protection", label: "Modération des publications", capability: null, detail: "Le signalement et la modération ne sont pas retirés par cette commande." },
    ],
    checks: ["db", "rules_setting"],
  },
  {
    id: "videoLinks",
    label: "Liens vidéo dans Découvrir",
    family: "Annonces et communauté",
    service: "ruleExceptions",
    sourceOfTruth: "ika_superadmin_settings.account_rules.discoverVideoLinks",
    command: "#/rules",
    screen: "#/rules",
    description: "Autorise l'ajout de liens YouTube / Facebook dans une publication.",
    requirements: [
      { id: "discover", kind: "required", label: "Découvrir ouvert", capability: "discover", detail: "Un lien vidéo se publie dans une publication Découvrir." },
    ],
    checks: ["db", "rules_setting"],
  },
  {
    id: "alerts",
    label: "Alertes programmées",
    family: "Services et notifications",
    service: "ruleExceptions",
    sourceOfTruth: "ika_superadmin_settings.account_rules.alertsEnabled",
    command: "#/rules",
    screen: "#/rules",
    description: "Création d'alertes et détection des nouvelles correspondances.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Une alerte appartient à un compte." },
      { id: "listings", kind: "required", label: "Annonces consultables", capability: null, detail: "La détection compare les nouvelles annonces aux critères." },
      { id: "notification_globale_type", kind: "optional", label: "Envoi e-mail / SMS des alertes", capability: null, detail: "Facultatif : la file et l'affichage interne fonctionnent sans fournisseur." },
    ],
    checks: ["db", "rules_setting"],
  },
  {
    id: "advertiserApplication",
    label: "Demande « Devenir annonceur » obligatoire",
    family: "Comptes et accès",
    service: "ruleExceptions",
    sourceOfTruth: "ika_superadmin_settings.account_rules.advertiserApplicationRequired",
    command: "#/rules",
    screen: "#/rules",
    description: "Contrôle métier : oblige une demande approuvée avant de publier.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "La demande est rattachée à un compte." },
    ],
    checks: ["db", "rules_setting"],
  },

  /* ---------------- Comptes et accès ---------------- */
  {
    id: "crm",
    label: "CRM (espace agence)",
    family: "Comptes et accès",
    service: "modules",
    sourceOfTruth: "ika_superadmin_settings.main.modules.crm",
    command: "#/customize?tab=appearance",
    screen: "#/customize?tab=appearance",
    description: "Leads, suivi commercial et envois WhatsApp du CRM.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Le CRM lit les comptes et leurs demandes." },
      { id: "tables", kind: "required", label: "Tables CRM", capability: null, detail: "Leads et interactions doivent exister en base." },
      { id: "whatsapp_business", kind: "optional", label: "WhatsApp Business", capability: null, detail: "Facultatif : les leads restent gérés sans WhatsApp." },
    ],
    checks: ["db", "tables"],
  },

  /* ---------------- Finances et offres ---------------- */
  {
    id: "premium",
    label: "Premium",
    family: "Finances et offres",
    service: "modules",
    sourceOfTruth: "ika_superadmin_settings.main.modules.premium",
    command: "#/customize?tab=appearance",
    screen: "#/customize?tab=appearance",
    description: "Demandes, achats et centre de contrôle Premium.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Le Premium est attaché à un compte." },
      { id: "tables", kind: "required", label: "Tables des offres", capability: null, detail: "Les formules Premium sont lues en base." },
      { id: "onlinePayment", kind: "optional", label: "Paiement en ligne", capability: "onlinePayment", detail: "Facultatif : sans paiement en ligne, l’équipe active à la main." },
    ],
    checks: ["db", "tables"],
  },
  {
    id: "onlinePayment",
    label: "Paiement en ligne",
    family: "Finances et offres",
    service: "superadminSettings",
    sourceOfTruth: "ika_superadmin_settings.payments_policy.onlineEnabled",
    command: "#/payment-settings",
    screen: "#/payment-settings",
    description: "Démarrage des paiements en ligne par un fournisseur configuré.",
    requirements: [
      { id: "payment_provider", kind: "required", label: "Fournisseur de paiement configuré", capability: null, detail: "Sans fournisseur, aucun paiement ne peut être démarré.", check: "payment_provider" },
      { id: "payment_secret", kind: "required", label: "Secret de webhook du fournisseur", capability: null, detail: "Le secret signe les notifications entrantes ; jamais affiché.", check: "payment_secret" },
      { id: "https_public_url", kind: "required", label: "Adresse publique en HTTPS", capability: null, detail: "Le fournisseur doit pouvoir appeler les notifications du site.", check: "https_public_url" },
      { id: "premium", kind: "optional", label: "Module Premium", capability: "premium", detail: "Facultatif : les autres offres (mise à la une) restent payables." },
    ],
    checks: ["db", "payment_provider", "payment_secret", "https_public_url"],
  },
  {
    id: "starBadge",
    label: "Badge Étoile",
    family: "Vérification et confiance",
    service: "starBadge",
    sourceOfTruth: "ika_superadmin_settings.star_badge_policy.enabled",
    command: "#/star-settings",
    screen: "#/star-settings",
    description: "Demandes et délivrance du badge de confiance Étoile.",
    requirements: [
      { id: "accounts", kind: "required", label: "Comptes et authentification", capability: null, detail: "Un badge se délivre à un compte." },
      { id: "tables", kind: "required", label: "Tables du badge", capability: null, detail: "Demandes et réglages du badge doivent exister." },
      { id: "documents", kind: "optional", label: "Pièces justificatives", capability: null, detail: "Facultatif : les réglages décident si une pièce est exigée." },
      { id: "onlinePayment", kind: "optional", label: "Paiement en ligne du badge", capability: "onlinePayment", detail: "Facultatif : si le badge est payant et le paiement fermé, l'équipe encaisse à la main." },
    ],
    checks: ["db", "tables"],
  },
  {
    id: "whatsappDecision",
    label: "WhatsApp à la décision Premium",
    family: "Services et notifications",
    service: "ruleExceptions",
    sourceOfTruth: "ika_superadmin_settings.account_rules.whatsappDecisionEnabled",
    command: "#/rules",
    screen: "#/rules",
    description: "Envoi de la décision Premium par WhatsApp Business.",
    requirements: [
      { id: "whatsapp_token", kind: "required", label: "Jeton WhatsApp Business", capability: null, detail: "Sans jeton, aucun message ne part.", check: "whatsapp_token" },
      { id: "whatsapp_phone", kind: "required", label: "Numéro d'expédition WhatsApp", capability: null, detail: "Identifiant du numéro professionnel.", check: "whatsapp_phone" },
      { id: "whatsapp_template", kind: "required", label: "Modèle de message approuvé", capability: null, detail: "WhatsApp exige un modèle validé pour un message sortant.", check: "whatsapp_template" },
      { id: "premium", kind: "optional", label: "Module Premium", capability: "premium", detail: "Facultatif : la décision reste notifiée dans le site." },
    ],
    checks: ["db", "whatsapp_token", "whatsapp_phone", "whatsapp_template"],
  },

  /* ---------------- Pilotage et sécurité ---------------- */
  {
    id: "analytics",
    label: "Collecte d'audience",
    family: "Pilotage et sécurité",
    service: "analytics",
    sourceOfTruth: "ika_settings.analytics_enabled (+ variable ANALYTICS_ENABLED)",
    command: "central",
    description: "Écriture des événements d'usage anonymes.",
    requirements: [
      { id: "db", kind: "required", label: "Base de données accessible", capability: null, detail: "Les événements sont écrits en base.", check: "db" },
      { id: "analytics_env", kind: "required", label: "Collecte autorisée par l'hébergeur", capability: null, detail: "La variable ANALYTICS_ENABLED prime sur le réglage.", check: "analytics_env" },
      { id: "consent", kind: "protection", label: "Consentement du visiteur", capability: null, detail: "La collecte respecte le choix de consentement du visiteur." },
    ],
    checks: ["db", "analytics_env"],
  },
  {
    id: "securityLog",
    label: "Journal de connexions",
    family: "Pilotage et sécurité",
    service: "ownerCenter",
    sourceOfTruth: "ika_settings.security_log_enabled",
    command: "#/customize?tab=security",
    screen: "#/customize?tab=security",
    description: "Journalisation des connexions et des échecs de connexion.",
    requirements: [
      { id: "tables", kind: "required", label: "Table du journal de sécurité", capability: null, detail: "Le journal écrit dans une table dédiée." },
      { id: "protection_audit", kind: "protection", label: "Audit des actions sensibles", capability: null, detail: "Ce contrôle ne doit pas être coupé par une commande fonctionnelle." },
    ],
    checks: ["db", "tables"],
  },

  /* ---------------- Services chez le visiteur ---------------- */
  {
    id: "preferences",
    label: "Mémorisation « Préférences »",
    family: "Services et notifications",
    service: "superadminSettings",
    sourceOfTruth: "ika_superadmin_settings.consent_services.preferences.enabled",
    command: "#/customize?tab=services",
    screen: "#/customize?tab=services",
    description: "Service de préférences proposé au visiteur, soumis à son accord.",
    requirements: [
      { id: "consent", kind: "protection", label: "Consentement du visiteur", capability: null, detail: "Le service ne s'active jamais sans l'accord du visiteur." },
    ],
    checks: ["db"],
  },
]);

export const CAPABILITY_IDS = Object.freeze(CAPABILITIES.map((c) => c.id));

const BY_ID = new Map(CAPABILITIES.map((c) => [c.id, c]));
export const capability = (id) => BY_ID.get(id) ?? null;

/** Dépendances obligatoires d'une capacité (directes). */
export const requiredDependencies = (id) => (capability(id)?.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.REQUIRED && r.capability);

/** Options facultatives d'une capacité (directes). */
export const optionalDependencies = (id) => (capability(id)?.requirements ?? []).filter((r) => r.kind === REQUIREMENT_KIND.OPTIONAL && r.capability);

/**
 * Fermeture des dépendances obligatoires (transitive). Renvoie l'ordre d'activation
 * (dépendances d'abord) et lève toute dépendance circulaire détectée.
 * Le contrôle est statique : il porte sur le registre, indépendamment de l'état des réglages.
 */
export function dependencyClosure(id, seen = new Set(), path = []) {
  if (path.includes(id)) throw new Error(`Dépendance circulaire détectée : ${[...path, id].join(" → ")}`);
  const cap = capability(id);
  if (!cap) return { order: [], missing: [id] };
  const order = [];
  const missing = [];
  for (const dep of requiredDependencies(id)) {
    if (seen.has(dep.capability)) continue;
    seen.add(dep.capability);
    const inner = dependencyClosure(dep.capability, seen, [...path, id]);
    order.push(...inner.order);
    missing.push(...inner.missing);
    order.push(dep.capability);
  }
  return { order: [...new Set(order)], missing: [...new Set(missing)] };
}

/**
 * Validation du registre : aucune dépendance circulaire, aucune référence inconnue.
 * Utilisée par les tests et au démarrage (développement) pour empêcher une régression silencieuse.
 */
export function validateRegistry() {
  const problems = [];
  for (const cap of CAPABILITIES) {
    if (!FAMILIES.includes(cap.family)) problems.push(`${cap.id} : famille inconnue « ${cap.family} »`);
    for (const req of cap.requirements ?? []) {
      if (req.capability && !BY_ID.has(req.capability)) problems.push(`${cap.id} : dépendance inconnue « ${req.capability} »`);
      if (req.capability === cap.id) problems.push(`${cap.id} : dépend de lui-même`);
    }
    try { dependencyClosure(cap.id); } catch (error) { problems.push(error.message); }
  }
  return problems;
}
