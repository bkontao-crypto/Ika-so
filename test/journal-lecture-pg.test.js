// Journal financier, lot 2 : LECTURE (cahier d'ordonnance §19, §20, §24) sur PostgreSQL + Express réels. Fournisseur de démonstration (« fake ») : aucun argent réel.
// Contrôle : droits (401, 403, 200 avec la permission déléguée), filtres, pagination sans doublon ni oubli, totaux séparés par devise et par nature
// (réelle ou essai), écritures d'essai signalées, montants refusés s'ils ne sont pas sûrs en JavaScript, aucune route d'écriture.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { sign } from "../server/payments/providers.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const SECRET = "essai-journal-lecture";
const J = "/staff/economy/journal";

test("Journal financier (lecture) : droits, filtres, pagination, totaux par devise, essai signalé, aucune écriture", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_jlecture_${process.pid}`;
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
    const boss = await register("patron");   // premier compte : SUPERADMIN (BOOTSTRAP_ADMIN)
    const buyer = await register("acheteur"); // compte ordinaire
    const delegate = await register("delegue"); // futur ADMIN, permission déléguée plus bas

    // 1. Droits : 401 sans connexion, 403 pour un compte ordinaire et ADMIN ; seul SUPERADMIN lit le journal financier.
    for (const path of [J, `${J}/totals`]) {
      assert.equal((await call("", path)).status, 401, `sans connexion : ${path}`);
      assert.equal((await call(buyer.cookie, path)).status, 403, `compte ordinaire : ${path}`);
    }
    await ok(call(boss.cookie, `/staff/accounts/${delegate.id}/role`, "POST", { role: "ADMIN" }));
    for (const path of [J, `${J}/totals`]) assert.equal((await call(delegate.cookie, path)).status, 403, `ADMIN sans délégation : ${path}`);
    const deniedGrant = await call(boss.cookie, "/staff/permissions/grant", "POST", { userId: delegate.id, permission: "economie.revenus", reason: "Essai de lecture du journal", days: 30 });
    assert.equal(deniedGrant.status, 400);
    assert.match(JSON.stringify(deniedGrant.body), /non délégable/);
    for (const path of [J, `${J}/totals`]) await ok(call(boss.cookie, path));

    // 2. État vide honnête : aucune écriture, aucun total.
    const empty = await ok(call(boss.cookie, J));
    assert.deepEqual(empty.entries, []);
    assert.equal(empty.nextCursor, null);
    assert.deepEqual((await ok(call(boss.cookie, `${J}/totals`))).totals, []);

    // 3. Vrais paiements d'essai : encaissement, remboursement, encaissement (chaîne complète du lot 1).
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
    const c = await buy(3);
    await hook({ eventId: "c1", providerRef: c.ref, status: "PAID", amountXof: 7500 });
    await ok(call(boss.cookie, `/staff/payments/${c.id}/refund`, "POST", { reason: "Geste commercial" }));
    const d = await buy(4);
    await hook({ eventId: "d1", providerRef: d.ref, status: "PAID", amountXof: 10000 });

    const real = await ok(call(boss.cookie, J));
    assert.equal(real.entries.length, 3);
    assert.ok(real.entries.every((e) => e.test === true && e.provider === "fake" && e.currency === "XOF" && Number.isSafeInteger(e.amount)), "toute écriture d'un paiement d'essai est signalée comme essai");
    const collection = real.entries.find((e) => e.type === "COLLECTION" && e.paymentId === c.id);
    const refund = real.entries.find((e) => e.type === "REFUND");
    assert.equal(refund.amount, -7500);
    assert.equal(refund.reversesId, collection.id);
    assert.equal(refund.providerRef, null, "remboursement noté avant la confirmation du fournisseur : référence non renseignée, pas masquée");
    assert.equal(refund.justification, "Geste commercial");
    assert.deepEqual(real.entries.map((e) => e.id), real.entries.map((e) => e.id).sort((a, b) => b - a), "de la plus récente à la plus ancienne");

    // 4. Totaux : un seul groupe (XOF, essai), entrées, sorties et net séparés.
    const t1 = (await ok(call(boss.cookie, `${J}/totals`))).totals;
    assert.equal(t1.length, 1);
    assert.deepEqual({ currency: t1[0].currency, test: t1[0].test, count: t1[0].count, inflow: t1[0].inflow, outflow: t1[0].outflow, net: t1[0].net },
      { currency: "XOF", test: true, count: 3, inflow: 17500, outflow: -7500, net: 10000 });
    assert.deepEqual(t1[0].byType.map((b) => [b.type, b.count, b.net]), [["COLLECTION", 2, 17500], ["REFUND", 1, -7500]]);

    // 5. Écritures hors paiement d'essai : une autre devise ne change pas le total XOF, l'essai reste compté à part (§24).
    await db.query(`insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at)
      values ('OTHER', 500, 'XOF', 'MANUAL', 'IKA', 'system', now()), ('OTHER', 1000, 'EUR', 'MANUAL', 'IKA', 'system', now())`);
    const t2 = (await ok(call(boss.cookie, `${J}/totals`))).totals;
    const group = (currency, essai) => t2.find((x) => x.currency === currency && x.test === essai);
    assert.equal(t2.length, 3);
    assert.equal(group("XOF", true).net, 10000, "le total XOF d'essai n'a pas bougé");
    assert.equal(group("XOF", false).net, 500, "le XOF réel est un groupe distinct de l'essai");
    assert.equal(group("EUR", false).net, 1000);
    const tEur = (await ok(call(boss.cookie, `${J}/totals?currency=EUR`))).totals;
    assert.deepEqual(tEur.map((x) => [x.currency, x.test, x.net]), [["EUR", false, 1000]], "les totaux suivent les filtres");

    // 6. Filtres.
    const count = async (qs) => (await ok(call(boss.cookie, `${J}${qs}`))).entries.length;
    assert.equal(await count("?type=REFUND"), 1);
    assert.equal(await count("?type=refund"), 1);
    assert.equal(await count("?currency=EUR"), 1);
    assert.equal(await count("?currency=eur"), 1);
    assert.equal(await count("?origin=MANUAL"), 2);
    assert.equal(await count("?origin=PAYMENT"), 3);
    assert.equal(await count(`?paymentId=${encodeURIComponent(c.id)}`), 2);
    assert.equal(await count(`?orderId=${encodeURIComponent(d.order.id)}`), 1);
    assert.equal(await count("?from=2999-01-01"), 0);
    assert.equal(await count("?to=2000-01-01"), 0);
    const days = (await ok(call(boss.cookie, J))).entries.map((e) => e.occurredAt.slice(0, 10)).sort();
    assert.equal(await count(`?from=${days[0]}&to=${days[days.length - 1]}`), 5);

    // 7. Entrées invalides : refus net (400), jamais d'erreur serveur.
    for (const qs of ["?type=BOGUS", "?currency=XO", "?currency=XOFX", "?origin=AILLEURS", "?from=2026-13-40", "?from=2026-02-30", "?from=2026-05-02&to=2026-05-01", "?cursor=abc"]) {
      assert.equal((await call(boss.cookie, `${J}${qs}`)).status, 400, `liste ${qs}`);
    }
    for (const qs of ["?type=BOGUS", "?currency=XO", "?from=2026-13-40"]) assert.equal((await call(boss.cookie, `${J}/totals${qs}`)).status, 400, `totaux ${qs}`);

    // 8. Pagination : égalité de date à la microseconde, pas de doublon ni d'oubli d'une page à l'autre.
    await db.query(`insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at)
      select 'OTHER', 100 + g, 'USD', 'MANUAL', 'IKA', 'system', '2026-01-15T10:00:00.123456Z'::timestamptz from generate_series(1, 7) g`);
    const pages = async (qs, limit) => {
      const seen = []; const sizes = []; let cursor = null;
      do {
        const r = await ok(call(boss.cookie, `${J}?${qs}limit=${limit}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`));
        sizes.push(r.entries.length); seen.push(...r.entries); cursor = r.nextCursor;
      } while (cursor);
      return { seen, sizes };
    };
    const usd = await pages("currency=USD&", 3);
    assert.deepEqual(usd.sizes, [3, 3, 1]);
    assert.equal(new Set(usd.seen.map((e) => e.id)).size, 7);
    assert.deepEqual(usd.seen.map((e) => e.id), usd.seen.map((e) => e.id).sort((a, b) => b - a), "à date égale, identifiant décroissant");
    const [{ n: total }] = await db.query("select count(*)::int as n from ika_financial_entries");
    const everything = await pages("", 2);
    assert.equal(everything.seen.length, total, "toutes les écritures, une seule fois");
    assert.equal(new Set(everything.seen.map((e) => e.id)).size, total);
    for (let i = 1; i < everything.seen.length; i += 1) {
      const a = everything.seen[i - 1]; const b = everything.seen[i];
      assert.ok(a.occurredAt > b.occurredAt || (a.occurredAt === b.occurredAt && a.id > b.id), "ordre strictement décroissant (date, identifiant)");
    }

    // 9. Aucune route d'écriture, journal inchangé.
    for (const [method, path] of [["POST", J], ["PUT", J], ["DELETE", J], ["POST", `${J}/totals`], ["PUT", `${J}/1`], ["DELETE", `${J}/1`]]) {
      assert.equal((await call(boss.cookie, path, method, method === "DELETE" ? undefined : {})).status, 404, `${method} ${path}`);
    }
    const [{ n: after }] = await db.query("select count(*)::int as n from ika_financial_entries");
    assert.equal(after, total);

    // 10. Montant trop grand pour JavaScript : refus net plutôt qu'un chiffre arrondi en silence.
    await db.query(`insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, author, occurred_at)
      values ('OTHER', 9007199254740993, 'JPY', 'MANUAL', 'IKA', 'system', now())`);
    assert.equal((await call(boss.cookie, `${J}?currency=JPY`)).status, 409);
    assert.equal((await call(boss.cookie, `${J}/totals?currency=JPY`)).status, 409);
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
