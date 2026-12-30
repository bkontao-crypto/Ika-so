import { createAccounts } from "./accounts.js";
import { createAnalytics } from "./analytics.js";
import { createStats } from "./stats.js";
import { createObservatory } from "./observatory.js";
import { createInsights } from "./insights.js";
import { createOwnerActions } from "./owner-actions.js";
import { createOwnerCenter } from "./owner-center.js";
import { createOwnerDelegations } from "./owner-delegations.js";
import { createPermissionGrants } from "./permission-grants.js";
import { createAdvertiserProfiles } from "./advertiser-profile.js";
import { createAdvertiserCenter } from "./advertiser-center.js";
import { createAdvertiserApplications } from "./advertiser-applications.js";
import { createCampaignModeration } from "./campaign-moderation.js";
import { createFeaturedRequests } from "./featured-requests.js";
import { createEngagement } from "./engagement.js";
import { createAlerts } from "./alerts.js";
import { createSocial } from "./social.js";
import { createGeo } from "./geo.js";
import { createImports } from "./imports.js";
import { createListings } from "./listings.js";
import { createListingExpiry } from "./listing-expiry.js";
import { createProperties } from "./properties.js";
import { createTransactions } from "./transactions.js";
import { selectProvider } from "../payments/providers.js";
import { createModeration } from "./moderation.js";
import { createUserCenter } from "./user-center.js";
import { createModerationAudit } from "./moderation-audit.js";
import { createCrm } from "./crm.js";
import { createWhatsApp } from "./whatsapp.js";
import { createCrmWhatsApp } from "./crm-whatsapp.js";
import { createSuperadminSettings } from "./superadmin-settings.js";
import { createConsentServicesReader } from "../lib/consent-services.js";
import { createPayments } from "./payments.js";
import { createModules } from "../lib/modules.js";
import { createActivations } from "./activations.js";
import { createMonetization } from "./monetization.js";
import { createOrders } from "./orders.js";
import { createAgencySubscriptions } from "./agency-subscriptions.js";
import { createRevenueSplit } from "./revenue-split.js";
import { createReferrals } from "./referral.js";
import { createReferralJournal } from "./referral-journal.js";
import { createPublicationCredits } from "./publication-credits.js";
import { registerEconomyActivators } from "./economy-activators.js";
import { createPremiumRequests } from "./premium-requests.js";
import { createStarBadge } from "./star-badge.js";
import { createRuleExceptions } from "./rule-exceptions.js";
import { createDiscover } from "./discover.js";
import { createRequestsHub } from "./requests-hub.js";
import { POLICY_KEY } from "../lib/payment-policy.js";
import { createNotifier } from "../lib/notifier.js";
import { createNotificationBilling } from "./notification-billing.js";
import { createReviews } from "./reviews.js";
import { createRights } from "./rights.js";
import { createSeo } from "./seo.js";
import { createTrust } from "./trust.js";
import { createSiteHeader } from "./site-header.js";
import { createHomeForms } from "./home-forms.js";
import { createHomepageSettings } from "./homepage-settings.js";
import { createPartners } from "./partners.js";
import { createPlaces } from "./places.js";
import { createBackupRunner } from "../lib/backup.js";
import { createContactCentral } from "./contact-central.js";
import { createCentralDesk } from "./contact-central-desk.js";
import { createCentralVisits } from "./contact-central-visits.js";
import { createListingContact } from "./contact-central-listing.js";
import { createSupabaseMediaStorageFromEnv } from "../lib/supabase-media-storage.js";
import { createSupabaseFileStorage } from "../lib/supabase-file-storage.js";

/**
- Assemble les services métier. `db` doit offrir query(texte, paramètres) -> lignes.
- `sendSms(numéro, texte)` est injectable : Twilio en production, un faux dans les tests.
 */
export function createServices({ db, config, sendSms, paymentProvider, notifiers = [], notifier: givenNotifier = null, notificationBilling: givenNotificationBilling = null, notificationOutbox = null, logger = null, sendEmail = null, backup: givenBackup, campaignMediaStorage: givenCampaignMediaStorage, fileStorage: givenFileStorage, clock = () => new Date() }) {
  const hasSupabaseMediaUrl = Boolean(process.env.SUPABASE_URL);
  const hasSupabaseServiceKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const fileStorage = givenFileStorage !== undefined
    ? givenFileStorage
    : hasSupabaseMediaUrl && hasSupabaseServiceKey
      ? createSupabaseFileStorage()
      : null;
  if (hasSupabaseMediaUrl !== hasSupabaseServiceKey) {
    logger?.warn?.("supabase_file_storage_incomplete_config", {
      missingVariable: hasSupabaseMediaUrl ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_URL",
    });
  }
  const ctx = { db, config, sendSms, sendEmail, paymentProvider, notifiers, notificationOutbox, logger, fileStorage };
  const accounts = createAccounts(ctx);
  const moderationAudit = createModerationAudit(ctx);
  const trust = createTrust(ctx, accounts, moderationAudit);
  let agencySubscriptions = null;
  const listingCap = async (userId) => {
    const benefits = await agencySubscriptions?.benefitsFor(userId);
    if (Number.isSafeInteger(benefits?.listingCap) && benefits.listingCap >= 0) return benefits.listingCap;
    const r = await ruleExceptions.official();
    if (!r.listingCapIndividual && !r.listingCapAgency) return 0;
    const type = (await db.query("select type from ika_advertiser_applications where user_id = $1 and status = 'APPROVED' order by created_at desc limit 1", [userId]))[0]?.type;
    return type === "AGENCE" ? r.listingCapAgency : r.listingCapIndividual;
  };
  // Crédits de publication payés : au-delà du quota gratuit seulement. Le Monetization Manager, créé plus bas, est lu à l'appel.
  const publicationCredits = createPublicationCredits({ db, monetization: () => monetization });
  const listings = createListings(ctx, accounts, trust, listingCap, publicationCredits, fileStorage);
  const properties = createProperties(ctx);
  const transactions = createTransactions({ db, accounts, fileStorage });
  const engagement = createEngagement(ctx, accounts, { alertsEnabled: async () => (await ruleExceptions.official()).alertsEnabled });
  const imports = createImports(ctx, accounts, listings, () => monetization);
  const moderation = createModeration(ctx, accounts, engagement, moderationAudit);
  const notificationBilling = givenNotificationBilling ?? createNotificationBilling({ db });
  notificationBilling.setGuards({ accounts, moderationAudit });
  const crm = createCrm(ctx);
  const whatsapp = createWhatsApp(ctx);
  const superadminSettings = createSuperadminSettings(ctx, moderationAudit);
  const consentServices = createConsentServicesReader(superadminSettings);
  const modules = createModules(superadminSettings);
  const seo = createSeo(ctx, listings);
  const rights = createRights(ctx, accounts);
  const notifier = givenNotifier ?? createNotifier({ db, config, billing: notificationBilling });
  const advertiserProfiles = createAdvertiserProfiles(ctx, accounts, () => monetization, fileStorage);
  const reviews = createReviews(ctx, accounts, advertiserProfiles, (userId, note) => engagement.notify(userId, note));
  const geo = createGeo(ctx, accounts);
  const analytics = createAnalytics({ db, config, logger });
  const ruleExceptions = createRuleExceptions({ db, superadminSettings, accounts, moderationAudit });
  // Numéro confirmé exigé pour le Premium : condition officielle du superadmin, sauf exception tracée sur le compte.
  accounts.setAdvertiserPolicy(async () => (await ruleExceptions.official()).advertiserApplicationRequired);
  // Gestion centralisée des contacts (désactivée par défaut) : décide quel numéro sort par « Appeler » et « WhatsApp »,
  // sur les annonces et sur le profil public. Réglage éteint ou illisible = comportement d'origine, le numéro du propriétaire.
  const contactCentral = createContactCentral({ db, superadminSettings, accounts, moderationAudit, logger });
  const recordContactBase = listings.recordContact.bind(listings);
  listings.recordContact = (userId, id, kind) => contactCentral.wrapContact(recordContactBase, userId, id, kind);
  const profileContactBase = advertiserProfiles.recordContact.bind(advertiserProfiles);
  advertiserProfiles.recordContact = (userId, advertiserId, kind) => contactCentral.wrapProfileContact(profileContactBase, userId, advertiserId, kind);
  const profileBlockBase = advertiserProfiles.publicBlock.bind(advertiserProfiles);
  advertiserProfiles.publicBlock = (advertiserId, opts) => contactCentral.wrapProfileBlock(profileBlockBase, advertiserId, opts);
  // Messagerie : les annonces et profils couverts écrivent à la boîte commune (comptes désignés), jamais au propriétaire.
  // Réglage éteint = messagerie d'origine ; un fil central déjà ouvert reste fermé au propriétaire même après extinction.
  const centralDesk = createCentralDesk({ db, accounts, contactCentral, notify: (userId, note) => engagement.notify(userId, note) });
  const sendToListingBase = engagement.sendToListing.bind(engagement);
  engagement.sendToListing = (userId, listingId, body) => centralDesk.sendToListing(sendToListingBase, userId, listingId, body);
  const sendToPublicationBase = engagement.sendToPublication.bind(engagement);
  engagement.sendToPublication = (userId, publicationId, body) => centralDesk.sendToPublication(sendToPublicationBase, userId, publicationId, body);
  const replyBase = engagement.reply.bind(engagement);
  engagement.reply = (userId, threadId, body, attachment = null, voice = null) => centralDesk.reply(replyBase, userId, threadId, body, attachment, voice);
  const threadsBase = engagement.threads.bind(engagement);
  engagement.threads = (userId) => centralDesk.personalThreads(threadsBase, userId);
  const threadBase = engagement.thread.bind(engagement);
  engagement.thread = (userId, threadId) => centralDesk.personalThread(threadBase, userId, threadId);
  const unreadCountsBase = engagement.unreadCounts.bind(engagement);
  engagement.unreadCounts = (userId) => centralDesk.personalUnread(unreadCountsBase, userId);
  // Demandes de visite : même règle que la messagerie. Leads CRM automatiques : créés côté IKA SÔ pour un contact centralisé.
  const centralVisits = createCentralVisits({ db, accounts, contactCentral, notify: (userId, note) => engagement.notify(userId, note) });
  const requestVisitBase = engagement.requestVisit.bind(engagement);
  engagement.requestVisit = (userId, listingId, input) => centralVisits.requestVisit(requestVisitBase, userId, listingId, input);
  const answerVisitBase = engagement.answerVisit.bind(engagement);
  engagement.answerVisit = (userId, visitId, input) => centralVisits.answerVisit(answerVisitBase, userId, visitId, input);
  const visitsBase = engagement.visits.bind(engagement);
  engagement.visits = (userId) => centralVisits.personalVisits(visitsBase, userId);
  const unreadWithDesk = engagement.unreadCounts;
  engagement.unreadCounts = (userId) => centralVisits.personalUnread(unreadWithDesk, userId);
  centralDesk.deskVisits = centralVisits.deskVisits;
  centralDesk.deskAnswerVisit = centralVisits.deskAnswerVisit;
  const crmCreateBase = crm.create.bind(crm);
  crm.create = (advertiserId, input) => contactCentral.wrapLeadCreate(crmCreateBase, advertiserId, input);
  const crmWhatsapp = createCrmWhatsApp({ db, accounts, whatsapp, crm });
  // Mode de contact par annonce (Superadmin et admin habilité) : méthodes ajoutées à `contactCentral` pour les routes.
  const listingContact = createListingContact({ db, accounts, contactCentral, moderationAudit });
  contactCentral.getListingContact = listingContact.getListingContact;
  contactCentral.setListingContact = listingContact.setListingContact;
  const phoneRequired = async (userId) => (await ruleExceptions.official()).phoneConfirmedForPremium && !(await ruleExceptions.activeKeys(userId)).has("phone");
  const monetization = createMonetization({ db, accounts, superadminSettings, moderationAudit });
  const payments = createPayments(ctx, accounts, ctx.paymentProvider !== undefined ? ctx.paymentProvider : selectProvider(config), (fields) => analytics.emit("payment_completed", fields), () => superadminSettings.get(POLICY_KEY), phoneRequired, () => modules.isOpen("premium"), monetization, notificationBilling);
  // Apporteurs d'affaires (Phase 4). Les commissions naissent d'un résultat vérifiable, jamais d'une déclaration du navigateur.
  const referralJournal = createReferralJournal({ db, accounts });
  const referrals = createReferrals({ db, accounts, monetization, superadminSettings, moderationAudit, logger, notify: (userId, note) => engagement.notify(userId, note), journal: referralJournal });
  const revenueSplit = createRevenueSplit({ db, accounts });
  const orders = createOrders({ db, accounts, monetization, payments, notify: (userId, note) => engagement.notify(userId, note), referrals, revenueSplit });
  agencySubscriptions = createAgencySubscriptions({ db, accounts, monetization, orders, moderationAudit, notify: (userId, note) => engagement.notify(userId, note) });
  registerEconomyActivators({ orders, payments, agencySubscriptions });
  const ownerDelegations = createOwnerDelegations({ db, accounts });
  // P0-1 : branche le résolveur de permissions déléguées sur le service de comptes.
  accounts.setDelegatedPermissionsResolver((userId) => ownerDelegations.delegatedPermissions(userId));
  const requestsHub = createRequestsHub({ db, ownerDelegations, notify: (userId, note) => engagement.notify(userId, note) });
  const social = createSocial({ db, accounts, notify: engagement.notify });
  const alerts = createAlerts({ db, accounts, rules: ruleExceptions, moderationAudit, engagement });
  // Durée de publication : expiration, avertissements, archivage automatique (tâche lancée par server/index.js).
  const listingExpiry = createListingExpiry({ db, accounts, settings: superadminSettings, engagement, moderationAudit });
  const discover = createDiscover({ db, accounts, rules: ruleExceptions, engagement, moderationAudit, requestsHub, fileStorage });
  const premiumRequests = createPremiumRequests({ requestsHub, db, accounts, notify: (userId, note) => engagement.notify(userId, note), superadminSettings, moderationAudit, payments, rules: ruleExceptions, modules, monetization });
  const starBadge = createStarBadge({ db, accounts, superadminSettings, requestsHub, moderationAudit, fileStorage, notify: (userId, note) => engagement.notify(userId, note) });
  // Sauvegarde réelle (pg_dump) : injectable dans les tests ; absente sans DATABASE_URL (le journal indique alors « non configurée »).
  const backup = givenBackup !== undefined ? givenBackup : (config?.databaseUrl ? createBackupRunner({ databaseUrl: config.databaseUrl, dir: config.backup?.dir, keep: config.backup?.keep }) : null);
  const stats = createStats({ db, accounts, analytics, backup, sendEmail, onSettingsChanged: () => seo.invalidateSite() });
  const homepageSettings = createHomepageSettings({ db, accounts, fileStorage });
  const siteHeader = createSiteHeader({ db, accounts, fileStorage, onChanged: () => seo.invalidateSite() });
  const homeForms = createHomeForms({ db, accounts, siteHeader });
  const partners = createPartners({ db, accounts, fileStorage });
  const places = createPlaces({ db, accounts });
  const ownerCenter = createOwnerCenter({ db, accounts, logger });
  const observatory = createObservatory({ db, analytics });
  const userCenter = createUserCenter(ctx, accounts);
  const permissionGrants = createPermissionGrants({ db, accounts });
  const advertiserCenter = createAdvertiserCenter({ db, accounts, ruleExceptions });
  const advertiserApplications = createAdvertiserApplications({ db, accounts, fileStorage, notify: (userId, note) => engagement.notify(userId, note), onApproved: (application) => referrals.onAdvertiserApproved(application) });
  const hasSupabaseMediaKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const campaignMediaStorage = givenCampaignMediaStorage !== undefined
    ? givenCampaignMediaStorage
    : hasSupabaseMediaUrl && hasSupabaseMediaKey
      ? createSupabaseMediaStorageFromEnv()
      : null;
  if (givenCampaignMediaStorage === undefined && hasSupabaseMediaUrl !== hasSupabaseMediaKey) {
    logger?.warn?.("supabase_campaign_media_incomplete_config", {
      missingVariable: hasSupabaseMediaUrl ? "SUPABASE_SERVICE_ROLE_KEY" : "SUPABASE_URL",
    });
  }
  const campaignModeration = createCampaignModeration({ db, accounts, orders, mediaStorage: campaignMediaStorage, notify: (userId, note) => engagement.notify(userId, note) });
  const featuredRequests = createFeaturedRequests({ db, accounts, moderation, notify: (userId, note) => engagement.notify(userId, note), getPolicy: () => superadminSettings.get(POLICY_KEY) });
  const activations = createActivations({ db, config, accounts, superadminSettings, ruleExceptions, ownerCenter, starBadge, analytics, consentServices, moderationAudit });

  const insights = createInsights({ db, accounts, ownerDelegations });
  const ownerActions = createOwnerActions({ db, accounts, ownerDelegations, insights, superadminSettings, sendEmail, logger, clock });
  return { ownerActions, insights, monetization, orders, agencySubscriptions, revenueSplit, referrals, referralJournal, publicationCredits, activations, social, alerts, discover, ruleExceptions, userCenter, requestsHub, featuredRequests, premiumRequests, starBadge, superadminSettings, consentServices, modules, db, whatsapp, crmWhatsapp, crm, moderationAudit, notificationBilling, accounts, listings, listingExpiry, properties, transactions, moderation, trust, engagement, imports, seo, payments, rights, reviews, notifier, geo, advertiserProfiles, analytics, stats, homepageSettings, siteHeader, homeForms, partners, places, ownerCenter, observatory, ownerDelegations, permissionGrants, advertiserCenter, advertiserApplications, campaignModeration, contactCentral, centralDesk, fileStorage };
}

export { createTwilioSender } from "../lib/sms.js";