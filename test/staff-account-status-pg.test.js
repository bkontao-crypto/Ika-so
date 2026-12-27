// TASK-025 : vérifie les effets réels et le rollback PostgreSQL des sanctions de compte.
// Base jetable uniquement : DATABASE_URL_TEST doit pointer vers une base dont le nom contient « test ».
// Aucun appel HTTP externe, SMS, paiement ou accès à une base de production.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : intégration PostgreSQL des sanctions ignorée.";

function guard() {
  const name = new URL(url).pathname.replace(/^\/+/, "");
  assert.match(name, /test/i, `Base « ${name} » refusée : DATABASE_URL_TEST doit viser une base dont le nom contient « test ».`);
}

test("PostgreSQL : bannissement, audits et levée sont atomiques ; un échec d'audit annule tous les effets", { skip }, async () => {
  guard();
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");

  const admin = createDb(url);
  const name = `ika_test_sanctions_${process.pid}_${randomUUID().replace(/-/g, "").slice(0, 8)}`;
  const targetUrl = new URL(url);
  targetUrl.pathname = `/${name}`;
  const db = createDb(targetUrl.href);
  const actorId = `sanction-admin-${randomUUID()}`;
  const targetId = `sanction-user-${randomUUID()}`;
  const visibleListingId = `sanction-visible-${randomUUID()}`;
  const hiddenListingId = `sanction-hidden-${randomUUID()}`;
  const sessionHash = `sanction-session-${randomUUID()}`;
  const campaignId = `sanction-campaign-${randomUUID()}`;
  const orderId = `sanction-order-${randomUUID()}`;
  let created = false;

  try {
    await admin.query(`create database ${name}`);
    created = true;
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: targetUrl.href, BOOTSTRAP_ADMIN: "false" });
    const services = createServices({ db, config, sendSms: async () => ({}) });

    await db.query(
      "insert into ika_users (id, email, name, password_hash) values ($1, $2, $3, $4), ($5, $6, $7, $8)",
      [actorId, `${actorId}@example.test`, "Admin de test", "not-a-real-password-hash",
       targetId, `${targetId}@example.test`, "Compte cible de test", "not-a-real-password-hash"],
    );
    await db.query(
      "insert into ika_profiles (user_id, full_name, staff_role) values ($1, 'Admin de test', 'ADMIN'), ($2, 'Compte cible de test', 'USER')",
      [actorId, targetId],
    );
    await db.query(
      "insert into ika_commercial_orders (id, reference, user_id, status, country_code, currency, total_amount) values ($1, $2, $3, 'PAID', 'ML', 'XOF', 10000)",
      [orderId, `TEST-${randomUUID()}`, targetId],
    );
    await db.query(
      `insert into ika_campaigns (id, name, kind, status, created_by, starts_at, ends_at, sponsorship_order_id)
       values ($1, 'Campagne sponsorisée de test', 'SPONSORED', 'ACTIVE', $2, now(), now() + interval '5 days', $3)`,
      [campaignId, targetId, orderId],
    );
    await db.query(
      "insert into ika_sessions (token_hash, user_id, expires_at) values ($1, $2, now() + interval '1 day')",
      [sessionHash, targetId],
    );
    const listingValues = (id, visibility) => [
      id, targetId, `Annonce ${visibility}`, "Maison", "Vente", 25000000,
      "Hamdallaye", "100 m²", "Annonce de fixture pour test de sanction.",
      "https://example.test/fixture.jpg", "Compte cible de test", "", "USER", visibility,
    ];
    const listingSql = `insert into ika_listings
      (id, owner_id, title, category, transaction_type, price, neighborhood, surface_label,
       description, image_url, owner_name, owner_phone, owner_role, visibility, status, featured_until)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'PUBLISHED',now() + interval '5 days')`;
    await db.query(listingSql, listingValues(visibleListingId, "NORMAL"));
    await db.query(listingSql, listingValues(hiddenListingId, "HIDDEN"));

    // La défaillance intervient au dernier audit de la transaction, après les mutations métier.
    await db.query(`create function ika_test_fail_sanction_audit() returns trigger
      language plpgsql as $$
      begin
        if new.action = 'account_status' then
          raise exception 'forced sanction audit failure';
        end if;
        return new;
      end;
      $$`);
    await db.query(`create trigger ika_test_fail_sanction_audit_trigger
      before insert on ika_moderation_audit
      for each row execute function ika_test_fail_sanction_audit()`);

    await assert.rejects(
      services.moderation.setAccountStatus(actorId, targetId, "BANNED", "Échec contrôlé du test"),
      /forced sanction audit failure/,
    );

    const [afterRollbackProfile] = await db.query(
      "select account_status, status_reason from ika_profiles where user_id = $1", [targetId],
    );
    assert.deepEqual(afterRollbackProfile, { account_status: "ACTIVE", status_reason: null });
    const [afterRollbackListing] = await db.query(
      "select visibility, visibility_before_ban, featured_until is not null as featured from ika_listings where id = $1",
      [visibleListingId],
    );
    assert.deepEqual(afterRollbackListing, { visibility: "NORMAL", visibility_before_ban: null, featured: true });
    const [afterRollbackSession] = await db.query(
      "select count(*)::int as n from ika_sessions where token_hash = $1", [sessionHash],
    );
    assert.equal(afterRollbackSession.n, 1, "la session doit survivre au rollback");
    const [afterRollbackAudit] = await db.query(
      "select count(*)::int as n from ika_audit where actor_id = $1 and action = 'SANCTION'", [actorId],
    );
    assert.equal(afterRollbackAudit.n, 0, "l'audit métier doit être annulé avec le bannissement");
    const [afterRollbackModerationAudit] = await db.query(
      "select count(*)::int as n from ika_moderation_audit where actor_id = $1 and action = 'account_status'", [actorId],
    );
    assert.equal(afterRollbackModerationAudit.n, 0, "l'audit de modération en échec ne doit pas subsister");
    const [campaignAfterRollback] = await db.query(
      "select status, pause_reason, pause_started_at from ika_campaigns where id = $1", [campaignId],
    );
    assert.deepEqual(campaignAfterRollback, { status: "ACTIVE", pause_reason: "MANUAL", pause_started_at: null },
      "la pause publicitaire doit être annulée avec le rollback de la sanction");
    const [eventsAfterRollback] = await db.query(
      "select count(*)::int as n from ika_campaign_automation_events where campaign_id = $1", [campaignId],
    );
    assert.equal(eventsAfterRollback.n, 0, "l'événement de pause doit être annulé avec la sanction");

    await db.query("drop trigger ika_test_fail_sanction_audit_trigger on ika_moderation_audit");
    await db.query("drop function ika_test_fail_sanction_audit()");

    await services.moderation.setAccountStatus(actorId, targetId, "BANNED", "Bannissement de test");
    const [bannedProfile] = await db.query(
      "select account_status, status_reason from ika_profiles where user_id = $1", [targetId],
    );
    assert.deepEqual(bannedProfile, { account_status: "BANNED", status_reason: "Bannissement de test" });
    const [pausedCampaign] = await db.query(
      "select status, pause_reason, pause_started_at, ends_at from ika_campaigns where id = $1", [campaignId],
    );
    assert.equal(pausedCampaign.status, "PAUSED");
    assert.equal(pausedCampaign.pause_reason, "ACCOUNT_RESTRICTED");
    assert.ok(pausedCampaign.pause_started_at);
    const originalPausedEnd = new Date(pausedCampaign.ends_at);
    const [pausedEvent] = await db.query(
      "select count(*)::int as n from ika_campaign_automation_events where campaign_id = $1 and event = 'PAUSED_ACCOUNT_RESTRICTED'",
      [campaignId],
    );
    assert.equal(pausedEvent.n, 1);
    const [bannedListing] = await db.query(
      "select visibility, visibility_before_ban, featured_until is null as not_featured from ika_listings where id = $1",
      [visibleListingId],
    );
    assert.deepEqual(bannedListing, { visibility: "HIDDEN", visibility_before_ban: "NORMAL", not_featured: true });
    const [alreadyHiddenListing] = await db.query(
      "select visibility, visibility_before_ban from ika_listings where id = $1", [hiddenListingId],
    );
    assert.deepEqual(alreadyHiddenListing, { visibility: "HIDDEN", visibility_before_ban: null },
      "une annonce déjà masquée ne doit pas être réouverte par la levée");
    const [deletedSession] = await db.query(
      "select count(*)::int as n from ika_sessions where token_hash = $1", [sessionHash],
    );
    assert.equal(deletedSession.n, 0, "le bannissement ferme les sessions actives");
    const [businessAudit] = await db.query(
      "select count(*)::int as n from ika_audit where actor_id = $1 and action = 'SANCTION' and note like 'BANNED %'",
      [actorId],
    );
    assert.equal(businessAudit.n, 1);
    const [moderationAudit] = await db.query(
      "select count(*)::int as n from ika_moderation_audit where actor_id = $1 and action = 'account_status' and details->>'status' = 'BANNED'",
      [actorId],
    );
    assert.equal(moderationAudit.n, 1);

    await new Promise((resolve) => setTimeout(resolve, 25));
    await services.moderation.setAccountStatus(actorId, targetId, "ACTIVE", "Levée de test");
    const [resumedCampaign] = await db.query(
      "select status, pause_reason, pause_started_at, ends_at, paused_duration_ms from ika_campaigns where id = $1",
      [campaignId],
    );
    assert.equal(resumedCampaign.status, "ACTIVE");
    assert.equal(resumedCampaign.pause_reason, "MANUAL");
    assert.equal(resumedCampaign.pause_started_at, null);
    assert.ok(new Date(resumedCampaign.ends_at) > originalPausedEnd, "la date de fin doit récupérer la durée de sanction");
    assert.ok(resumedCampaign.paused_duration_ms > 0, "la durée de pause doit être cumulée");
    const [resumedEvent] = await db.query(
      "select count(*)::int as n from ika_campaign_automation_events where campaign_id = $1 and event = 'RESUMED_ACCOUNT_RESTORED'",
      [campaignId],
    );
    assert.equal(resumedEvent.n, 1);

    const [activeProfile] = await db.query(
      "select account_status, status_reason from ika_profiles where user_id = $1", [targetId],
    );
    assert.deepEqual(activeProfile, { account_status: "ACTIVE", status_reason: null });
    const [restoredListing] = await db.query(
      "select visibility, visibility_before_ban from ika_listings where id = $1", [visibleListingId],
    );
    assert.deepEqual(restoredListing, { visibility: "NORMAL", visibility_before_ban: null });
    const [stillHiddenListing] = await db.query(
      "select visibility, visibility_before_ban from ika_listings where id = $1", [hiddenListingId],
    );
    assert.deepEqual(stillHiddenListing, { visibility: "HIDDEN", visibility_before_ban: null });
    const [finalBusinessAudit] = await db.query(
      "select count(*)::int as n from ika_audit where actor_id = $1 and action = 'SANCTION'", [actorId],
    );
    assert.equal(finalBusinessAudit.n, 2, "bannissement et levée doivent chacun être journalisés");
    const [finalModerationAudit] = await db.query(
      "select count(*)::int as n from ika_moderation_audit where actor_id = $1 and action = 'account_status'", [actorId],
    );
    assert.equal(finalModerationAudit.n, 2, "les deux transitions doivent être auditées");

    // Une sanction temporaire arrivée à échéance suit le même mécanisme de reprise.
    await services.moderation.setAccountStatus(
      actorId, targetId, "RESTRICTED", "Sanction temporaire de test",
      new Date(Date.now() + 120_000).toISOString(),
    );
    await db.query("update ika_profiles set status_until = now() - interval '1 second' where user_id = $1", [targetId]);
    await services.accounts.ensureProfile(targetId);
    const [expiredSanctionCampaign] = await db.query(
      "select status, pause_reason, pause_started_at, paused_duration_ms from ika_campaigns where id = $1",
      [campaignId],
    );
    assert.equal(expiredSanctionCampaign.status, "ACTIVE");
    assert.equal(expiredSanctionCampaign.pause_reason, "MANUAL");
    assert.equal(expiredSanctionCampaign.pause_started_at, null);
    assert.ok(expiredSanctionCampaign.paused_duration_ms > resumedCampaign.paused_duration_ms);
    const [expiryEvent] = await db.query(
      "select count(*)::int as n from ika_campaign_automation_events where campaign_id = $1 and event = 'RESUMED_ACCOUNT_RESTORED'",
      [campaignId],
    );
    assert.equal(expiryEvent.n, 2, "la levée automatique à échéance doit être journalisée");
  } finally {
    await db.close();
    if (created) {
      for (let attempt = 0; ; attempt += 1) {
        try {
          await admin.query(`drop database if exists ${name}`);
          break;
        } catch (error) {
          if (attempt >= 50) throw error;
          await new Promise((resolve) => setTimeout(resolve, 200));
        }
      }
    }
    await admin.close();
  }
});