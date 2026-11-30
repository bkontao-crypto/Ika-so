// Moteur de répartition, étape 3 (TASK-011, §21) sur PostgreSQL + Express réels. Fournisseur de démonstration (« fake ») : aucun argent réel.
// Contrôle : rien sans interrupteur ni règle active ; parts écrites au journal (origine « SPLIT ») à la confirmation ; une seule répartition
// même si le fournisseur rejoue ; totaux du journal sans double comptage (ventilation à part) ; remboursement repris au prorata, lié aux
// parts d'origine, sans double reprise ; versions : l'ancienne est désactivée avant l'activation de la nouvelle.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-repartition";

test("Répartition des revenus (étape 3) : interrupteur, journal, rejeu, totaux, remboursement, versions", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_split_${process.pid}`;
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
    const boss = await register("patron");   // premier compte : SUPERADMIN (BOOTSTRAP_ADMIN)
    const buyer = await register("acheteur");

    // Produit payant, monétisation ouverte, paiement en ligne autorisé (même préparation que le journal).
    await ok(call(boss.cookie, "/staff/economy/products", "PUT", { code: "PUB_PRO", name: "Publication pro", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30 }));
    await ok(call(boss.cookie, "/staff/economy/products/PUB_PRO/active", "PUT", { active: true, confirm: true }));
    for (const p of ["/global", "/modules/VERIFICATION", "/modules/VERIFICATION/categories/STANDARD", "/modules/VERIFICATION/countries/ML"]) {
      await ok(call(boss.cookie, `/staff/economy/monetization${p}`, "PUT", { enabled: true, confirm: true }));
    }
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    let n = 0;
    const buyAndPay = async (quantity) => {
      const order = await ok(call(buyer.cookie, "/orders", "POST", { country: "ML", productCode: "PUB_PRO", quantity }), 201);
      const pay = await ok(call(buyer.cookie, `/orders/${order.id}/pay`, "POST", {}));
      const [p] = await db.query("select provider_ref from ika_payments where id = $1", [pay.payment.id]);
      n += 1;
      await hook({ eventId: `evt-${n}`, providerRef: p.provider_ref, status: "PAID", amountXof: 2500 * quantity });
      return { id: pay.payment.id, ref: p.provider_ref, amount: 2500 * quantity };
    };
    const splitRows = (paymentId) => db.query("select id, entry_type, beneficiary, amount::int as amount, reverses_id from ika_financial_entries where payment_id = $1 and origin = 'SPLIT' order by id", [paymentId]);
    const rs = services.revenueSplit;

    // 1. Par défaut : interrupteur absent ET aucune règle → aucune répartition.
    assert.equal(await rs.enabled(), false);
    const p0 = await buyAndPay(1);
    assert.deepEqual(await splitRows(p0.id), []);

    // 2. Règle créée et activée, interrupteur toujours coupé → toujours rien.
    await assert.rejects(rs.createVersion(buyer.id, { ruleKey: "PART_1", beneficiary: "partenaire-1", kind: "PERCENT", bps: 4000 }), /Réservé|permission|droit|autoris/i);
    const v1 = await rs.createVersion(boss.id, { ruleKey: "part_1", beneficiary: "partenaire-1", kind: "PERCENT", bps: 4000 });
    assert.equal(v1.rule_key, "PART_1"); assert.equal(v1.version, 1); assert.equal(v1.active, false);
    await assert.rejects(rs.createVersion(boss.id, { ruleKey: "IKA_X", beneficiary: " ika ", kind: "PERCENT", bps: 10 }), /Règle invalide/);
    await rs.activate(boss.id, "PART_1", 1);
    const p1 = await buyAndPay(1);
    assert.deepEqual(await splitRows(p1.id), [], "interrupteur coupé");

    // 3. Interrupteur ouvert : 10 000 FCFA → partenaire 4 000, plateforme 6 000 (exemple du cahier), copie figée enregistrée.
    await ok(call(boss.cookie, "/staff/superadmin-settings/revenue_split", "PUT", { value: { enabled: true } }));
    assert.equal(await rs.enabled(), true);
    const p2 = await buyAndPay(4);
    const rows2 = await splitRows(p2.id);
    assert.deepEqual(rows2.map((r) => [r.entry_type, r.beneficiary, r.amount]), [["PARTNER_COMMISSION", "partenaire-1", 4000], ["PLATFORM_REVENUE", "IKA", 6000]]);
    const [alloc] = await db.query("select amount::int as amount, platform_amount::int as platform, rules_snapshot, context from ika_split_allocations where payment_id = $1", [p2.id]);
    assert.equal(alloc.amount, 10000); assert.equal(alloc.platform, 6000);
    assert.equal(alloc.rules_snapshot[0].id, "PART_1@v1"); assert.equal(alloc.context.productCode, "PUB_PRO"); assert.equal(alloc.context.country, "ML");

    // 4. Le fournisseur rejoue (nouvel événement, même paiement) : aucune seconde répartition.
    await hook({ eventId: "evt-rejeu", providerRef: p2.ref, status: "PAID", amountXof: 10000 });
    assert.equal((await splitRows(p2.id)).length, 2);
    assert.equal((await db.query("select count(*)::int as n from ika_split_allocations where payment_id = $1", [p2.id]))[0].n, 1);

    // 5. Totaux du journal : les parts ne sont pas recomptées (ventilation à part).
    const totals = (await ok(call(boss.cookie, "/staff/economy/journal/totals"))).totals;
    const g = totals.find((t) => t.currency === "XOF" && t.test);
    assert.equal(g.inflow, 2500 + 2500 + 10000, "entrées = encaissements seulement");
    assert.ok(!g.byType.some((t) => ["PARTNER_COMMISSION", "PLATFORM_REVENUE"].includes(t.type)));
    assert.deepEqual(g.split.map((t) => [t.type, t.net]), [["PARTNER_COMMISSION", 4000], ["PLATFORM_REVENUE", 6000]]);
    const filtered = await ok(call(boss.cookie, "/staff/economy/journal?origin=SPLIT"));
    assert.equal((filtered.entries ?? filtered.items ?? []).length, 2);

    // 6. Remboursement : reprise au prorata, liée aux parts d'origine ; rejouer la reprise n'écrit rien.
    await ok(call(boss.cookie, `/staff/payments/${p2.id}/refund`, "POST", { reason: "Geste commercial" }));
    const rows6 = await splitRows(p2.id);
    const back = rows6.filter((r) => r.amount < 0);
    assert.deepEqual(back.map((r) => [r.entry_type, r.beneficiary, r.amount]), [["PARTNER_COMMISSION", "partenaire-1", -4000], ["PLATFORM_REVENUE", "IKA", -6000]]);
    assert.deepEqual(back.map((r) => r.reverses_id), [rows2[0].id, rows2[1].id]);
    const [pay2] = await db.query("select * from ika_payments where id = $1", [p2.id]);
    assert.equal((await db.transaction((tx) => rs.onRefunded(tx, pay2))).written, 0, "pas de double reprise");
    // Cumul partiel puis total (remboursements futurs en plusieurs fois) : seule la différence est écrite.
    const p3 = await buyAndPay(4);
    const [pay3] = await db.query("select * from ika_payments where id = $1", [p3.id]);
    await db.transaction((tx) => rs.onRefunded(tx, pay3, 5000));
    assert.deepEqual((await splitRows(p3.id)).filter((r) => r.amount < 0).map((r) => r.amount), [-2000, -3000]);
    await db.transaction((tx) => rs.onRefunded(tx, pay3, 10000));
    const p3back = (await splitRows(p3.id)).filter((r) => r.amount < 0);
    assert.equal(p3back.reduce((s, r) => s + r.amount, 0), -10000);

    // 7. Versions : la v2 s'active, la v1 est désactivée d'abord ; la répartition passée reste celle de la v1.
    await rs.createVersion(boss.id, { ruleKey: "PART_1", beneficiary: "partenaire-1", kind: "PERCENT", bps: 2000 });
    await rs.activate(boss.id, "PART_1", 2);
    const versions = await db.query("select version, active from ika_split_rules where rule_key = 'PART_1' order by version");
    assert.deepEqual(versions.map((v) => [v.version, v.active]), [[1, false], [2, true]]);
    await assert.rejects(rs.activate(boss.id, "PART_1", 2), /déjà active/);
    assert.equal((await splitRows(p2.id))[0].amount, 4000, "aucun effet rétroactif");
    const p4 = await buyAndPay(4);
    assert.deepEqual((await splitRows(p4.id)).map((r) => r.amount), [2000, 8000]);
    await rs.deactivate(boss.id, "PART_1");
    const p5 = await buyAndPay(1);
    assert.deepEqual(await splitRows(p5.id), [], "aucune règle active");

    // 8. Routes de l'écran (étape 4) : droits, interrupteur avec confirmation, création, activation, simulation, journal d'audit.
    const S = "/staff/economy/split";
    assert.equal((await call("", S)).status, 401);
    assert.equal((await call(buyer.cookie, S)).status, 403);
    const listed = await ok(call(boss.cookie, S));
    assert.equal(listed.enabled, true);
    assert.deepEqual(listed.rules.filter((r) => r.ruleKey === "PART_1").map((r) => [r.version, r.active]), [[2, false], [1, false]]);
    assert.equal((await call(boss.cookie, `${S}/enabled`, "PUT", { enabled: false })).status, 400, "confirmation exigée");
    assert.equal((await ok(call(boss.cookie, `${S}/enabled`, "PUT", { enabled: false, confirm: true }))).enabled, false);
    assert.equal(await rs.enabled(), false);
    const created = await ok(call(boss.cookie, `${S}/rules`, "POST", { ruleKey: "agence_ml", beneficiary: "agence-ml", kind: "FIXED", amount: 1500, currency: "XOF", priority: 1, conditions: { countries: ["ML"] } }), 201);
    assert.deepEqual(created.rule, { ruleKey: "AGENCE_ML", version: 1, active: false });
    assert.equal((await call(boss.cookie, `${S}/rules`, "POST", { ruleKey: "X1", beneficiary: "IKA", kind: "PERCENT", bps: 10 })).status, 400);
    assert.equal((await call(buyer.cookie, `${S}/rules`, "POST", { ruleKey: "X2", beneficiary: "b", kind: "PERCENT", bps: 10 })).status, 403);
    const one = await ok(call(boss.cookie, `${S}/simulate`, "POST", { amount: 10000, currency: "XOF", country: "ML", ruleKey: "AGENCE_ML", version: 1 }));
    assert.deepEqual([one.shares.map((x) => x.amount), one.platform], [[1500], 8500], "simulation d'une version inactive");
    assert.deepEqual((await ok(call(boss.cookie, `${S}/simulate`, "POST", { amount: 10000, currency: "XOF" }))).shares, [], "aucune règle active");
    assert.equal((await call(boss.cookie, `${S}/simulate`, "POST", { amount: -1, currency: "XOF" })).status, 400);
    await ok(call(boss.cookie, `${S}/rules/AGENCE_ML/versions/1/activate`, "POST", {}));
    assert.equal((await call(boss.cookie, `${S}/rules/AGENCE_ML/versions/1/activate`, "POST", {})).status, 409);
    assert.equal((await call(boss.cookie, `${S}/rules/AGENCE_ML/versions/9/activate`, "POST", {})).status, 404);
    const sim = await ok(call(boss.cookie, `${S}/simulate`, "POST", { amount: 10000, currency: "XOF", country: "SN" }));
    assert.equal(sim.skipped[0].reason, "conditions non remplies");
    const p6 = await buyAndPay(1);
    assert.deepEqual(await splitRows(p6.id), [], "interrupteur coupé par la route");
    assert.equal((await ok(call(boss.cookie, `${S}/rules/AGENCE_ML/deactivate`, "POST", {}))).deactivated, 1);
    const audits = await db.query("select action from ika_audit where action like 'SPLIT_%' order by id");
    for (const a of ["SPLIT_RULE_CREATED", "SPLIT_RULE_ACTIVATED", "SPLIT_RULE_DEACTIVATED", "SPLIT_DISABLED"]) assert.ok(audits.some((r) => r.action === a), a);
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
