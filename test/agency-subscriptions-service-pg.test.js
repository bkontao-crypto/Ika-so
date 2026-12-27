// TASK-016 : intégration PostgreSQL du catalogue, de la commande mensuelle et du cycle d'abonnement agence.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL TASK-016 ignoré.";

test("TASK-016 : achat agence, prix mensuel × mois, avantages figés et transitions J-7/grâce/suspension", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_task016_service_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const config = getConfig({
      NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true",
      PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "task016-service-test",
    });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const register = (who) => services.accounts.register({
      name: `Essai ${who}`, email: `${who}@task016.test`, password: "MotDePasse-Test-1",
      acceptTerms: true, dataConsent: "essential",
    });
    const { user: staff } = await register("superadmin");
    const { user: agency } = await register("agence");
    // TASK-019 : la catégorie Agence vient du type réel du compte (account_type), plus du seul libellé affiché.
    await db.query("update ika_profiles set display_role = 'Agence immobilière', account_type = 'AGENCY' where user_id = $1", [agency.id]);

    await services.monetization.setGlobal(staff.id, { enabled: true, confirm: true });
    await services.monetization.setModule(staff.id, "SUBSCRIPTIONS", { enabled: true, confirm: true });
    await services.monetization.setCategory(staff.id, "SUBSCRIPTIONS", "AGENCY", { enabled: true, confirm: true });
    await services.monetization.setCountry(staff.id, "SUBSCRIPTIONS", "ML", { enabled: true, confirm: true });
    await assert.rejects(services.agencySubscriptions.availablePlans(agency.id), (error) => error.status === 403, "déclaration seule : accès professionnel refusé");
    await db.query("insert into ika_advertiser_applications (id, user_id, type, status, display_role_requested, data) values ($1, $2, $3, $4, $5, $6::jsonb)", ["app_task016_agency_approved", agency.id, "AGENCE", "APPROVED", "Agence immobilière", "{}"]);
    await db.query("update ika_profiles set agency_verified_at = now(), agency_name = $2 where user_id = $1", [agency.id, "Agence Test"]);

    // Les avantages progressifs se configurent du niveau le plus élevé vers le plus bas.
    await services.agencySubscriptions.updatePlan(staff.id, "ENTREPRISE", {
      benefits: { listingCap: 15 }, active: true, confirm: true,
    });
    await services.agencySubscriptions.updatePlan(staff.id, "PROFESSIONNELLE", {
      benefits: { listingCap: 10 }, active: true, confirm: true,
    });
    await services.agencySubscriptions.updatePlan(staff.id, "STANDARD", {
      benefits: { listingCap: 5 }, active: true, confirm: true,
    });

    assert.deepEqual(await services.agencySubscriptions.availablePlans(agency.id), [],
      "les formules payantes doivent rester masquées lorsque le paiement en ligne est fermé");
    await services.superadminSettings.set(staff.id, "payments_policy", { onlineEnabled: true });
    const plans = await services.agencySubscriptions.availablePlans(agency.id);
    assert.deepEqual(plans.map((p) => p.code), ["STANDARD", "PROFESSIONNELLE", "ENTREPRISE"]);
    assert.equal(plans[0].monthlyAmount, 5000);
    assert.deepEqual(plans[0].durationsMonths, [1, 3, 6, 12]);

    await assert.rejects(
      services.agencySubscriptions.createOrder(agency.id, { planCode: "STANDARD", months: 2, termsVersion: 1 }),
      (error) => error.status === 400,
    );
    const order = await services.agencySubscriptions.createOrder(agency.id, {
      planCode: "STANDARD", months: 3, termsVersion: 1,
    });
    assert.equal(order.total, 15000);
    assert.equal(order.items[0].durationMonths, 3);
    assert.equal(order.items[0].lineAmount, 15000);

    const [storedOrder] = await db.query("select * from ika_commercial_orders where id = $1", [order.id]);
    const items = await db.query("select * from ika_order_items where order_id = $1", [order.id]);
    const activator = services.orders.activators.get("SUBSCRIPTIONS");
    await db.transaction((tx) => activator.activate(tx, storedOrder, items));

    const mine = await services.agencySubscriptions.mine(agency.id);
    assert.equal(mine.current.status, "ACTIVE");
    assert.equal(mine.current.planCode, "STANDARD");
    assert.deepEqual(mine.current.benefits, { listingCap: 5 });
    assert.equal((await services.agencySubscriptions.benefitsFor(agency.id)).listingCap, 5);
    await assert.rejects(
      services.agencySubscriptions.createOrder(agency.id, { planCode: "ENTREPRISE", months: 1, termsVersion: 1 }),
      (error) => error.status === 409 && /interdit jusqu'à l'expiration/.test(error.message),
      "une formule différente ne doit pas être achetable avant l'expiration",
    );

    // Dès l'échéance contractuelle atteinte, le changement devient possible, même pendant la grâce.
    await db.query(
      "update ika_agency_subscriptions set starts_at = now() - interval '1 month', ends_at = now() - interval '1 second', grace_ends_at = now() + interval '2 days' where agency_user_id = $1",
      [agency.id],
    );
    const afterExpiryOrder = await services.agencySubscriptions.createOrder(agency.id, {
      planCode: "ENTREPRISE", months: 1, termsVersion: 1,
    });
    assert.equal(afterExpiryOrder.total, 30000); // tarif mensuel Entreprise : 30 000 FCFA

    // Une modification ultérieure du catalogue ne réécrit pas les avantages déjà achetés.
    await services.agencySubscriptions.updatePlan(staff.id, "STANDARD", {
      benefits: { listingCap: 8 }, active: true, confirm: true,
    });
    assert.equal((await services.agencySubscriptions.benefitsFor(agency.id)).listingCap, 5);

    // Sponsoring : achat d'une campagne, validation Superadmin puis rotation réelle par impressions.
    await services.monetization.setModule(staff.id, "SPONSORED", { enabled: true, confirm: true });
    await services.monetization.setCategory(staff.id, "SPONSORED", "AGENCY", { enabled: true, confirm: true });
    await services.monetization.setCountry(staff.id, "SPONSORED", "ML", { enabled: true, confirm: true });
    await services.monetization.setProductActive(staff.id, "SPONSOR_CAMPAIGN_7D", { active: true, confirm: true });
    const campaignIds = [];
    const approveCampaignForSponsoring = async (campaignId) => {
      const [caseRow] = await db.query(
        `insert into ika_campaign_moderation_cases
          (campaign_id, revision, status, submitted_by, reviewer_id, review_started_at, decision, decision_reason, decided_at)
         values ($1, 1, 'APPROVED', $2, $3, now(), 'APPROVED', 'Approbation de test', now()) returning id`,
        [campaignId, agency.id, staff.id],
      );
      await db.query(
        "insert into ika_campaign_moderation_events (case_id, actor_id, event_type, reason) values ($1, $2, 'APPROVED', 'Approbation de test')",
        [caseRow.id, staff.id],
      );
    };
    const addListingForSponsoring = async (id, expiresAt) => db.query(
      `insert into ika_listings
         (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label,
          description, image_url, owner_name, owner_phone, owner_role, status, expires_at)
       values ($1, $2, 'Maison test sponsoring', 'Maison', 'Vente', 1000000, 'ACI 2000',
          '200 m²', 'Annonce de test', '/media/test.jpg', 'Agence test', '76000000',
          'Propriétaire', 'PUBLISHED', $3)`,
      [id, agency.id, expiresAt],
    );

    // Une annonce déjà expirée ne peut ni créer une campagne, ni recevoir une commande.
    const expiredBeforeCampaign = new Date(Date.now() - 60_000);
    await addListingForSponsoring("listing_expired_create", expiredBeforeCampaign);
    await assert.rejects(
      services.agencySubscriptions.createCampaign(agency.id, {
        name: "Campagne annonce expirée", placement: "HOMEPAGE", listingId: "listing_expired_create",
      }),
      (error) => error.status === 400 && /annonce liée est expirée/.test(error.message),
    );

    const expiresSoon = new Date(Date.now() + 60 * 60 * 1000);
    await addListingForSponsoring("listing_unapproved_order", expiresSoon);
    const unapprovedCampaign = await services.agencySubscriptions.createCampaign(agency.id, {
      name: "Campagne en attente de modération", placement: "HOMEPAGE", listingId: "listing_unapproved_order",
    });
    await assert.rejects(
      services.agencySubscriptions.createSponsorshipOrder(agency.id, {
        campaignId: unapprovedCampaign.id, durationDays: 7, termsVersion: 1, acceptTerms: true,
      }),
      (error) => error.status === 409 && /approuvée/.test(error.message),
    );
    await addListingForSponsoring("listing_expired_order", expiresSoon);
    const expiredBeforeOrder = await services.agencySubscriptions.createCampaign(agency.id, {
      name: "Campagne expirée avant commande", placement: "HOMEPAGE", listingId: "listing_expired_order",
    });
    await db.query("update ika_listings set expires_at = $2 where id = $1", [
      "listing_expired_order", new Date(Date.now() - 60_000),
    ]);
    await assert.rejects(
      services.agencySubscriptions.createSponsorshipOrder(agency.id, {
        campaignId: expiredBeforeOrder.id, durationDays: 7, termsVersion: 1,
      }),
      (error) => error.status === 400 && /annonce liée est expirée/.test(error.message),
    );

    // Une expiration intervenue après la commande est recontrôlée avant l'initialisation du paiement.
    await addListingForSponsoring("listing_expired_pay", expiresSoon);
    const expiredBeforePay = await services.agencySubscriptions.createCampaign(agency.id, {
      name: "Campagne expirée avant paiement", placement: "HOMEPAGE", listingId: "listing_expired_pay",
    });
    await approveCampaignForSponsoring(expiredBeforePay.id);
    const orderForExpiredListing = await services.agencySubscriptions.createSponsorshipOrder(agency.id, {
      campaignId: expiredBeforePay.id, durationDays: 7, termsVersion: 1, acceptTerms: true,
    });
    await db.query("update ika_listings set expires_at = $2 where id = $1", [
      "listing_expired_pay", new Date(Date.now() - 60_000),
    ]);
    await assert.rejects(
      services.orders.pay(agency.id, orderForExpiredListing.id),
      (error) => error.status === 400 && /annonce liée est expirée/.test(error.message),
    );
    const activateLinkedCampaign = async (listingId, campaignName) => {
      const campaign = await services.agencySubscriptions.createCampaign(agency.id, {
        name: campaignName, placement: "HOMEPAGE", listingId,
      });
      await approveCampaignForSponsoring(campaign.id);
      const sponsorOrder = await services.agencySubscriptions.createSponsorshipOrder(agency.id, {
        campaignId: campaign.id, durationDays: 7, termsVersion: 1, acceptTerms: true,
      });
      await services.orders.transition(sponsorOrder.id, "PAID", null, "Paiement de test confirmé");
      const [orderRow] = await db.query("select * from ika_commercial_orders where id = $1", [sponsorOrder.id]);
      const orderItems = await db.query("select * from ika_order_items where order_id = $1", [sponsorOrder.id]);
      await db.transaction((tx) => services.orders.activators.get("SPONSORED").activate(tx, orderRow, orderItems));
      await services.orders.transition(sponsorOrder.id, "ACTIVATED", null, "Activation de test");
      await services.stats.setCampaignStatus(staff.id, campaign.id, "ACTIVE");
      return campaign.id;
    };

    // Expiration : pause automatique, gel du temps puis reprise après renouvellement.
    await addListingForSponsoring("listing_auto_pause_expiry", expiresSoon);
    const autoExpiryCampaign = await activateLinkedCampaign("listing_auto_pause_expiry", "Campagne pause expiration");
    const [autoExpiryBefore] = await db.query("select ends_at from ika_campaigns where id = $1", [autoExpiryCampaign]);
    await db.query(
      "update ika_listings set status = 'EXPIRED', expires_at = now() - interval '1 minute' where id = $1",
      ["listing_auto_pause_expiry"],
    );
    await services.listingExpiry.runDue();
    const [autoPaused] = await db.query(
      "select status, pause_reason, pause_started_at from ika_campaigns where id = $1",
      [autoExpiryCampaign],
    );
    assert.equal(autoPaused.status, "PAUSED");
    assert.equal(autoPaused.pause_reason, "LISTING_EXPIRED");
    assert.ok(autoPaused.pause_started_at);
    await db.query(
      "update ika_campaigns set pause_started_at = clock_timestamp() - interval '2 hours' where id = $1",
      [autoExpiryCampaign],
    );
    await db.query(
      "update ika_listings set status = 'PUBLISHED', visibility = 'NORMAL', expires_at = now() + interval '10 days' where id = $1",
      ["listing_auto_pause_expiry"],
    );
    await services.listingExpiry.runDue();
    const [autoResumed] = await db.query(
      "select status, pause_reason, pause_started_at, ends_at, paused_duration_ms from ika_campaigns where id = $1",
      [autoExpiryCampaign],
    );
    assert.equal(autoResumed.status, "ACTIVE");
    assert.equal(autoResumed.pause_reason, "MANUAL");
    assert.equal(autoResumed.pause_started_at, null);
    assert.ok(new Date(autoResumed.ends_at).getTime() - new Date(autoExpiryBefore.ends_at).getTime() >= 2 * 60 * 60 * 1000 - 1000);
    assert.ok(Number(autoResumed.paused_duration_ms) >= 2 * 60 * 60 * 1000);
    const autoEvents = await db.query(
      "select event from ika_campaign_automation_events where campaign_id = $1 order by created_at",
      [autoExpiryCampaign],
    );
    assert.deepEqual(autoEvents.map((row) => row.event), ["PAUSED_LISTING_EXPIRED", "RESUMED_LISTING_RESTORED"]);

    // Modération : aucune reprise tant que l'annonce reste masquée ; reprise automatique après rétablissement publiable.
    await addListingForSponsoring("listing_auto_pause_review", expiresSoon);
    const reviewCampaign = await activateLinkedCampaign("listing_auto_pause_review", "Campagne contrôle modération");
    const [reviewBefore] = await db.query("select ends_at from ika_campaigns where id = $1", [reviewCampaign]);
    await db.query("update ika_listings set visibility = 'HIDDEN' where id = $1", ["listing_auto_pause_review"]);
    await services.listingExpiry.runDue();
    const [reviewPaused] = await db.query(
      "select status, pause_reason, pause_started_at from ika_campaigns where id = $1",
      [reviewCampaign],
    );
    assert.equal(reviewPaused.status, "PAUSED");
    assert.equal(reviewPaused.pause_reason, "LISTING_REVIEW");
    assert.ok(reviewPaused.pause_started_at);
    await db.query(
      "update ika_campaigns set pause_started_at = clock_timestamp() - interval '2 hours' where id = $1",
      [reviewCampaign],
    );
    await services.listingExpiry.runDue();
    const [stillReviewPaused] = await db.query("select status from ika_campaigns where id = $1", [reviewCampaign]);
    assert.equal(stillReviewPaused.status, "PAUSED", "une annonce toujours masquée ne doit jamais relancer sa campagne");
    await db.query(
      "update ika_listings set status = 'PUBLISHED', visibility = 'NORMAL', expires_at = now() + interval '10 days' where id = $1",
      ["listing_auto_pause_review"],
    );
    await services.listingExpiry.runDue();
    const [reviewResumed] = await db.query(
      "select status, pause_reason, pause_started_at, ends_at, paused_duration_ms from ika_campaigns where id = $1",
      [reviewCampaign],
    );
    assert.equal(reviewResumed.status, "ACTIVE", "la campagne doit reprendre sans action Superadmin");
    assert.equal(reviewResumed.pause_reason, "MANUAL");
    assert.equal(reviewResumed.pause_started_at, null);
    assert.ok(new Date(reviewResumed.ends_at).getTime() - new Date(reviewBefore.ends_at).getTime() >= 2 * 60 * 60 * 1000 - 1000);
    assert.ok(Number(reviewResumed.paused_duration_ms) >= 2 * 60 * 60 * 1000);
    const reviewEvents = await db.query(
      "select event from ika_campaign_automation_events where campaign_id = $1 order by created_at",
      [reviewCampaign],
    );
    assert.deepEqual(reviewEvents.map((row) => row.event), ["PAUSED_LISTING_REVIEW", "RESUMED_LISTING_RESTORED"]);

    for (let n = 1; n <= 4; n += 1) {
      const campaign = await services.agencySubscriptions.createCampaign(agency.id, {
        name: `Campagne test ${n}`, placement: "HOMEPAGE",
        imageUrl: `/media/test-campaign-${n}.jpg`, linkUrl: `https://example.com/campaign-${n}`,
        content: "Campagne de test pour la rotation équitable.",
      });
      campaignIds.push(campaign.id);
      await approveCampaignForSponsoring(campaign.id);
      const sponsorOrder = await services.agencySubscriptions.createSponsorshipOrder(agency.id, {
        campaignId: campaign.id, durationDays: 7, termsVersion: 1, acceptTerms: true,
      });
      assert.equal(sponsorOrder.total, 2000);
      await services.orders.transition(sponsorOrder.id, "PAID", null, "Paiement de test confirmé");
      const [sponsorRow] = await db.query("select * from ika_commercial_orders where id = $1", [sponsorOrder.id]);
      const sponsorItems = await db.query("select * from ika_order_items where order_id = $1", [sponsorOrder.id]);
      await db.transaction((tx) => services.orders.activators.get("SPONSORED").activate(tx, sponsorRow, sponsorItems));
      await services.orders.transition(sponsorOrder.id, "ACTIVATED", null, "Activation de test");
      assert.equal((await db.query("select status from ika_campaigns where id = $1", [campaign.id]))[0].status, "ACTIVE",
        "une campagne approuvée passe en diffusion automatiquement après confirmation du paiement");
    }
    // Pause sponsoring : le temps payé est gelé puis ajouté à la date de fin lors de la reprise.
    const pauseTarget = campaignIds[0];
    const [beforePause] = await db.query("select ends_at from ika_campaigns where id = $1", [pauseTarget]);
    await services.stats.setCampaignStatus(staff.id, pauseTarget, "PAUSED");
    const [pausedCampaign] = await db.query(
      "select status, pause_started_at from ika_campaigns where id = $1",
      [pauseTarget],
    );
    assert.equal(pausedCampaign.status, "PAUSED");
    assert.ok(pausedCampaign.pause_started_at, "le début de pause doit être enregistré");
    await services.stats.setCampaignStatus(staff.id, pauseTarget, "PAUSED");
    const [stillPaused] = await db.query("select pause_started_at from ika_campaigns where id = $1", [pauseTarget]);
    assert.equal(new Date(stillPaused.pause_started_at).getTime(), new Date(pausedCampaign.pause_started_at).getTime(),
      "un double appel de pause ne doit pas réinitialiser l'horodatage");
    const whilePaused = await services.stats.publicSponsored({ placement: "HOMEPAGE" });
    assert.ok(!whilePaused.some((campaign) => campaign.id === pauseTarget), "une campagne en pause ne doit pas être diffusée");

    // Simule deux heures écoulées sans temporisation du test ; la date contractuelle doit être prolongée de la même durée.
    await db.query(
      "update ika_campaigns set pause_started_at = clock_timestamp() - interval '2 hours' where id = $1",
      [pauseTarget],
    );
    await assert.rejects(
      services.stats.updateCampaign(staff.id, pauseTarget, { endsAt: new Date(new Date(beforePause.ends_at).getTime() + 86400000).toISOString() }),
      (error) => error.status === 400 && /période.*gérée automatiquement|workflow de modération/.test(error.message),
      "l'administration ne doit pas pouvoir modifier la durée contractuelle payée",
    );
    await db.query("update ika_campaigns set pause_started_at = null where id = $1", [pauseTarget]);
    await assert.rejects(
      services.stats.setCampaignStatus(staff.id, pauseTarget, "ACTIVE"),
      (error) => error.status === 400 && /déjà en pause avant/.test(error.message),
      "une ancienne pause sans horodatage doit être bloquée pour examen manuel",
    );
    await db.query(
      "update ika_campaigns set pause_started_at = clock_timestamp() - interval '2 hours' where id = $1",
      [pauseTarget],
    );
    await services.stats.setCampaignStatus(staff.id, pauseTarget, "ACTIVE");
    const [afterResume] = await db.query(
      "select status, ends_at, pause_started_at, paused_duration_ms from ika_campaigns where id = $1",
      [pauseTarget],
    );
    assert.equal(afterResume.status, "ACTIVE");
    assert.equal(afterResume.pause_started_at, null);
    const extensionMs = new Date(afterResume.ends_at).getTime() - new Date(beforePause.ends_at).getTime();
    assert.ok(extensionMs >= 2 * 60 * 60 * 1000 && extensionMs < 2 * 60 * 60 * 1000 + 10000,
      "la date de fin doit être prolongée de la durée exacte de pause");
    assert.ok(Number(afterResume.paused_duration_ms) >= 2 * 60 * 60 * 1000);

    // Une deuxième pause doit s'ajouter à la première, sans écraser le cumul.
    await services.stats.setCampaignStatus(staff.id, pauseTarget, "PAUSED");
    await db.query(
      "update ika_campaigns set pause_started_at = clock_timestamp() - interval '30 minutes' where id = $1",
      [pauseTarget],
    );
    await services.stats.setCampaignStatus(staff.id, pauseTarget, "ACTIVE");
    const [afterSecondResume] = await db.query(
      "select ends_at, paused_duration_ms from ika_campaigns where id = $1",
      [pauseTarget],
    );
    const secondExtensionMs = new Date(afterSecondResume.ends_at).getTime() - new Date(afterResume.ends_at).getTime();
    assert.ok(secondExtensionMs >= 30 * 60 * 1000 && secondExtensionMs < 30 * 60 * 1000 + 10000);
    assert.ok(Number(afterSecondResume.paused_duration_ms) >= 150 * 60 * 1000);

    const firstDisplay = await services.stats.publicSponsored({ placement: "HOMEPAGE" });
    assert.equal(firstDisplay.length, 3);
    const secondDisplay = await services.stats.publicSponsored({ placement: "HOMEPAGE" });
    assert.equal(secondDisplay.length, 3);
    const impressionRows = await db.query(
      "select impressions_count from ika_campaigns where id = any($1::text[])",
      [campaignIds],
    );
    assert.equal(impressionRows.length, 4);
    assert.ok(impressionRows.every((row) => Number(row.impressions_count) >= 1), "les quatre campagnes doivent avoir reçu une impression après deux affichages");

    // Les transitions sont déduites des dates et inscrites dans le journal une seule fois.
    await db.query(
      "update ika_agency_subscriptions set ends_at = now() + interval '6 days', grace_ends_at = now() + interval '9 days', status = 'ACTIVE' where agency_user_id = $1",
      [agency.id],
    );
    await services.agencySubscriptions.runDue();
    assert.equal((await services.agencySubscriptions.mine(agency.id)).current.status, "EXPIRING");

    await db.query(
      "update ika_agency_subscriptions set starts_at = now() - interval '1 day', ends_at = now() - interval '1 minute', grace_ends_at = now() + interval '2 days', status = 'EXPIRING' where agency_user_id = $1",
      [agency.id],
    );
    await services.agencySubscriptions.runDue();
    assert.equal((await services.agencySubscriptions.mine(agency.id)).current.status, "GRACE");
    assert.equal((await services.agencySubscriptions.benefitsFor(agency.id)).listingCap, 5);

    await db.query(
      "update ika_agency_subscriptions set starts_at = now() - interval '5 days', ends_at = now() - interval '4 days', grace_ends_at = now() - interval '1 day', status = 'GRACE' where agency_user_id = $1",
      [agency.id],
    );
    await services.agencySubscriptions.runDue();
    assert.equal((await services.agencySubscriptions.mine(agency.id)).current.status, "SUSPENDED");
    assert.deepEqual(await services.agencySubscriptions.benefitsFor(agency.id), {});
    const [{ n: events }] = await db.query(
      "select count(*)::int as n from ika_agency_subscription_events where subscription_id = (select id from ika_agency_subscriptions where agency_user_id = $1)",
      [agency.id],
    );
    assert.equal(events, 4); // CREATED + avertissement J-7 + grâce + suspension
    // Une demande AGENCE plus récente en attente révoque immédiatement l'accès professionnel, même si une ancienne demande était approuvée.
    await db.query("update ika_advertiser_applications set status = 'PENDING' where id = $1", ["app_task016_agency_approved"]);
    await assert.rejects(services.agencySubscriptions.availablePlans(agency.id), (error) => error.status === 403);
    assert.deepEqual(await services.agencySubscriptions.benefitsFor(agency.id), {});
  } finally {
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      const force = attempt >= 50 ? " with (force)" : "";
      try { await admin.query(`drop database if exists ${name}${force}`); break; }
      catch (error) { if (attempt >= 55) throw error; await new Promise((resolve) => setTimeout(resolve, 100)); }
    }
    await admin.close();
  }
});
