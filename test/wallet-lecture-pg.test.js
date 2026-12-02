// Portefeuilles de suivi, lot 4 étape 1 (TASK-012, cahier d'ordonnance §20) : LECTURE sur PostgreSQL + Express réels. Fournisseur de démonstration : aucun argent réel.
// Contrôle : droits (401, 404 sans inscription, 403 sans permission, 200 avec), solde issu du journal par devise ET par nature (essai ou réel),
// commissions d'apporteurs par statut, aucun mélange entre bénéficiaires, vue réduite (pas de payeur), aucune route d'écriture, journal inchangé.
// ÉCRIT SANS AVOIR ÉTÉ EXÉCUTÉ : les colonnes des tables des apporteurs viennent de server/services/referral.js, à confirmer par la première exécution.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { generateCode } from "../server/lib/referral-rules.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
const ME = "/me/wallet";
const S = "/staff/economy/wallets";

test("Portefeuilles (lecture) : droits, soldes du journal par devise et nature, commissions par statut, aucun mélange, aucune écriture", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_wallet_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-portefeuille" });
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
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");     // premier compte : SUPERADMIN (BOOTSTRAP_ADMIN)
    const alice = await register("alice");     // apporteuse A
    const bruno = await register("bruno");     // apporteur B
    const delegate = await register("delegue"); // futur ADMIN
    const plain = await register("simple");     // compte sans inscription d'apporteur

    // Apporteurs insérés directement (le portefeuille ne dépend que de l'inscription, pas du programme).
    const partner = async (user, label) => {
      const id = `rpa_essai_${label}`;
      await db.query(
        `insert into ika_referral_partners (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
         values ($1,$2,$3,$4,$5,'ML','Bamako','','Essai','',1)`, [id, user.id, generateCode(), `Apporteur ${label}`, `+2237000000${label === "A" ? 1 : 2}`]);
      await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [id]);
      return id;
    };
    const A = await partner(alice, "A");
    const B = await partner(bruno, "B");

    // 1. Droits.
    for (const path of [ME, S, `${S}/${A}`]) assert.equal((await call("", path)).status, 401, `sans connexion : ${path}`);
    assert.equal((await call(plain.cookie, ME)).status, 404, "compte sans inscription d'apporteur : pas de portefeuille");
    for (const path of [S, `${S}/${A}`]) {
      assert.equal((await call(alice.cookie, path)).status, 403, `apporteur : ${path}`);
      assert.equal((await call(plain.cookie, path)).status, 403, `compte ordinaire : ${path}`);
    }
    await ok(call(boss.cookie, `/staff/accounts/${delegate.id}/role`, "POST", { role: "ADMIN" }));
    for (const path of [S, `${S}/${A}`]) assert.equal((await call(delegate.cookie, path)).status, 403, `ADMIN sans délégation : ${path}`);
    const deniedGrant = await call(boss.cookie, "/staff/permissions/grant", "POST", { userId: delegate.id, permission: "economie.commissions", reason: "Essai de lecture des portefeuilles", days: 30 });
    assert.equal(deniedGrant.status, 400);
    assert.match(JSON.stringify(deniedGrant.body), /non délégable/);
    for (const path of [S, `${S}/${A}`]) assert.equal((await call(delegate.cookie, path)).status, 403, "ADMIN sans droit financier sensible");

    // 2. Portefeuille vide : honnête, aucun solde inventé.
    const empty = await ok(call(alice.cookie, ME));
    assert.equal(empty.partner.id, A);
    assert.deepEqual([empty.journal, empty.referral, empty.history, empty.historyTruncated], [[], [], [], false]);
    assert.equal(empty.label, "Solde disponible à réclamer");

    // 3. Journal : parts de répartition (essai), écritures réelles, autre devise, versement ; un autre bénéficiaire et la plateforme ne comptent pas.
    const entry = (type, amount, currency, origin, beneficiary, provider) => db.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, author, occurred_at) values ($1,$2,$3,$4,$5,$6,'system', now())`,
      [type, amount, currency, origin, beneficiary, provider]);
    await entry("PARTNER_COMMISSION", 4000, "XOF", "SPLIT", A, "fake");
    await entry("PARTNER_COMMISSION", 1500, "XOF", "SPLIT", A, "fake");
    await entry("PARTNER_COMMISSION", 700, "XOF", "MANUAL", A, null);
    await entry("PARTNER_COMMISSION", 300, "EUR", "MANUAL", A, null);
    await entry("PAYOUT", -500, "XOF", "MANUAL", A, null);
    await entry("PARTNER_COMMISSION", 9999, "XOF", "SPLIT", B, "fake");
    await entry("PLATFORM_REVENUE", 6000, "XOF", "SPLIT", "IKA", "fake");
    const [{ n: journalBefore }] = await db.query("select count(*)::int as n from ika_financial_entries");

    // 4. Commissions d'apporteurs : une par statut pour A (prospects distincts), une pour B.
    const commission = async (partnerId, prospect, status, amount, n) => {
      const attribution = `rat_essai_${n}`;
      await db.query("insert into ika_referral_attributions (id, partner_id, prospect_user_id, origin, attributed_at, valid_until) values ($1,$2,$3,'LINK', now(), now() + interval '30 days')", [attribution, partnerId, prospect.id]);
      await db.query(
        `insert into ika_referral_commissions (id, partner_id, attribution_id, activity, prospect_user_id, source_type, source_id, amount, currency, rate_snapshot, status)
         values ($1,$2,$3,'OWNER_REFERRED',$4,'ADVERTISER_APPLICATION',$5,$6,'XOF',$7,$8)`,
        [`rco_essai_${n}`, partnerId, attribution, prospect.id, `src_${n}`, amount, JSON.stringify({ essai: true }), status]);
    };
    await commission(A, boss, "PENDING", 2500, 1);
    await commission(A, delegate, "VALIDATED", 5000, 2);
    await commission(A, plain, "BLOCKED", 1000, 3);
    await commission(B, alice, "PENDING", 100, 4);

    // 5. Portefeuille de A, vu par A : soldes séparés par devise et par nature, jamais additionnés.
    const mine = await ok(call(alice.cookie, ME));
    assert.deepEqual(mine.journal.map((g) => [g.currency, g.test, g.commissions, g.payouts, g.available, g.paid, g.count]), [
      ["EUR", false, 300, 0, 300, 0, 1],
      ["XOF", false, 700, -500, 200, 500, 2],
      ["XOF", true, 5500, 0, 5500, 0, 2],
    ]);
    assert.deepEqual(mine.referral, [{ currency: "XOF", pending: 2500, validated: 5000, blocked: 1000, cancelled: 0 }]);
    assert.equal(mine.history.length, 5);
    assert.equal(mine.historyTruncated, false);
    assert.deepEqual(mine.history.map((h) => h.id), mine.history.map((h) => h.id).sort((a, b) => b - a), "de la plus récente à la plus ancienne");
    for (const h of mine.history) {
      assert.deepEqual(Object.keys(h).sort(), ["amount", "currency", "id", "occurredAt", "origin", "reference", "reversesId", "test", "type"], "vue réduite : ni payeur, ni auteur, ni paiement, ni commande");
      assert.ok(Number.isSafeInteger(h.amount));
    }
    assert.equal(mine.history.filter((h) => h.test).length, 2, "les parts d'essai sont signalées");

    // 6. Aucun mélange entre bénéficiaires : B ne voit que le sien.
    const bruno$ = await ok(call(bruno.cookie, ME));
    assert.equal(bruno$.partner.id, B);
    assert.deepEqual(bruno$.journal.map((g) => [g.currency, g.test, g.available]), [["XOF", true, 9999]]);
    assert.deepEqual(bruno$.referral, [{ currency: "XOF", pending: 100, validated: 0, blocked: 0, cancelled: 0 }]);

    // 7. Équipe : un portefeuille, la liste, et un identifiant inconnu.
    const one = await ok(call(boss.cookie, `${S}/${A}`));
    assert.deepEqual({ ...one, partner: undefined }, { ...mine, partner: undefined });
    assert.equal((await call(boss.cookie, `${S}/rpa_inconnu`)).status, 404);
    const list = await ok(call(boss.cookie, S));
    assert.equal(list.wallets.length, 2);
    assert.deepEqual(list.wallets.map((w) => w.partner.id).sort(), [A, B].sort());
    assert.ok(list.wallets.every((w) => w.history === undefined), "la liste ne porte que les soldes");
    assert.deepEqual(list.wallets.find((w) => w.partner.id === A).referral, mine.referral);

    // 8. Aucune route d'écriture, journal et commissions inchangés.
    for (const [method, path] of [["POST", ME], ["PUT", ME], ["DELETE", ME], ["POST", S], ["PUT", `${S}/${A}`], ["DELETE", `${S}/${A}`]]) {
      const r = await call(path.startsWith(S) ? boss.cookie : alice.cookie, path, method, method === "DELETE" ? undefined : {});
      assert.equal(r.status, 404, `${method} ${path}`);
    }
    const [{ n: journalAfter }] = await db.query("select count(*)::int as n from ika_financial_entries");
    assert.equal(journalAfter, journalBefore);
    const [{ n: commissions }] = await db.query("select count(*)::int as n from ika_referral_commissions");
    assert.equal(commissions, 4);
  } finally {
    // Même nettoyage que les autres tests PostgreSQL : fermer les connexions puis attendre qu'elles se libèrent.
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
