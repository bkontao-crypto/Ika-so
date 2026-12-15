// TASK-025 : vérifie les effets réels et le rollback PostgreSQL des sanctions de compte.
// Base jetable uniquement : DATABASE_URL_TEST doit pointer vers une base dont le nom contient « test ».
// Aucun appel HTTP externe, SMS, paiement ou accès à une base de production.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : intégration PostgreSQL des sanctions ignorée.";

function guard() {
  const name = new URL(url).pathname.replace(/^\\//, "");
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

    await db.query("drop trigger ika_test_fail_sanction_audit_trigger on ika_moderation_audit");
    await db.query("drop function ika_test_fail_sanction_audit()");

    await services.moderation.setAccountStatus(actorId, targetId, "BANNED", "Bannissement de test");
    const [bannedProfile] = await db.query(
      "select account_status, status_reason from ika_profiles where user_id = $1", [targetId],
    );
    assert.deepEqual(bannedProfile, { account_status: "BANNED", status_reason: "Bannissement de test" });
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

    await services.moderation.setAccountStatus(actorId, targetId, "ACTIVE", "Levée de test");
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
