// Journal financier (cahier d'ordonnance §19) sur PostgreSQL + Express réels. Fournisseur de démonstration (« fake ») : aucun argent réel.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-journal";

test("Journal financier : encaissement et remboursement écrits une fois, journal intouchable, reprise de l'historique", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_journal_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: SECRET });
    const app = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") });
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

    const entries = (paymentId) => db.query("select * from ika_financial_entries where payment_id = $1 order by id", [paymentId]);
    const buy = async (quantity) => {
      const o = await ok(call(buyer.cookie, "/orders", "POST", { country: "ML", productCode: "PUB_PRO", quantity }), 201);
      const pay = await ok(call(buyer.cookie, `/orders/${o.id}/pay`, "POST", {}));
      const [p] = await db.query("select provider_ref from ika_payments where id = $1", [pay.payment.id]);
      return { order: o, id: pay.payment.id, ref: p.provider_ref };
    };

    // 1. Rien avant la confirmation ; un échec ou un montant faux n'écrit rien.
    const a = await buy(1);
    assert.equal((await entries(a.id)).length, 0);
    await hook({ eventId: "a-faux", providerRef: a.ref, status: "PAID", amountXof: 1 });
    assert.equal((await entries(a.id)).length, 0);
    const b = await buy(2);
    await hook({ eventId: "b-echec", providerRef: b.ref, status: "FAILED", amountXof: 5000 });
    assert.equal((await entries(b.id)).length, 0);

    // 2. Confirmation : un seul encaissement, même rejouée.
    const c = await buy(3);
    await hook({ eventId: "c1", providerRef: c.ref, status: "PAID", amountXof: 7500 });
    await hook({ eventId: "c1", providerRef: c.ref, status: "PAID", amountXof: 7500 });
    await hook({ eventId: "c2", providerRef: c.ref, status: "PAID", amountXof: 7500 });
    const [paid, ...extra] = await entries(c.id);
    assert.equal(extra.length, 0);
    assert.equal(paid.entry_type, "COLLECTION");
    assert.equal(Number(paid.amount), 7500);
    assert.equal(paid.currency, "XOF");
    assert.equal(paid.order_id, c.order.id);
    assert.equal(paid.payer_id, buyer.id);
    assert.equal(paid.provider, "fake");
    assert.match(paid.reference, /^JF-\d{4}-\d{8}$/);

    // 3. Remboursement par l'équipe, puis confirmation du fournisseur : une seule écriture inverse.
    await ok(call(boss.cookie, `/staff/payments/${c.id}/refund`, "POST", { reason: "Geste commercial" }));
    await hook({ eventId: "c-r", providerRef: c.ref, status: "REFUNDED", amountXof: 7500, refundRef: "R-1" });
    const after = await entries(c.id);
    assert.deepEqual(after.map((e) => [e.entry_type, Number(e.amount)]), [["COLLECTION", 7500], ["REFUND", -7500]]);
    assert.equal(String(after[1].reverses_id), String(after[0].id));
    assert.equal(after[1].author, boss.id);
    assert.equal(after[1].justification, "Geste commercial");

    // 4. Journal intouchable.
    await assert.rejects(db.query("update ika_financial_entries set amount = 1 where id = $1", [paid.id]), /ajout seul/);
    await assert.rejects(db.query("delete from ika_financial_entries where id = $1", [paid.id]), /ajout seul/);
    await assert.rejects(db.query("truncate ika_financial_entries"), /ajout seul/);

    // 5. Retour arrière puis réapplication : les paiements restent, l'historique est repris à l'identique, sans doublon.
    const d = await buy(4);
    await hook({ eventId: "d1", providerRef: d.ref, status: "PAID", amountXof: 10000 });
    const snapshot = async () => (await db.query("select payment_id, entry_type, amount from ika_financial_entries order by payment_id, entry_type")).map((e) => [e.payment_id, e.entry_type, Number(e.amount)]);
    const before = await snapshot();
    await db.query(await readFile(new URL("../scripts/rollback/106_journal_financier_down.sql", import.meta.url), "utf8"));
    assert.deepEqual(await migrate(db, () => {}), ["106_journal_financier.sql"]);
    assert.deepEqual(await snapshot(), before);
    assert.ok((await db.query("select origin from ika_financial_entries")).every((e) => e.origin === "BACKFILL"));
  } finally {
    // Même nettoyage que les autres tests PostgreSQL : fermer les connexions puis attendre qu'elles se libèrent.
    // Pas de « with (force) » : il coupe les connexions restantes, que le client pg remonte en exception non rattrapée.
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
