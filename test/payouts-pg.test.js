// Retraits, lot 5 étape 1 (TASK-014, migration 109) : PostgreSQL + Express réels. Aucun argent réel, aucun versement.
// Contrôle : coupé par défaut ; droits (apporteur, équipe, Superadmin non délégable) ; confirmation et audit ; moyen de paiement (opérateurs,
// numéro, retour en vérification, refus s'il reste une demande ouverte) ; seuils ; solde réclamable par devise et essai/réel ; doublon ;
// concurrence ; annulation ; apporteur inactif ; aucune écriture au journal ; historique en ajout seul.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { generateCode } from "../server/lib/referral-rules.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Retraits : interrupteur, droits, moyen de paiement, seuils, solde, doublon, concurrence, annulation, journal intact", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_payouts_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  let callbackServer;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-retraits" });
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
    const is = async (pending, status, re) => { const r = await pending; assert.equal(r.status, status, JSON.stringify(r.body)); if (re) assert.match(JSON.stringify(r.body), re); return r.body; };
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron"); // premier compte : SUPERADMIN
    const alice = await register("alice"); // apporteuse A
    const bob = await register("bob");     // apporteur B (concurrence)
    const carl = await register("carl");   // compte ordinaire, pas apporteur
    const dana = await register("dana");   // administratrice sans accès aux opérations financières sensibles
    const emma = await register("emma");   // apporteuse E (saisies invalides : chaque compte reste sous la limite de 30 écritures par minute)
    const partner = async (id, user, nameText) => {
      await db.query(
        `insert into ika_referral_partners (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
         values ($1,$2,$3,$4,'+22370000001','ML','Bamako','','Essai','',1)`, [id, user.id, generateCode(), nameText]);
      await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [id]);
    };
    const A = "rpa_retrait_A"; const B = "rpa_retrait_B"; const E = "rpa_retrait_E";
    await partner(A, alice, "Apporteuse A");
    await partner(E, emma, "Apporteuse E");
    await partner(B, bob, "Apporteur B");
    const credit = (beneficiary, amount, { currency = "XOF", provider = null } = {}) => db.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, beneficiary, provider, author, justification, occurred_at)
       values ('PARTNER_COMMISSION', $1, $2, 'MANUAL', $3, $4, 'system', 'Essai retraits', now())`, [amount, currency, beneficiary, provider]);
    const journalCount = async () => (await db.query("select count(*)::int as n from ika_financial_entries"))[0].n;
    const ME = "/me/payouts"; const ST = "/staff/economy/payouts";
    const ask = (who, body) => call(who.cookie, `${ME}/requests`, "POST", body);
    const method = (who, body) => call(who.cookie, `${ME}/method`, "PUT", body);

    // 1. Coupé par défaut ; seuils de départ posés par la migration.
    const s0 = await ok(call(boss.cookie, `${ST}/settings`));
    assert.deepEqual(s0, { enabled: false, limits: { XOF: { min: 5000, max: 200000, secondApproval: 100000 } }, manual: false, provider: false, providerConfigured: false });
    await is(call(boss.cookie, `${ST}/settings/provider`, "PUT", { enabled: true, confirm: true }), 409, /pas configuré/);
    assert.equal((await ok(call(boss.cookie, `${ST}/settings`))).provider, false, "PayDunya reste fermé sans configuration production");
    const m0 = await ok(call(alice.cookie, ME));
    assert.equal(m0.enabled, false); assert.equal(m0.method, null); assert.deepEqual(m0.requests, []); assert.deepEqual(m0.balances, []);
    await is(method(alice, { operator: "WAVE", phone: "70000001", holderName: "Apporteuse A" }), 403, /pas ouverts/);
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 403, /pas ouverts/);
    assert.equal((await db.query("select count(*)::int as n from ika_payout_methods"))[0].n, 0);

    // 2. Droits : anonyme, compte non apporteur, apporteur sur l'équipe, délégation sans l'interrupteur (« economie.modules » non délégable).
    assert.equal((await call("", ME)).status, 401);
    await is(call(carl.cookie, ME), 404, /apporteurs/);
    assert.equal((await call(alice.cookie, ST)).status, 403);
    assert.equal((await call(alice.cookie, `${ST}/settings`)).status, 403);
    assert.equal((await call(alice.cookie, `${ST}/settings/switch`, "PUT", { enabled: true, confirm: true })).status, 403);
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [dana.id]);
    await assert.rejects(
      db.query("insert into ika_user_permissions (user_id, permission_code, granted_by, reason) values ($1, 'economie.retraits', $2, 'Essai')", [dana.id, boss.id]),
      /non délégable/,
    );
    assert.equal((await call(dana.cookie, `${ST}/settings`)).status, 403, "ADMIN ne lit pas les réglages financiers sensibles");
    assert.equal((await call(dana.cookie, ST)).status, 403, "ADMIN ne consulte pas la file des retraits");
    assert.equal((await call(dana.cookie, `${ST}/settings/switch`, "PUT", { enabled: true, confirm: true })).status, 403, "interrupteur : Superadmin seul");
    assert.equal((await call(dana.cookie, `${ST}/settings/provider`, "PUT", { enabled: true, confirm: true })).status, 403, "PayDunya : Superadmin seul");
    assert.equal((await call(dana.cookie, `${ST}/settings/limits/XOF`, "PUT", { min: 1, max: 2, secondApproval: 2, confirm: true })).status, 403);

    // 3. Ouverture : confirmation exigée, valeur booléenne, trace d'audit.
    await is(call(boss.cookie, `${ST}/settings/switch`, "PUT", { enabled: true }), 400, /Confirmation/);
    await is(call(boss.cookie, `${ST}/settings/switch`, "PUT", { enabled: "oui", confirm: true }), 400);
    assert.equal((await ok(call(boss.cookie, `${ST}/settings`))).enabled, false);
    assert.deepEqual(await ok(call(boss.cookie, `${ST}/settings/switch`, "PUT", { enabled: true, confirm: true })), { enabled: true });
    const audits = await db.query("select action, actor_id from ika_audit where action like 'PAYOUT%'");
    assert.deepEqual(audits.map((a) => [a.action, a.actor_id]), [["PAYOUTS_ENABLED", boss.id]]);

    // 4. Moyen de paiement : obligatoire, opérateurs acceptés, numéro normalisé, en vérification.
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 400, /moyen de paiement/);
    await is(method(emma, { operator: "BANK", phone: "70000001", holderName: "Apporteuse E" }), 400, /Orange Money, Wave ou Moov Money/);
    await is(method(emma, { operator: "WAVE", phone: "12", holderName: "Apporteuse E" }), 400, /Numéro/);
    await is(method(emma, { operator: "WAVE", phone: "70000001", holderName: "E" }), 400, /titulaire/);
    const pm = await ok(method(alice, { operator: "ORANGE_MONEY", phone: "70 00 00 01", holderName: "Apporteuse A" }));
    assert.equal(pm.changed, true); assert.equal(pm.method.phone, "+22370000001"); assert.equal(pm.method.status, "PENDING");
    assert.equal((await ok(method(alice, { operator: "ORANGE_MONEY", phone: "+22370000001", holderName: "Apporteuse A" }))).changed, false, "même moyen : sans effet");

    // 5. Solde et seuils (les écritures du journal sont posées à la main : ce lot n'en écrit aucune).
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 409, /Solde insuffisant : 0 XOF/);
    await credit(A, 30000);
    await credit(A, 8000, { provider: "fake" });
    await ok(method(emma, { operator: "WAVE", phone: "+22370000005", holderName: "Apporteuse E" }));
    await credit(E, 900000);
    const before = await journalCount();
    await is(ask(emma, { amount: 4999, currency: "XOF" }), 400, /minimum/);
    await is(ask(emma, { amount: 200001, currency: "XOF" }), 400, /maximum/);
    await is(ask(emma, { amount: 5000, currency: "EUR" }), 400, /pas configurés/);
    await is(ask(emma, { amount: "5000", currency: "XOF" }), 400, /Montant/);
    await is(ask(emma, { amount: 5000, currency: "XOF", test: "oui" }), 400);
    const r1 = await ok(ask(alice, { amount: 20000, currency: "XOF" }), 201);
    assert.equal(r1.status, "REQUESTED"); assert.equal(r1.test, false); assert.equal(r1.operator, "ORANGE_MONEY"); assert.match(r1.reference, /^RT-\d{4}-\d{8}$/);
    await is(ask(alice, { amount: 20000, currency: "XOF" }), 409, /Solde insuffisant : 10000 XOF/);
    await is(ask(alice, { amount: 10000, currency: "XOF" }), 201);
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 409, /Solde insuffisant : 0 XOF/);
    // Solde d'essai à part, jamais mélangé avec le réel.
    const t1 = await ok(ask(alice, { amount: 5000, currency: "XOF", test: true }), 201);
    assert.equal(t1.test, true);
    await is(ask(alice, { amount: 5000, currency: "XOF", test: true }), 409, /3000 XOF/);
    const view = await ok(call(alice.cookie, ME));
    assert.deepEqual(view.balances, [
      { currency: "XOF", test: false, available: 30000, reserved: 30000, claimable: 0 },
      { currency: "XOF", test: true, available: 8000, reserved: 5000, claimable: 3000 },
    ]);
    assert.equal(view.requests.length, 3);

    // 6. Doublon immédiat refusé.
    await credit(A, 100000);
    await is(ask(alice, { amount: 6000, currency: "XOF" }), 201);
    await is(ask(alice, { amount: 6000, currency: "XOF" }), 409, /identique/);

    // 7. Concurrence : cinq demandes simultanées sur un solde de 10 000 → une seule passe.
    await ok(method(bob, { operator: "MOOV_MONEY", phone: "+22376000002", holderName: "Apporteur B" }));
    await credit(B, 10000);
    const amounts = [6000, 6100, 6200, 6300, 6400];
    const results = await Promise.all(amounts.map((amount) => ask(bob, { amount, currency: "XOF" })));
    assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409, 409, 409], JSON.stringify(results.map((r) => r.body)));
    const [bobOpen] = await db.query("select coalesce(sum(amount), 0)::int as s from ika_payout_requests where partner_id = $1 and status = 'REQUESTED'", [B]);
    assert.ok(bobOpen.s <= 10000);

    // 8. Changement de moyen de paiement refusé tant qu'une demande est ouverte ; annulation ; puis changement = retour en vérification.
    await is(method(alice, { operator: "WAVE", phone: "+22370000009", holderName: "Apporteuse A" }), 409, /Annulez/);
    await db.query("update ika_payout_methods set status = 'VERIFIED', verified_at = now(), verified_by = $2 where partner_id = $1", [A, boss.id]);
    await is(call(bob.cookie, `${ME}/requests/${r1.id}/cancel`, "POST", {}), 404, /introuvable/); // la demande d'un autre apporteur
    await ok(call(boss.cookie, `${ST}/settings/switch`, "PUT", { enabled: false, confirm: true }));
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 403, /pas ouverts/);
    const open = await db.query("select id from ika_payout_requests where partner_id = $1 and status = 'REQUESTED'", [A]);
    for (const r of open) assert.equal((await ok(call(alice.cookie, `${ME}/requests/${r.id}/cancel`, "POST", { note: "Essai" }))).status, "CANCELLED", "annulation possible interrupteur coupé");
    await is(call(alice.cookie, `${ME}/requests/${r1.id}/cancel`, "POST", {}), 409, /en attente/);
    await is(method(alice, { operator: "WAVE", phone: "+22370000009", holderName: "Apporteuse A" }), 403, /pas ouverts/); // moyen de paiement, interrupteur coupé
    await ok(call(boss.cookie, `${ST}/settings/switch`, "PUT", { enabled: true, confirm: true }));
    const changed = await ok(method(alice, { operator: "WAVE", phone: "+22370000009", holderName: "Apporteuse A" }));
    assert.equal(changed.method.status, "PENDING"); assert.equal(changed.method.verifiedAt, null);
    await db.query("update ika_payout_methods set status = 'REJECTED' where partner_id = $1", [A]);
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 409, /refusé/);
    await ok(method(alice, { operator: "WAVE", phone: "+22370000010", holderName: "Apporteuse A" }));

    // 9. Apporteur inactif : aucune demande.
    await db.query("update ika_referral_partners set status = 'SUSPENDED' where id = $1", [A]);
    await is(ask(alice, { amount: 5000, currency: "XOF" }), 403, /pas active/);
    await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [A]);

    // 10. Seuils réglés par le Superadmin : confirmation, validation, audit.
    await is(call(boss.cookie, `${ST}/settings/limits/XOF`, "PUT", { min: 1000, max: 50000, secondApproval: 20000 }), 400, /Confirmation/);
    await is(call(boss.cookie, `${ST}/settings/limits/XOF`, "PUT", { min: 60000, max: 50000, secondApproval: 20000, confirm: true }), 400, /Seuils invalides/);
    await is(call(boss.cookie, `${ST}/settings/limits/xx1`, "PUT", { min: 1, max: 2, secondApproval: 2, confirm: true }), 400, /Devise/);
    const lim = await ok(call(boss.cookie, `${ST}/settings/limits/XOF`, "PUT", { min: 1000, max: 50000, secondApproval: 20000, confirm: true }));
    assert.deepEqual(lim.limits.XOF, { min: 1000, max: 50000, secondApproval: 20000 });
    const callbackRequest = await ok(ask(alice, { amount: 2000, currency: "XOF" }), 201);
    await db.query("update ika_payout_requests set status = 'APPROVED', approved_by = $2, approved_at = now(), provider_name = 'paydunya', provider_invoice_token = $3 where id = $1", [callbackRequest.id, boss.id, "CALLBACK_TOKEN_123456789"]);
    await is(ask(alice, { amount: 60000, currency: "XOF" }), 400, /maximum/);
    const [limAudit] = await db.query("select note from ika_audit where action = 'PAYOUT_LIMITS'");
    assert.match(limAudit.note, /"before":\{"min":5000/);

    // 11. Liste de l'équipe : filtre de statut, statut inconnu refusé.
    const all = await ok(call(boss.cookie, ST));
    assert.ok(all.requests.length >= 6);
    assert.ok(all.requests.every((r) => r.partner?.id));
    const cancelled = await ok(call(boss.cookie, `${ST}?status=CANCELLED`));
    assert.ok(cancelled.requests.length >= 3 && cancelled.requests.every((r) => r.status === "CANCELLED"));
    await is(call(boss.cookie, `${ST}?status=PERDU`), 400);

    // 12. Callback PayDunya : route HTTP réelle, PostgreSQL isolé et réseau fournisseur simulé.
    const callbackConfig = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "false", PAYDUNYA_PAYOUT_MODE: "live", PAYDUNYA_PAYOUT_MASTER_KEY: "callback-master-test", PAYDUNYA_PAYOUT_PRIVATE_KEY: "callback-private-test", PAYDUNYA_PAYOUT_TOKEN: "callback-api-token-test", PUBLIC_URL: "https://ika-so.example" });
    let providerReply = { response_code: "00", status: "pending", transaction_id: "CALLBACK-TX-001" };
    let providerError = null;
    const providerCalls = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => { providerCalls.push({ url: String(url), options }); if (providerError) throw providerError; return { ok: true, json: async () => providerReply }; };
    let callbackApp;
    try { callbackApp = createApp({ services, config: callbackConfig, health: () => db.query("select 1") }); } finally { globalThis.fetch = realFetch; }
    callbackServer = callbackApp.listen(0, "127.0.0.1");
    await once(callbackServer, "listening");
    const callbackBase = "http://127.0.0.1:" + callbackServer.address().port + "/api/webhooks/paydunya/payouts";
    const callbackHash = createHash("sha512").update("callback-master-test").digest("hex");
    const sendCallback = (hash, token) => fetch(callbackBase, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ hash, token }) });
    const journalBeforeCallback = await journalCount();
    const invalidSignature = await sendCallback("0".repeat(128), "CALLBACK_TOKEN_123456789");
    assert.equal(invalidSignature.status, 401, "signature invalide rejetée par la route HTTP");
    assert.equal(providerCalls.length, 0, "aucune interrogation fournisseur après signature invalide");
    const unknownToken = await sendCallback(callbackHash, "TOKEN_INCONNU_123456789");
    assert.equal(unknownToken.status, 404, "token inconnu rejeté sans validation financière");
    assert.equal(providerCalls.length, 0, "aucune interrogation fournisseur pour un token inconnu");
    const pendingCallback = await sendCallback(callbackHash, "CALLBACK_TOKEN_123456789");
    assert.equal(pendingCallback.status, 200, "callback authentifié acquitté après vérification serveur");
    assert.equal(providerCalls.length, 1, "le serveur interroge PayDunya au lieu de croire le callback");
    assert.ok(providerCalls[0].url.startsWith("https://app.paydunya.com/api/v2/disburse"), "appel réseau simulé vers l'API de statut");
    assert.equal(providerCalls[0].options.headers["PAYDUNYA-MASTER-KEY"], "callback-master-test");
    const [pendingRow] = await db.query("select status, provider_status from ika_payout_requests where id = $1", [callbackRequest.id]);
    assert.equal(pendingRow.status, "APPROVED");
    assert.equal(pendingRow.provider_status, "PENDING");
    assert.equal(await journalCount(), journalBeforeCallback, "PENDING ne crée aucune écriture financière");
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where entry_type = $1", ["PAYOUT"]))[0].n, 0);
    providerError = new Error("réseau fournisseur indisponible (simulation)");
    const unavailable = await sendCallback(callbackHash, "CALLBACK_TOKEN_123456789");
    assert.equal(unavailable.status, 500, "erreur fournisseur propagée sans acquittement abusif");
    const [afterError] = await db.query("select status, provider_status from ika_payout_requests where id = $1", [callbackRequest.id]);
    assert.deepEqual(afterError, { status: "APPROVED", provider_status: "PENDING" });
    assert.equal(await journalCount(), journalBeforeCallback, "erreur fournisseur sans écriture financière");
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where entry_type = $1", ["PAYOUT"]))[0].n, 0);

    // 13. Aucun versement : aucune écriture ajoutée au journal ; historique complet et en ajout seul.
    assert.equal(await journalCount(), before + 2, "seules les deux écritures posées à la main par le test");
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where entry_type = 'PAYOUT'"))[0].n, 0);
    const kinds = (await db.query("select kind from ika_payout_events where partner_id = $1 order by id", [A])).map((e) => e.kind);
    assert.equal(kinds[0], "METHOD_SET");
    assert.ok(kinds.includes("REQUESTED") && kinds.includes("CANCELLED") && kinds.includes("METHOD_CHANGED"));
    await assert.rejects(db.query("update ika_payout_events set note = 'x'"), /ajout seul/);
    await assert.rejects(db.query("delete from ika_payout_events"), /ajout seul/);
    // La base refuse une demande « fermée » sans date de clôture, ou un opérateur inconnu.
    await assert.rejects(db.query(
      `insert into ika_payout_requests (id, partner_id, user_id, amount, currency, method_id, operator, phone, holder_name, status)
       values ('x1', $1, $2, 5000, 'XOF', 'pm', 'BANK', '+22370000001', 'Awa', 'REQUESTED')`, [A, alice.id]));
    await assert.rejects(db.query(
      `insert into ika_payout_requests (id, partner_id, user_id, amount, currency, method_id, operator, phone, holder_name, status)
       values ('x2', $1, $2, 5000, 'XOF', 'pm', 'WAVE', '+22370000001', 'Awa', 'PAID')`, [A, alice.id]));
  } finally {
    callbackServer?.closeAllConnections?.();
    callbackServer?.close();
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
