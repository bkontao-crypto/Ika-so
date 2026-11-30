// Reprise de l'historique des commissions d'apporteurs au journal (TASK-012 étape 4) : options de la commande, puis PostgreSQL réel. Aucun argent réel.
// Contrôle : simulation sans écriture ; refus si l'interrupteur est coupé ; une écriture par commission validée sans écriture, jamais pour les autres statuts ;
// lots successifs ; rejeu sans double écriture ; deux reprises simultanées ; trace d'audit ; journal toujours en ajout seul.
// ÉCRIT SANS AVOIR ÉTÉ EXÉCUTÉ par l'agent : à confirmer par la première exécution de `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { generateCode } from "../server/lib/referral-rules.js";
import { BACKFILL_AUDIT_ACTION, BACKFILL_CONFIRM_WORD, findMissing, parseBackfillArgs, runBackfill } from "../server/lib/referral-backfill.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Reprise des commissions : options de la commande (simulation par défaut, confirmation exigée)", () => {
  assert.deepEqual(parseBackfillArgs([]), { apply: false, confirm: "", limit: 200 });
  assert.deepEqual(parseBackfillArgs(["--limit=50"]), { apply: false, confirm: "", limit: 50 });
  assert.deepEqual(parseBackfillArgs(["--apply", `--confirm=${BACKFILL_CONFIRM_WORD}`]), { apply: true, confirm: BACKFILL_CONFIRM_WORD, limit: 200 });
  assert.throws(() => parseBackfillArgs(["--apply"]), /--confirm=REPRENDRE/);
  assert.throws(() => parseBackfillArgs(["--apply", "--confirm=OUI"]), /--confirm=REPRENDRE/);
  assert.throws(() => parseBackfillArgs([`--confirm=${BACKFILL_CONFIRM_WORD}`]), /--apply/);
  for (const bad of ["--limit=0", "--limit=1001", "--limit=abc", "--limit=2.5"]) assert.throws(() => parseBackfillArgs([bad]), /--limit/, bad);
  assert.throws(() => parseBackfillArgs(["--tout"]), /Option inconnue/);
});

test("Reprise des commissions : une écriture par commission validée sans écriture, rejouable, simultanéité sûre", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const { createReferralJournal } = await import("../server/services/referral-journal.js");
  const name = `ika_test_backfill_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-reprise-commissions" });
    const app = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const register = async (who) => {
      const r = await fetch(`${base}/auth/register`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" }) });
      assert.equal(r.status, 201, await r.text());
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return row.id;
    };
    const alice = await register("alice"); // apporteuse (aussi auteur du réglage de l'interrupteur)
    const prospects = [];
    for (let i = 1; i <= 6; i += 1) prospects.push(await register(`prospect${i}`));
    const A = "rpa_essai_A";
    await db.query(
      `insert into ika_referral_partners (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
       values ($1,$2,$3,'Apporteuse A','+22370000001','ML','Bamako','','Essai','',1)`, [A, alice, generateCode()]);
    await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [A]);
    const commission = async (n, amount, status, { sourceType = "ADVERTISER_APPLICATION", sourceId = `src_${n}` } = {}) => {
      const id = `rco_bf_${n}`;
      await db.query(
        `insert into ika_referral_commissions (id, partner_id, activity, prospect_user_id, source_type, source_id, amount, currency, rate_snapshot, status)
         values ($1,$2,$3,$4,$5,$6,$7,'XOF','{}',$8)`,
        [id, A, sourceType === "ORDER" ? "AGENCY_CLIENT" : "OWNER_REFERRED", prospects[n - 1], sourceType, sourceId, amount, status]);
      return id;
    };
    const entriesOf = (id) => db.query(
      "select amount::int as amount, referral_seq as seq, beneficiary, origin, entry_type, author, order_id, justification from ika_financial_entries where referral_commission_id = $1 order by referral_seq", [id]);
    const countAll = async () => (await db.query("select count(*)::int as n from ika_financial_entries"))[0].n;
    const audits = async () => db.query("select actor_id, note from ika_audit where action = $1", [BACKFILL_AUDIT_ACTION]);
    const journal = createReferralJournal({ db });

    const c1 = await commission(1, 2500, "VALIDATED");
    const c2 = await commission(2, 5000, "VALIDATED", { sourceType: "ORDER", sourceId: "ord_bf_2" });
    const c3 = await commission(3, 1200, "VALIDATED");
    const c4 = await commission(4, 900, "PENDING");
    const c5 = await commission(5, 400, "BLOCKED");

    // 1. Interrupteur coupé (par défaut) : la simulation voit les trois validées, la reprise est refusée, rien n'est écrit ni tracé.
    let found = await findMissing(db);
    assert.deepEqual(found.candidates.map((c) => c.id), [c1, c2, c3]);
    assert.deepEqual(found.totalsByCurrency, [{ currency: "XOF", count: 3, total: "8700" }]);
    assert.equal(found.totalCount, 3);
    await assert.rejects(runBackfill(db, journal), /coupé/);
    assert.equal(await countAll(), 0);
    assert.equal((await audits()).length, 0);

    // 2. Interrupteur ouvert ; c3 reçoit son écriture par la validation normale : elle sort de la liste. La simulation n'écrit rien.
    await db.query("insert into ika_superadmin_settings (key, value, updated_by) values ('referral_journal', $1, $2)", [JSON.stringify({ enabled: true }), alice]);
    assert.equal(await db.transaction((tx) => journal.sync(tx, c3, { actorId: alice })).then((e) => e.amount), 1200);
    found = await findMissing(db);
    assert.deepEqual(found.candidates.map((c) => c.id), [c1, c2]);
    assert.deepEqual(found.totalsByCurrency, [{ currency: "XOF", count: 2, total: "7500" }]);
    assert.equal(await countAll(), 1, "la simulation ne modifie rien");

    // 3. Premier lot d'une seule commission, puis le reste : une écriture positive, rang 1, bénéficiaire = partenaire, origine REFERRAL.
    let done = await runBackfill(db, journal, { limit: 1 });
    assert.deepEqual([done.written.length, done.skipped.length, done.failed.length, done.remaining], [1, 0, 0, 1]);
    assert.equal(done.written[0].commissionId, c1);
    assert.equal((await entriesOf(c1)).length, 1);
    assert.equal((await entriesOf(c2)).length, 0, "deuxième lot pas encore passé");
    done = await runBackfill(db, journal, { limit: 200 });
    assert.deepEqual([done.written.length, done.skipped.length, done.failed.length, done.remaining], [1, 0, 0, 0]);
    const e1 = await entriesOf(c1); const e2 = await entriesOf(c2);
    assert.deepEqual([e1[0].amount, e1[0].seq, e1[0].beneficiary, e1[0].origin, e1[0].entry_type, e1[0].author], [2500, 1, A, "REFERRAL", "PARTNER_COMMISSION", "system"]);
    assert.deepEqual([e2[0].amount, e2[0].seq, e2[0].order_id], [5000, 1, "ord_bf_2"]);
    assert.match(e1[0].justification, /Reprise de l'historique/);

    // 4. Rejeu : plus rien à reprendre, aucune double écriture ; les autres statuts n'ont jamais d'écriture.
    assert.equal((await findMissing(db)).totalCount, 0);
    done = await runBackfill(db, journal);
    assert.deepEqual([done.written.length, done.skipped.length, done.failed.length, done.remaining], [0, 0, 0, 0]);
    assert.equal(await db.transaction((tx) => journal.sync(tx, c1)), null);
    assert.equal(await countAll(), 3);
    assert.equal((await entriesOf(c3)).length, 1);
    assert.equal((await entriesOf(c4)).length + (await entriesOf(c5)).length, 0);
    const [{ total }] = await db.query("select sum(amount)::int as total from ika_financial_entries where beneficiary = $1 and origin = 'REFERRAL'", [A]);
    assert.equal(total, 8700);

    // 5. Deux reprises simultanées sur une nouvelle commission validée : une seule écriture, aucun échec.
    const c6 = await commission(6, 300, "VALIDATED");
    const both = await Promise.all([runBackfill(db, journal), runBackfill(db, journal)]);
    assert.equal(both.reduce((s, r) => s + r.written.length, 0), 1);
    assert.equal(both.reduce((s, r) => s + r.failed.length, 0), 0);
    assert.deepEqual((await entriesOf(c6)).map((e) => [e.amount, e.seq]), [[300, 1]]);

    // 6. Trace d'audit : une ligne par exécution réelle (1 + 1 + 1 + 2), jamais pour la simulation ni pour le refus.
    const trail = await audits();
    assert.equal(trail.length, 5);
    assert.ok(trail.every((a) => a.actor_id === "cli"));

    // 7. Le journal reste en ajout seul.
    await assert.rejects(db.query("update ika_financial_entries set amount = 1 where referral_commission_id = $1", [c1]), /ajout seul/);
    await assert.rejects(db.query("delete from ika_financial_entries where referral_commission_id = $1", [c1]), /ajout seul/);
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    for (let essai = 0; ; essai += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; } catch (error) {
        if (essai >= 50) throw error;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    await admin.close();
  }
});
