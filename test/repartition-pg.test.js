// Répartition des revenus, étape 3 (TASK-011) sur PostgreSQL + Express réels : parts écrites au journal à l'encaissement, reprises au
// remboursement, désactivée par défaut, historique figé, un échec de répartition ne bloque jamais le paiement. Fournisseur « fake » : aucun argent réel.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-repartition";

test("Répartition : parts au journal, reprises au remboursement, échec sans blocage, reprise", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_repartition_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: SECRET });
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
    const hook = async (payload) => {
      const raw = JSON.stringify(payload);
      const r = await fetch(`${base}/payments/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-ika-signature": sign(SECRET, raw) }, body: raw });
      assert.equal(r.status, 200);
    };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");
    const buyer = await register("acheteur");
    const econ = (path) => ok(call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", { enabled: true, confirm: true }));
    await ok(call(boss.cookie, "/staff/economy/products", "PUT", { code: "PUB_PRO", name: "Publication pro", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30 }));
    await ok(call(boss.cookie, "/staff/economy/products/PUB_PRO/active", "PUT", { active: true, confirm: true }));
    await econ("/global");
    await econ("/modules/VERIFICATION");
    await econ("/modules/VERIFICATION/categories/STANDARD");
    await econ("/modules/VERIFICATION/countries/ML");
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));

    const buy = async (quantity) => {
      const o = await ok(call(buyer.cookie, "/orders", "POST", { country: "ML", productCode: "PUB_PRO", quantity }), 201);
      const pay = await ok(call(buyer.cookie, `/orders/${o.id}/pay`, "POST", {}));
      const [p] = await db.query("select provider_ref from ika_payments where id = $1", [pay.payment.id]);
      return { order: o, id: pay.payment.id, ref: p.provider_ref };
    };
    const confirm = (p, amountXof, eventId) => hook({ eventId, providerRef: p.ref, status: "PAID", amountXof });
    const splitEntries = (paymentId) => db.query("select * from ika_financial_entries where payment_id = $1 and origin = 'SPLIT' order by id", [paymentId]);
    const allocations = (paymentId) => db.query("select * from ika_split_allocations where payment_id = $1", [paymentId]);
    const shape = (rows) => rows.map((e) => [e.entry_type, e.beneficiary, Number(e.amount)]).sort((x, y) => String(x[1]).localeCompare(String(y[1])));
    const addRule = async (key, r) => {
      await db.query(
        `insert into ika_split_rules (rule_key, version, beneficiary, beneficiary_type, kind, bps, amount, currency, priority, conditions)
         values ($1, 1, $2, $3, $4, $5, $6, $7, 0, $8::jsonb)`,
        [key, r.beneficiary, r.type, r.kind, r.bps ?? null, r.amount ?? null, r.currency ?? null, JSON.stringify(r.conditions ?? {})]);
      await db.query("update ika_split_rules set active = true, activated_at = now(), updated_by = 'essai' where rule_key = $1 and version = 1", [key]);
    };
    const xofTest = async (path = "") => (await ok(call(boss.cookie, `/staff/economy/journal/totals${path}`))).totals.find((t) => t.currency === "XOF" && t.test === true);

    // 1. Règles actives mais réglage éteint : l'encaissement ne produit aucune répartition (comportement d'origine).
    await addRule("PARTENAIRE", { beneficiary: "partenaire-1", type: "PARTNER", kind: "PERCENT", bps: 4000, conditions: { productCodes: ["PUB_PRO"] } });
    await addRule("AGENCE", { beneficiary: "agence-9", type: "AGENCY", kind: "FIXED", amount: 500, currency: "XOF" });
    await addRule("AUTRE", { beneficiary: "cabinet-x", type: "THIRD_PARTY", kind: "PERCENT", bps: 1000, conditions: { productCodes: ["AUTRE_PRODUIT"] } });
    const a = await buy(2);
    await confirm(a, 5000, "a1");
    assert.equal((await splitEntries(a.id)).length, 0);
    assert.equal((await allocations(a.id)).length, 0);

    // 2. Réglage allumé : parts écrites une seule fois (même webhook rejoué), types selon le bénéficiaire, règle hors produit ignorée.
    await db.query(`insert into ika_superadmin_settings (key, value, updated_by) values ('revenue_split', '{"enabled":true}'::jsonb, $1)`, [boss.id]);
    const c = await buy(3);
    await confirm(c, 7500, "c1");
    await confirm(c, 7500, "c1");
    await confirm(c, 7500, "c2");
    const shares = await splitEntries(c.id);
    assert.deepEqual(shape(shares), [["AGENCY_COMMISSION", "agence-9", 500], ["PLATFORM_REVENUE", "IKA", 4000], ["THIRD_PARTY_DUE", "partenaire-1", 3000]].map(([t, b, m]) => [b === "partenaire-1" ? "PARTNER_COMMISSION" : t, b, m]));
    assert.ok(shares.every((e) => e.origin === "SPLIT" && e.currency === "XOF" && e.order_id === c.order.id && e.provider === "fake" && e.reverses_id === null));
    assert.equal(shares.reduce((s, e) => s + Number(e.amount), 0), 7500);
    const [alloc] = await allocations(c.id);
    assert.equal(Number(alloc.platform_amount), 4000);
    assert.equal(alloc.rules_snapshot.length, 3);
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where payment_id = $1 and entry_type = 'COLLECTION'", [c.id]))[0].n, 1);

    // 3. Ventilation à part : les totaux ne comptent que l'encaissement ; l'origine SPLIT demandée expressément donne la ventilation.
    assert.equal((await xofTest()).net, 12500);
    const ventilation = await xofTest("?origin=SPLIT");
    assert.equal(ventilation.net, 7500);
    assert.equal(ventilation.count, 3);
    assert.equal((await ok(call(boss.cookie, "/staff/economy/journal?origin=SPLIT"))).entries.length, 3);

    // 4. Une règle modifiée ensuite ne change pas une répartition déjà faite.
    await db.query("update ika_split_rules set active = false where rule_key = 'PARTENAIRE'");
    const [still] = await allocations(c.id);
    assert.equal(still.result.shares.length, 2);
    assert.equal(still.rules_snapshot.length, 3);

    // 5. Remboursement : chaque écriture de répartition est reprise une seule fois, liée à l'écriture d'origine.
    await ok(call(boss.cookie, `/staff/payments/${c.id}/refund`, "POST", { reason: "Geste commercial" }));
    await hook({ eventId: "c-r", providerRef: c.ref, status: "REFUNDED", amountXof: 7500, refundRef: "R-1" });
    const all = await splitEntries(c.id);
    assert.equal(all.length, 6);
    const reversals = all.filter((e) => e.reverses_id !== null);
    assert.equal(reversals.length, 3);
    for (const r of reversals) {
      const origin = all.find((e) => String(e.id) === String(r.reverses_id));
      assert.equal(Number(r.amount), -Number(origin.amount));
      assert.equal(r.entry_type, origin.entry_type);
      assert.equal(r.beneficiary, origin.beneficiary);
    }
    assert.equal(all.reduce((s, e) => s + Number(e.amount), 0), 0);
    assert.equal((await xofTest()).net, 5000);

    // 6. Un échec de répartition ne bloque pas le paiement ; l'erreur est tracée ; la reprise répartit ensuite, une seule fois.
    await db.query("update ika_split_rules set active = true where rule_key = 'PARTENAIRE'");
    await db.query("alter table ika_split_allocations rename to ika_split_allocations_off");
    const d = await buy(1);
    await confirm(d, 2500, "d1");
    await db.query("alter table ika_split_allocations_off rename to ika_split_allocations");
    const [paidRow] = await db.query("select status, applied_at from ika_payments where id = $1", [d.id]);
    assert.equal(paidRow.status, "PAID");
    assert.ok(paidRow.applied_at);
    assert.equal((await splitEntries(d.id)).length, 0);
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where payment_id = $1 and entry_type = 'COLLECTION'", [d.id]))[0].n, 1);
    let traced = false;
    for (const { tablename } of await db.query("select tablename from pg_tables where tablename like 'ika\\_%audit%'")) {
      traced ||= (await db.query(`select to_jsonb(t)::text as j from ${tablename} t`)).some((r) => r.j.includes("SPLIT_FAILED"));
    }
    assert.ok(traced, "l'échec de répartition doit être tracé dans un journal d'audit");
    assert.equal((await services.revenueSplit.replay(d.id)).allocated, true);
    assert.deepEqual(shape(await splitEntries(d.id)), [["AGENCY_COMMISSION", "agence-9", 500], ["PLATFORM_REVENUE", "IKA", 1000], ["PARTNER_COMMISSION", "partenaire-1", 1000]]);
    assert.match(String((await services.revenueSplit.replay(d.id)).skipped), /déjà répartie/);
    assert.match(String((await services.revenueSplit.replay(c.id)).skipped), /non répartissable/);
    assert.equal((await splitEntries(d.id)).length, 3);

    // 7. Les écritures de répartition restent intouchables (journal en ajout seul).
    await assert.rejects(db.query("update ika_financial_entries set amount = 1 where id = $1", [shares[0].id]), /ajout seul/);
    await assert.rejects(db.query("delete from ika_financial_entries where id = $1", [shares[0].id]), /ajout seul/);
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
