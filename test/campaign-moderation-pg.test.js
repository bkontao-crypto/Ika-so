// TASK-050 : migration additive du cycle de modération publicitaire, sur une base PostgreSQL isolée.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL TASK-050 ignoré.";

test("TASK-050 : migration 135, cycle de revue, recours à 48 h, journal append-only et rollback protégé", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i, "la base de test doit porter un nom explicitement isolé");
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const name = `ika_test_task050_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});
    const [tables] = await db.query(
      "select to_regclass('ika_campaign_moderation_cases') as cases, to_regclass('ika_campaign_moderation_events') as events",
    );
    assert.ok(tables.cases);
    assert.ok(tables.events);

    const [migration] = await db.query(
      "select name from _migrations where name = '135_campaign_moderation_workflow.sql'",
    );
    assert.equal(migration?.name, "135_campaign_moderation_workflow.sql");

    const [indexes] = await db.query(
      "select count(*)::int as n from pg_indexes where schemaname = current_schema() and indexname in ('ika_campaign_moderation_cases_one_open_uq','ika_campaign_moderation_cases_review_queue_idx','ika_campaign_moderation_cases_appeal_due_idx','ika_campaign_moderation_cases_history_idx','ika_campaign_moderation_events_case_idx','ika_campaign_moderation_events_type_idx')",
    );
    assert.equal(indexes.n, 6);

    // Le rollback n'est autorisé que tant que le nouveau registre est vide.
    const rollback = await readFile(new URL("../scripts/rollback/135_campaign_moderation_workflow_down.sql", import.meta.url), "utf8");
    await db.query(rollback);
    const [removed] = await db.query(
      "select to_regclass('ika_campaign_moderation_cases') as cases, to_regclass('ika_campaign_moderation_events') as events",
    );
    assert.equal(removed.cases, null);
    assert.equal(removed.events, null);
    const [removedMigration] = await db.query(
      "select count(*)::int as n from _migrations where name = '135_campaign_moderation_workflow.sql'",
    );
    assert.equal(removedMigration.n, 0);

    // Le même fichier doit pouvoir être rejoué après son rollback sur schéma vide.
    await migrate(db, () => {});
    await migrate(db, () => {});
    const [campaignTables] = await db.query(
      "select to_regclass('ika_campaign_moderation_cases') as cases, to_regclass('ika_campaign_moderation_events') as events",
    );
    assert.ok(campaignTables.cases);
    assert.ok(campaignTables.events);

    await db.query(
      "insert into ika_campaigns (id, name, kind, status) values ('task050_sponsored', 'Campagne test TASK-050', 'SPONSORED', 'DRAFT'), ('task050_banner', 'Bannière test TASK-050', 'BANNER', 'DRAFT')",
    );
    const [created] = await db.query(
      "insert into ika_campaign_moderation_cases (campaign_id, revision, submitted_by) values ('task050_sponsored', 1, 'test-advertiser') returning id, status, appeal_due_at",
    );
    assert.equal(created.status, "SUBMITTED");
    assert.equal(created.appeal_due_at, null);

    // Un seul dossier actif par campagne, même en cas de double soumission.
    await assert.rejects(
      db.query("insert into ika_campaign_moderation_cases (campaign_id, revision, submitted_by) values ('task050_sponsored', 2, 'test-advertiser')"),
      /ika_campaign_moderation_cases_one_open_uq/,
    );

    // Le cycle de modération ne peut pas être attaché à une campagne non sponsorisée.
    await assert.rejects(
      db.query("insert into ika_campaign_moderation_cases (campaign_id, revision, submitted_by) values ('task050_banner', 1, 'test-advertiser')"),
      /SPONSORED/,
    );

    // L'entrée en revue impose l'identité du premier modérateur et son horodatage.
    await assert.rejects(
      db.query("update ika_campaign_moderation_cases set status = 'IN_REVIEW' where id = $1", [created.id]),
      /check/,
    );
    await db.query(
      "update ika_campaign_moderation_cases set status = 'IN_REVIEW', reviewer_id = 'moderator-a', review_started_at = now() where id = $1",
      [created.id],
    );

    // La décision initiale est un refus motivé avant l'ouverture du recours.
    await db.query(
      "update ika_campaign_moderation_cases set status = 'REJECTED', decision = 'REJECTED', decision_reason = 'Motif de refus de test', decided_at = now() where id = $1",
      [created.id],
    );

    // Un recours conserve le délai cible de 48 h et doit être traité par une autre personne.
    const [appealed] = await db.query(
      "update ika_campaign_moderation_cases set status = 'APPEALED', appeal_submitted_by = 'test-advertiser', appeal_submitted_at = now(), appeal_reason = 'Contestation de test', appeal_due_at = now() + interval '5 days' where id = $1 returning appeal_submitted_at, appeal_due_at",
      [created.id],
    );
    assert.equal(
      new Date(appealed.appeal_due_at).getTime() - new Date(appealed.appeal_submitted_at).getTime(),
      48 * 60 * 60 * 1000,
    );
    await assert.rejects(
      db.query("update ika_campaign_moderation_cases set appeal_reviewer_id = 'moderator-a' where id = $1", [created.id]),
      /check/,
    );
    await db.query(
      "update ika_campaign_moderation_cases set appeal_reviewer_id = 'moderator-b' where id = $1",
      [created.id],
    );
    await db.query(
      "update ika_campaign_moderation_cases set status = 'APPEAL_ACCEPTED', appeal_decision = 'ACCEPTED', appeal_decision_reason = 'Recours accepté en test', appeal_decided_at = now() where id = $1",
      [created.id],
    );

    const [event] = await db.query(
      "insert into ika_campaign_moderation_events (case_id, event_type, actor_id, reason) values ($1, 'SUBMITTED', 'test-advertiser', 'Soumission de test') returning id",
      [created.id],
    );
    assert.ok(event.id);
    await assert.rejects(
      db.query("update ika_campaign_moderation_events set reason = 'altéré' where id = $1", [event.id]),
      /append-only/,
    );
    await assert.rejects(
      db.query("delete from ika_campaign_moderation_events where id = $1", [event.id]),
      /append-only/,
    );
    await assert.rejects(
      db.query("truncate ika_campaign_moderation_events"),
      /append-only/,
    );

    // Intégration réelle du service : création de campagne, revue, recours et garde avant commande.
    await db.query(
      "insert into ika_users (id, email, name, password_hash) values ('task050_owner', 'task050_owner@example.test', 'Annonceur test', 'hash-test')",
    );
    await db.query(
      "insert into ika_profiles (user_id, full_name, staff_role, account_status) values ('task050_owner', 'Annonceur test', 'USER', 'ACTIVE')",
    );
    const { createCampaignModeration } = await import("../server/services/campaign-moderation.js");
    const service = createCampaignModeration({
      db,
      accounts: {
        ensureProfile: async () => ({ account_status: "ACTIVE", staff_role: "USER", phone_verified_at: new Date() }),
        requirePermission: async () => ({ staff_role: "MODERATOR" }),
      },
      orders: {
        createOrder: async (userId, input) => {
          const [product] = await db.query(
            "select country_code, currency, amount, module_code, terms_version from ika_commercial_products where code = $1",
            [input.productCode],
          );
          const id = "task050-order-" + input.productCode;
          await db.query(
            `insert into ika_commercial_orders
              (id, user_id, status, country_code, currency, total_amount, reference, module_code,
               terms_version, terms_accepted_at, target_type, target_id)
             values ($1, $2, 'PENDING', $3, $4, $5, $6, $7, $8, now(), $9, $10)`,
            [id, userId, product.country_code, product.currency, product.amount,
              "CMD-TASK050-" + input.productCode, product.module_code, product.terms_version,
              input.target.type, input.target.id],
          );
          return { id, userId, productCode: input.productCode, target: input.target };
        },
        get: async (id) => ({ id, status: "PENDING" }),
      },
      notify: async () => undefined,
    });
    const submission = await service.submit("task050_owner", {
      name: "Campagne intégration",
      objective: "Présenter un service",
      format: "BANNER",
      content: "Message publicitaire de test",
      imageUrl: "/media/task050-test.jpg",
      destination: { type: "EXTERNAL", value: "https://example.test/offre" },
      placement: "HOMEPAGE",
    });
    assert.equal(submission.status, "SUBMITTED");
    assert.equal(submission.campaignStatus, "DRAFT");
    await assert.rejects(
      service.createSponsorshipOrder("task050_owner", submission.campaignId, { durationDays: 7 }),
      /approuvée/,
      "aucune commande ne doit être créée avant l'approbation",
    );

    const { registerEconomyActivators } = await import("../server/services/economy-activators.js");
    const { createStats } = await import("../server/services/stats.js");
    const publicStats = createStats({ db, accounts: {} });
    const activators = new Map();
    registerEconomyActivators({
      orders: { registerActivator: (module, hooks) => activators.set(module, hooks) },
      payments: { featuredCap: async () => 5 },
    });
    const sponsored = activators.get("SPONSORED");
    const product = { code: "SPONSOR_CAMPAIGN_3D", durationDays: 3 };
    await assert.rejects(
      sponsored.validate(db, "task050_owner", { type: "campaign", id: submission.campaignId }, product),
      /approuvée/,
    );

    await service.startReview("moderator-a", submission.caseId);
    await service.decide("moderator-a", submission.caseId, { action: "REJECTED", reason: "Motif de refus de test." });
    await service.appeal("task050_owner", submission.caseId, "Je conteste cette décision.");
    const [appealRow] = await db.query(
      "select status, appeal_submitted_at, appeal_due_at from ika_campaign_moderation_cases where id = $1",
      [submission.caseId],
    );
    assert.equal(appealRow.status, "APPEALED");
    assert.equal(new Date(appealRow.appeal_due_at).getTime() - new Date(appealRow.appeal_submitted_at).getTime(), 48 * 60 * 60 * 1000);
    await db.query("update ika_campaign_moderation_cases set appeal_submitted_at = now() - interval '49 hours' where id = $1", [submission.caseId]);
    assert.equal(await service.escalateOverdueAppeals(), 1);
    const [escalated] = await db.query("select status from ika_campaign_moderation_cases where id = $1", [submission.caseId]);
    assert.equal(escalated.status, "ESCALATED");
    await assert.rejects(service.startReview("moderator-a", submission.caseId, "APPEAL"), /différent/);
    await service.startReview("moderator-b", submission.caseId, "APPEAL");
    await service.decideAppeal("moderator-b", submission.caseId, { action: "ACCEPTED", reason: "Le recours est fondé." });
    const [appealAccepted] = await db.query(
      "select status, decision, appeal_decision from ika_campaign_moderation_cases where id = $1",
      [submission.caseId],
    );
    assert.equal(appealAccepted.status, "APPEAL_ACCEPTED");
    assert.equal(appealAccepted.decision, "REJECTED", "la décision initiale reste historisée");
    assert.equal(appealAccepted.appeal_decision, "ACCEPTED");
    await sponsored.validate(db, "task050_owner", { type: "campaign", id: submission.campaignId }, product);

    // Une restriction intervenue après la soumission bloque l'achat et l'activation,
    // y compris si le paiement avait été initié avant le changement de statut.
    await db.query("update ika_profiles set account_status = 'RESTRICTED' where user_id = $1", ["task050_owner"]);
    await assert.rejects(
      sponsored.validate(db, "task050_owner", { type: "campaign", id: submission.campaignId }, product),
      /compte actif/,
    );
    await assert.rejects(
      sponsored.activate(db, { id: "order_restricted", user_id: "task050_owner", target_id: submission.campaignId }, [
        { product_code: "SPONSOR_CAMPAIGN_3D", duration_days: 3, quantity: 1 },
      ]),
      /compte annonceur n'est plus actif/,
    );
    await db.query("update ika_profiles set account_status = 'ACTIVE' where user_id = $1", ["task050_owner"]);

    // Une modification après approbation ouvre une nouvelle révision et rebloque les commandes jusqu'à la nouvelle décision.
    const revised = await service.resubmit("task050_owner", submission.campaignId, {
      name: "Campagne intégration révisée",
      content: "Message publicitaire corrigé",
      audience: { accountTypes: ["USER"] },
    });
    assert.equal(revised.revision, 2);
    assert.equal(revised.status, "SUBMITTED");
    const allCases = await service.listForStaff("moderator-c");
    assert.ok(allCases.some((row) => row.status === "APPEAL_ACCEPTED"), "la vue Tous doit inclure les dossiers dont le recours a été accepté");
    assert.ok(allCases.some((row) => row.status === "SUBMITTED"), "la vue Tous doit inclure les nouvelles soumissions");
    const appealAcceptedCases = await service.listForStaff("moderator-c", { status: "APPEAL_ACCEPTED" });
    assert.ok(appealAcceptedCases.length >= 1, "le filtre doit retrouver les dossiers dont le recours a été accepté");
    assert.ok(appealAcceptedCases.every((row) => row.status === "APPEAL_ACCEPTED"),
      "le filtre recours accepté doit utiliser exclusivement le statut réel stocké");
    const submittedCases = await service.listForStaff("moderator-c", { status: "SUBMITTED" });
    assert.ok(submittedCases.length >= 1, "le filtre doit retrouver les dossiers soumis");
    assert.ok(submittedCases.every((row) => row.status === "SUBMITTED"),
      "le filtre soumission doit isoler les dossiers réellement soumis");
    await assert.rejects(
      sponsored.validate(db, "task050_owner", { type: "campaign", id: submission.campaignId }, product),
      /approuvée/,
    );
    await service.startReview("moderator-c", revised.caseId);
    await service.decide("moderator-c", revised.caseId, { action: "APPROVED", reason: "" });
    await assert.rejects(
      sponsored.validate(db, "task050_owner", { type: "campaign", id: submission.campaignId }, product),
      /ciblage/,
    );

    // Parcours cible : approbation → commande tarifée par le catalogue → activation seulement par le hook paiement.
    await db.query("update ika_commercial_products set active = true where code = 'SPONSOR_CAMPAIGN_7D'");
    const paymentSubmission = await service.submit("task050_owner", {
      name: "Campagne à payer après approbation",
      objective: "Présenter une offre",
      format: "BANNER",
      content: "Campagne de paiement différé",
      imageUrl: "/media/task050-payment.jpg",
      destination: { type: "EXTERNAL", value: "https://example.test/paiement-differe" },
      placement: "HOMEPAGE",
    });
    await service.startReview("moderator-d", paymentSubmission.caseId);
    await service.decide("moderator-d", paymentSubmission.caseId, { action: "APPROVED" });
    await assert.rejects(
      service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, { durationDays: 7, termsVersion: 1 }),
      /conditions/,
      "l'acceptation des conditions est obligatoire pour une formule versionnée",
    );
    const order = await service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, {
      durationDays: 7, termsVersion: 1, acceptTerms: true,
    });
    assert.equal(order.productCode, "SPONSOR_CAMPAIGN_7D");
    assert.deepEqual(order.target, { type: "campaign", id: paymentSubmission.campaignId });
    await assert.rejects(
      service.resubmit("task050_owner", paymentSubmission.campaignId, {}),
      /paiement en attente/,
      "une révision créative ne doit pas invalider un paiement déjà initié",
    );
    const repeatedOrder = await service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, { durationDays: 3 });
    assert.equal(repeatedOrder.id, order.id, "une commande en attente existante doit être réutilisée");
    const beforePayment = await publicStats.publicSponsored({ placement: "HOMEPAGE" });
    assert.ok(!beforePayment.some((campaign) => campaign.id === paymentSubmission.campaignId),
      "une campagne approuvée mais non payée ne doit pas être diffusée");

    const activation = await sponsored.activate(db, {
      id: order.id, target_id: paymentSubmission.campaignId, user_id: "task050_owner",
    }, [{ product_code: "SPONSOR_CAMPAIGN_7D", duration_days: 7, quantity: 1 }]);
    assert.ok(activation.expiresAt);
    const [activatedCampaign] = await db.query(
      "select status, sponsorship_order_id, starts_at, ends_at from ika_campaigns where id = $1",
      [paymentSubmission.campaignId],
    );
    assert.equal(activatedCampaign.status, "ACTIVE");
    assert.equal(activatedCampaign.sponsorship_order_id, order.id);
    await db.query("update ika_commercial_orders set status = 'ACTIVATED' where id = $1", [order.id]);
    assert.ok(new Date(activatedCampaign.ends_at) > new Date(activatedCampaign.starts_at));
    assert.ok(Math.abs(
      new Date(activatedCampaign.ends_at).getTime() - new Date(activatedCampaign.starts_at).getTime() - 7 * 24 * 60 * 60 * 1000,
    ) < 5000, "la période payée doit commencer à la confirmation et durer exactement sept jours");
    const afterPayment = await publicStats.publicSponsored({ placement: "HOMEPAGE" });
    assert.ok(afterPayment.some((campaign) => campaign.id === paymentSubmission.campaignId),
      "une campagne ne devient publique qu'après activation payée");
    await db.query("update ika_campaigns set ends_at = now() - interval '1 second' where id = $1", [paymentSubmission.campaignId]);
    const afterExpiry = await publicStats.publicSponsored({ placement: "HOMEPAGE" });
    assert.ok(!afterExpiry.some((campaign) => campaign.id === paymentSubmission.campaignId),
      "la campagne cesse d'être diffusée dès que la période payée expire");
    const mineAfterExpiry = await service.listMine("task050_owner");
    const expiredRow = mineAfterExpiry.find((row) => row.campaign_id === paymentSubmission.campaignId);
    assert.equal(expiredRow?.campaign_status, "ENDED");
    assert.equal(expiredRow?.can_renew, true, "une campagne dont la période payée est échue expose la possibilité de renouvellement manuel");

    // Une campagne ne peut pas être prolongée avant l'échéance de sa période payée.
    await db.query("update ika_campaigns set ends_at = now() + interval '1 day' where id = $1", [paymentSubmission.campaignId]);
    await assert.rejects(
      service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, { durationDays: 3 }),
      /uniquement.*arrivée à échéance/i,
    );
    await assert.rejects(
      sponsored.validate(db, "task050_owner", { type: "campaign", id: paymentSubmission.campaignId }, { code: "SPONSOR_CAMPAIGN_3D", durationDays: 3 }),
      /après l'expiration/i,
    );

    // Le renouvellement reste bloqué si une nouvelle révision de modération est en attente.
    await db.query("update ika_campaigns set ends_at = now() - interval '1 second' where id = $1", [paymentSubmission.campaignId]);
    const [pendingRevision] = await db.query(
      "insert into ika_campaign_moderation_cases (campaign_id, revision, submitted_by) values ($1, 2, 'task050_owner') returning id",
      [paymentSubmission.campaignId],
    );
    await assert.rejects(
      service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, { durationDays: 3 }),
      /approuvée/i,
    );
    await service.startReview("moderator-e", pendingRevision.id);
    await service.decide("moderator-e", pendingRevision.id, { action: "APPROVED" });

    // La prolongation est une nouvelle commande manuelle, tarifée par le catalogue et payée séparément.
    await db.query("update ika_commercial_products set active = true where code = 'SPONSOR_CAMPAIGN_3D'");
    await sponsored.validate(db, "task050_owner", { type: "campaign", id: paymentSubmission.campaignId }, { code: "SPONSOR_CAMPAIGN_3D", durationDays: 3 });
    const renewalOrder = await service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, {
      durationDays: 3, termsVersion: 1, acceptTerms: true,
    });
    assert.equal(renewalOrder.productCode, "SPONSOR_CAMPAIGN_3D");
    assert.notEqual(renewalOrder.id, order.id, "la prolongation crée une nouvelle commande au lieu de réutiliser la commande historique");
    const repeatedRenewalOrder = await service.createSponsorshipOrder("task050_owner", paymentSubmission.campaignId, { durationDays: 7 });
    assert.equal(repeatedRenewalOrder.id, renewalOrder.id, "une commande de prolongation en attente est réutilisée, sans doublon");
    const renewalActivation = await sponsored.activate(db, {
      id: renewalOrder.id, target_id: paymentSubmission.campaignId, user_id: "task050_owner",
    }, [{ product_code: "SPONSOR_CAMPAIGN_3D", duration_days: 3, quantity: 1 }]);
    await db.query("update ika_commercial_orders set status = 'ACTIVATED' where id = $1", [renewalOrder.id]);
    assert.ok(renewalActivation.expiresAt);
    const [renewedCampaign] = await db.query(
      "select status, sponsorship_order_id, starts_at, ends_at from ika_campaigns where id = $1",
      [paymentSubmission.campaignId],
    );
    assert.equal(renewedCampaign.status, "ACTIVE");
    assert.equal(renewedCampaign.sponsorship_order_id, renewalOrder.id);
    assert.ok(new Date(renewedCampaign.starts_at) <= new Date());
    assert.ok(Math.abs(
      new Date(renewedCampaign.ends_at).getTime() - new Date(renewedCampaign.starts_at).getTime() - 3 * 24 * 60 * 60 * 1000,
    ) < 5000, "la nouvelle période commence à la confirmation du paiement et respecte la durée achetée");
    const afterRenewal = await service.listMine("task050_owner");
    const renewedRow = afterRenewal.find((row) => row.campaign_id === paymentSubmission.campaignId);
    assert.equal(renewedRow?.can_renew, false, "une campagne réactivée ne peut pas être renouvelée avant sa nouvelle échéance");
    assert.equal(renewedRow?.order_id, renewalOrder.id);
    await sponsored.deactivate(db, { id: order.id }, [{ product_code: "SPONSOR_CAMPAIGN_7D", duration_days: 7, quantity: 1 }]);
    const [stillRenewed] = await db.query(
      "select status, sponsorship_order_id from ika_campaigns where id = $1",
      [paymentSubmission.campaignId],
    );
    assert.equal(stillRenewed.status, "ACTIVE", "un remboursement tardif de l'ancienne commande ne doit pas couper la nouvelle période");
    assert.equal(stillRenewed.sponsorship_order_id, renewalOrder.id);

    // Le rollback doit refuser toute suppression dès qu'un historique métier existe.
    await assert.rejects(
      db.query(rollback),
      /Rollback 135 refusé/,
    );
    const verify = createDb(target.href);
    try {
      const [stillThere] = await verify.query(
        "select to_regclass('ika_campaign_moderation_cases') as cases, to_regclass('ika_campaign_moderation_events') as events",
      );
      assert.ok(stillThere.cases);
      assert.ok(stillThere.events);
    } finally {
      await verify.close();
    }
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
