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
