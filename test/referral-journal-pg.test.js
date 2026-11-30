// Commissions d'apporteurs au journal financier, lot 4 étape 2 (TASK-012, migration 108) : PostgreSQL + Express réels. Aucun argent réel.
// Contrôle : interrupteur coupé par défaut (aucune écriture), droits et confirmation ; validation = une écriture, rejeu sans double ;
// blocage = reprise négative liée ; revalidation ; reprise même interrupteur coupé ; garde-fous de la base (rang unique, signe) ;
// remboursement de commande ; deux validations simultanées ; portefeuille ; totaux du journal (à part) ; journal toujours en ajout seul.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { generateCode } from "../server/lib/referral-rules.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SW = "/staff/economy/referral/journal";

test("Commissions d'apporteurs au journal : interrupteur, unicité, reprises liées, remboursement, concurrence, totaux à part", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_refjournal_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-apporteurs-journal" });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const app = createApp({ services, config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const r = await fetch(base + path, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
      const type = r.headers.get("content-type") ?? "";
      return { status: r.status, body: type.includes("json") ? await r.json() : await r.text(), cookie: r.headers.get("set-cookie")?.split(";")[0] };
    };
    const ok = async (pending, status = 200) => { const r = await pending; assert.equal(r.status, status, JSON.stringify(r.body)); return r.body; };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron"); // premier compte : SUPERADMIN
    const alice = await register("alice"); // apporteuse
    const prospects = [];
    for (let i = 1; i <= 6; i += 1) prospects.push(await register(`prospect${i}`));

    const A = "rpa_essai_A";
    await db.query(
      `insert into ika_referral_partners (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
       values ($1,$2,$3,'Apporteuse A','+22370000001','ML','Bamako','','Essai','',1)`, [A, alice.id, generateCode()]);
    await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [A]);
    const commission = async (n, amount, { sourceType = "ADVERTISER_APPLICATION", sourceId = `src_${n}`, status = "PENDING" } = {}) => {
      const id = `rco_essai_${n}`;
      await db.query(
        `insert into ika_referral_commissions (id, partner_id, activity, prospect_user_id, source_type, source_id, amount, currency, rate_snapshot, status)
         values ($1,$2,$3,$4,$5,$6,$7,'XOF','{}',$8)`,
        [id, A, sourceType === "ORDER" ? "AGENCY_CLIENT" : "OWNER_REFERRED", prospects[n - 1].id, sourceType, sourceId, amount, status]);
      return id;
    };
    const decide = (id, to, note = "Décision d'essai") => call(boss.cookie, `/staff/economy/referral/commissions/${id}/decision`, "POST", { to, note });
    const entriesOf = (id) => db.query(
      "select id, amount::int as amount, referral_seq as seq, reverses_id, beneficiary, origin, entry_type, author, order_id from ika_financial_entries where referral_commission_id = $1 order by referral_seq", [id]);
    const countAll = async () => (await db.query("select count(*)::int as n from ika_financial_entries"))[0].n;

    // 1. Interrupteur : coupé par défaut, droits, confirmation exigée.
    assert.deepEqual(await ok(call(boss.cookie, SW)), { enabled: false });
    assert.equal((await call("", SW)).status, 401);
    assert.equal((await call(alice.cookie, SW)).status, 403);
    assert.equal((await call(alice.cookie, SW, "PUT", { enabled: true, confirm: true })).status, 403);
    assert.equal((await call(boss.cookie, SW, "PUT", { enabled: true })).status, 400, "confirmation requise");
    assert.equal((await call(boss.cookie, SW, "PUT", { enabled: "oui", confirm: true })).status, 400);
    assert.deepEqual(await ok(call(boss.cookie, SW)), { enabled: false });

    // 2. Interrupteur coupé : une validation n'écrit rien.
    const C1 = await commission(1, 2500);
    await ok(decide(C1, "VALIDATED"));
    assert.equal(await countAll(), 0, "aucune écriture sans action du Superadmin");

    // 3. Ouverture, puis validation : une écriture positive, rang 1, bénéficiaire = partenaire.
    assert.deepEqual(await ok(call(boss.cookie, SW, "PUT", { enabled: true, confirm: true })), { enabled: true });
    const audits = await db.query("select action, actor_id from ika_audit where action like 'REFERRAL_JOURNAL_%'");
    assert.deepEqual(audits.map((a) => [a.action, a.actor_id]), [["REFERRAL_JOURNAL_ENABLED", boss.id]], "ouverture tracée au journal d'audit");
    const C2 = await commission(2, 5000);
    await ok(decide(C2, "VALIDATED"));
    let e2 = await entriesOf(C2);
    assert.equal(e2.length, 1);
    assert.deepEqual([e2[0].amount, e2[0].seq, e2[0].reverses_id, e2[0].beneficiary, e2[0].origin, e2[0].entry_type, e2[0].author], [5000, 1, null, A, "REFERRAL", "PARTNER_COMMISSION", boss.id]);
    // Rejeu : aucune double écriture.
    assert.equal(await db.transaction((tx) => services.referralJournal.sync(tx, C2)), null);
    assert.equal((await entriesOf(C2)).length, 1);
    // Double clic : la seconde validation est refusée (VALIDATED → VALIDATED interdit), toujours une écriture.
    assert.equal((await decide(C2, "VALIDATED")).status, 409);
    assert.equal((await entriesOf(C2)).length, 1);

    // 4. Blocage : reprise négative liée ; revalidation : nouveau versement ; solde toujours 0 ou le montant.
    await ok(decide(C2, "BLOCKED", "Contrôle en cours"));
    e2 = await entriesOf(C2);
    assert.deepEqual(e2.map((e) => [e.amount, e.seq]), [[5000, 1], [-5000, 2]]);
    assert.equal(e2[1].reverses_id, e2[0].id);
    await ok(decide(C2, "VALIDATED"));
    e2 = await entriesOf(C2);
    assert.deepEqual(e2.map((e) => [e.amount, e.seq]), [[5000, 1], [-5000, 2], [5000, 3]]);

    // 5. Garde-fous de la base (migration 108), indépendants du code.
    const raw = (amount, seq, reversesId = null) => db.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at, referral_commission_id, referral_seq, reverses_id)
       values ('PARTNER_COMMISSION', $1, 'XOF', 'REFERRAL', $2, 'system', now(), $3, $4, $5)`, [amount, A, C2, seq, reversesId]);
    await assert.rejects(raw(5000, 3), (e) => e.code === "23505", "rang déjà pris : unicité");
    await assert.rejects(raw(5000, 4, e2[2].id), (e) => e.code === "23514", "rang pair positif refusé");
    await assert.rejects(raw(-5000, 5), (e) => e.code === "23514", "rang impair négatif refusé");
    await assert.rejects(raw(-5000, 4), (e) => e.code === "23514", "reprise sans lien refusée");
    await assert.rejects(db.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at, referral_commission_id, referral_seq)
       values ('PARTNER_COMMISSION', 10, 'XOF', 'SPLIT', $1, 'system', now(), $2, 9)`, [A, C2]), (e) => e.code === "23514", "origine autre que REFERRAL refusée");
    await assert.rejects(db.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at, referral_commission_id)
       values ('PARTNER_COMMISSION', 10, 'XOF', 'REFERRAL', $1, 'system', now(), $2)`, [A, C2]), (e) => e.code === "23514", "lien sans rang refusé");
    await assert.rejects(db.query("update ika_financial_entries set amount = 1 where referral_commission_id = $1", [C2]), /ajout seul/);
    await assert.rejects(db.query("delete from ika_financial_entries where referral_commission_id = $1", [C2]), /ajout seul/);

    // 6. Interrupteur coupé : aucune nouvelle validation écrite, mais une reprise reste écrite si la commission a un solde.
    await ok(call(boss.cookie, SW, "PUT", { enabled: false, confirm: true }));
    await ok(decide(C2, "BLOCKED", "Blocage après coupure"));
    assert.deepEqual((await entriesOf(C2)).map((e) => [e.amount, e.seq]), [[5000, 1], [-5000, 2], [5000, 3], [-5000, 4]]);
    const C3 = await commission(3, 700);
    await ok(decide(C3, "VALIDATED"));
    assert.equal((await entriesOf(C3)).length, 0);
    // C1 validée pendant la coupure puis bloquée interrupteur ouvert : rien à reprendre (jamais versée au solde).
    await ok(call(boss.cookie, SW, "PUT", { enabled: true, confirm: true }));
    await ok(decide(C1, "BLOCKED", "Blocage sans versement"));
    assert.equal((await entriesOf(C1)).length, 0);

    // 7. Remboursement d'une commande : la commission validée est bloquée et reprise, dans la même transaction.
    const C4 = await commission(4, 3000, { sourceType: "ORDER", sourceId: "ord_essai_4" });
    await ok(decide(C4, "VALIDATED"));
    let e4 = await entriesOf(C4);
    assert.deepEqual(e4.map((e) => [e.amount, e.seq, e.order_id]), [[3000, 1, "ord_essai_4"]]);
    await db.transaction((tx) => services.referrals.onOrderRefunded(tx, "ord_essai_4"));
    const [{ status: s4 }] = await db.query("select status from ika_referral_commissions where id = $1", [C4]);
    assert.equal(s4, "BLOCKED");
    e4 = await entriesOf(C4);
    assert.deepEqual(e4.map((e) => [e.amount, e.seq, e.author]), [[3000, 1, boss.id], [-3000, 2, "system"]]);
    assert.equal(e4[1].reverses_id, e4[0].id);
    // Une transaction annulée n'écrit rien (décision et écriture ensemble).
    const C5 = await commission(5, 900, { sourceType: "ORDER", sourceId: "ord_essai_5" });
    await ok(decide(C5, "VALIDATED"));
    await assert.rejects(db.transaction(async (tx) => { await services.referrals.onOrderRefunded(tx, "ord_essai_5"); throw new Error("annulation d'essai"); }), /annulation/);
    assert.equal((await entriesOf(C5)).length, 1);
    assert.equal((await db.query("select status from ika_referral_commissions where id = $1", [C5]))[0].status, "VALIDATED");

    // 8. Deux validations simultanées : une seule passe, une seule écriture.
    const C6 = await commission(6, 1200);
    const both = await Promise.all([decide(C6, "VALIDATED"), decide(C6, "VALIDATED")]);
    assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
    assert.deepEqual((await entriesOf(C6)).map((e) => [e.amount, e.seq]), [[1200, 1]]);

    // 9. Portefeuille : disponible = somme des écritures (C2 0, C4 0, C5 900, C6 1200), jamais modifiable.
    const wallet = await ok(call(alice.cookie, "/me/wallet"));
    assert.deepEqual(wallet.journal.map((g) => [g.currency, g.test, g.available]), [["XOF", false, 2100]]);

    // 10. Totaux du journal : les commissions d'apporteurs sont présentées à part, hors entrées, sorties et net.
    const totals = await ok(call(boss.cookie, "/staff/economy/journal/totals"));
    assert.equal(totals.totals.length, 1);
    const g = totals.totals[0];
    assert.deepEqual([g.count, g.inflow, g.outflow, g.net, g.byType.length, g.split.length], [0, 0, 0, 0, 0, 0]);
    assert.deepEqual(g.referral.map((r) => [r.type, r.count, r.inflow, r.outflow, r.net]), [["PARTNER_COMMISSION", 8, 15100, -13000, 2100]]);
    const filtered = await ok(call(boss.cookie, "/staff/economy/journal?origin=REFERRAL"));
    assert.equal(filtered.entries.length, 8);
    assert.ok(filtered.entries.every((e) => e.origin === "REFERRAL"));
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
