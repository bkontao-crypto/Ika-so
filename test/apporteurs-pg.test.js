// Apporteurs d'affaires (Phase 4, cahier §14 ; décisions du 29/11/2026) sur PostgreSQL + Express réels.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Apporteurs : fermé par défaut, inscription validée, lien, premier apporteur, commissions manuelles, contestation, aucun multiniveau", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_apporteurs_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true" });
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
    const register = async (who, extra = {}) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential", ...extra });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: r.cookie, id: row.id };
    };
    const boss = await register("patron");
    const alice = await register("alice");
    const bob = await register("bob");
    const helper = await register("assistant");
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [helper.id]);
    const econ = (path, body) => ok(call(boss.cookie, `/staff/economy/monetization${path}`, "PUT", body));
    const rules = async () => (await ok(call(alice.cookie, "/referral/rules")));
    const application = (who, extra = {}) => call(who.cookie, "/referral/apply", "POST", {
      name: "Alice Apporteuse", phone: "76 11 22 33", email: "alice@test.local", country: "ML", city: "Bamako", activityType: "Agent indépendant",
      documents: "Carte d'identité présentée", payoutMethod: "MOBILE_MONEY", payoutDetails: "Orange Money", rulesVersion: 1, ...extra });

    // 1. Tout fermé par défaut : inscription refusée ; barème inactif à 0 (aucun montant en dur).
    assert.equal((await rules()).open, false);
    assert.equal((await application(alice)).status, 403);
    const acts = await db.query("select amount, active from ika_referral_activities");
    assert.equal(acts.length, 5);
    assert.ok(acts.every((a) => Number(a.amount) === 0 && a.active === false));
    assert.equal((await ok(call(boss.cookie, "/staff/economy/referral"))).settings.attributionDays, 90, "décision du 29/11 : 90 jours");

    // 2. Ouverture : général + module ; le droit d'agir du partenaire passe par la catégorie « Partenaire ».
    await econ("/global", { enabled: true, confirm: true });
    await econ("/modules/REFERRAL", { enabled: true, confirm: true });
    await econ("/modules/REFERRAL/categories/PARTNER", { enabled: true, confirm: true });
    assert.equal((await application(alice, { rulesVersion: 0 })).status, 400, "règlement en vigueur obligatoire");
    assert.equal((await application(alice, { payoutMethod: "CRYPTO" })).status, 400);
    const pa = await ok(application(alice), 201);
    assert.equal(pa.status, "PENDING");
    assert.equal(pa.code, null, "pas de code avant validation");
    assert.equal((await application(alice)).status, 409);
    const pb = await ok(application(bob, { name: "Bob Apporteur", phone: "76 44 55 66" }), 201);

    // 3. Validation par l'équipe (permission economie.partenaires, SUPERADMIN seul) ; motif obligatoire pour refuser.
    assert.equal((await call(helper.cookie, `/staff/economy/referral/partners/${pa.id}/decision`, "POST", { action: "APPROVE" })).status, 403);
    assert.equal((await call(boss.cookie, `/staff/economy/referral/partners/${pa.id}/decision`, "POST", { action: "REJECT" })).status, 400);
    const okA = await ok(call(boss.cookie, `/staff/economy/referral/partners/${pa.id}/decision`, "POST", { action: "APPROVE" }));
    assert.match(okA.code, /^[A-HJ-NP-Z2-9]{8}$/);
    const okB = await ok(call(boss.cookie, `/staff/economy/referral/partners/${pb.id}/decision`, "POST", { action: "APPROVE" }));
    const meA = await ok(call(alice.cookie, "/me/referral"));
    assert.equal(meA.partner.code, okA.code);
    assert.equal(meA.open, true);
    assert.deepEqual(meA.paymentsReceived, [], "aucun paiement en Phase 4");

    // 4. Lien de recommandation à l'inscription : attribution automatique de 90 jours ; code inconnu ou auto-parrainage sans effet.
    const carl = await register("carl", { referralCode: okA.code });
    const [att] = await db.query("select * from ika_referral_attributions where prospect_user_id = $1", [carl.id]);
    assert.equal(att.status, "ACTIVE");
    assert.equal(att.origin, "LINK");
    assert.equal(Math.round((new Date(att.expires_at) - Date.now()) / 86_400_000), 90);
    await register("dora", { referralCode: "ZZZZZZZZ" });
    assert.equal((await db.query("select 1 from ika_referral_attributions a join ika_users u on u.id = a.prospect_user_id where u.email = 'dora@test.local'")).length, 0);

    // 5. Premier apporteur : Bob déclare le même prospect (par son téléphone) → refus enregistré avec motif.
    await db.query("update ika_profiles set phone = '+22377001122' where user_id = $1", [carl.id]);
    const lost = await ok(call(bob.cookie, "/referral/prospects", "POST", { name: "Carl", phone: "77 00 11 22", prospectType: "OWNER" }), 201);
    assert.equal(lost.status, "REJECTED");
    assert.match(lost.priorityNote, /premier apporteur/);
    assert.equal((await call(bob.cookie, "/referral/prospects", "POST", { name: "Moi", phone: "76 44 55 66" })).status, 400, "pas d'auto-déclaration");
    const fresh = await ok(call(bob.cookie, "/referral/prospects", "POST", { name: "Edith", phone: "65 00 00 01", prospectType: "TENANT" }), 201);
    assert.equal(fresh.status, "ACTIVE");

    // 6. Commission : activité inactive refusée ; barème réglé par l'équipe (confirmation) ; montant copié du barème, jamais du navigateur.
    const declare = (who, attId, body) => call(who.cookie, `/referral/attributions/${attId}/commissions`, "POST", body);
    assert.equal((await declare(alice, att.id, { activityCode: "OWNER_VERIFIED", evidence: "Titre foncier vérifié par l'équipe" })).status, 400);
    assert.equal((await call(boss.cookie, "/staff/economy/referral/activities/OWNER_VERIFIED", "PUT", { amount: 1000, active: true })).status, 400, "confirmation obligatoire");
    await ok(call(boss.cookie, "/staff/economy/referral/activities/OWNER_VERIFIED", "PUT", { amount: 1000, active: true, confirm: true }));
    await ok(call(boss.cookie, "/staff/economy/referral/activities/RENTAL_CONCLUDED", "PUT", { amount: 5000, active: true, confirm: true }));
    const c1 = await ok(declare(alice, att.id, { activityCode: "OWNER_VERIFIED", evidence: "Titre foncier vérifié par l'équipe", amount: 999999 }), 201);
    assert.equal(c1.amount, 1000);
    assert.equal(c1.status, "PENDING");
    assert.equal((await declare(alice, att.id, { activityCode: "OWNER_VERIFIED", evidence: "Encore une fois" })).status, 409);
    assert.equal((await declare(bob, att.id, { activityCode: "OWNER_VERIFIED", evidence: "Pas mon prospect" })).status, 404);
    assert.equal((await declare(bob, lost.id, { activityCode: "OWNER_VERIFIED", evidence: "Attribution perdue" })).status, 409);
    await ok(call(boss.cookie, "/staff/economy/referral/activities/OWNER_VERIFIED", "PUT", { amount: 2000 }));
    assert.equal(Number((await db.query("select amount from ika_referral_commissions where id = $1", [c1.id]))[0].amount), 1000, "changer le barème ne change pas une déclaration");

    // 7. Validation manuelle (economie.commissions) : jamais automatique ; motif pour bloquer ; tableau de bord à jour.
    assert.equal((await call(helper.cookie, `/staff/economy/referral/commissions/${c1.id}/decision`, "POST", { to: "VALIDATED" })).status, 403);
    assert.equal((await call(boss.cookie, `/staff/economy/referral/commissions/${c1.id}/decision`, "POST", { to: "BLOCKED" })).status, 400);
    await ok(call(boss.cookie, `/staff/economy/referral/commissions/${c1.id}/decision`, "POST", { to: "VALIDATED" }));
    assert.equal((await call(boss.cookie, `/staff/economy/referral/commissions/${c1.id}/decision`, "POST", { to: "REJECTED", note: "Erreur de saisie" })).status, 409, "validée → refusée interdit");
    const dash = await ok(call(alice.cookie, "/me/referral"));
    assert.deepEqual(dash.commissions.validated, [{ currency: "XOF", total: 1000 }]);
    assert.equal(dash.counts.owners, 1, "type déduit de l'activité déclarée");
    const c2 = await ok(declare(bob, fresh.id, { activityCode: "RENTAL_CONCLUDED", evidence: "Bail signé le 28/11, référence B-12" }), 201);
    await ok(call(boss.cookie, `/staff/economy/referral/commissions/${c2.id}/decision`, "POST", { to: "REJECTED", note: "Bail non fourni" }));
    assert.equal((await ok(call(bob.cookie, "/me/referral"))).counts.transactions, 0);

    // 8. Contestations : commission refusée → remise à l'étude ; attribution perdue → priorité rendue, commissions concurrentes bloquées.
    assert.equal((await call(bob.cookie, "/referral/disputes", "POST", { commissionId: c2.id, reason: "court" })).status, 400);
    const d1 = await ok(call(bob.cookie, "/referral/disputes", "POST", { commissionId: c2.id, reason: "Le bail est joint au dossier papier, merci de revoir." }), 201);
    assert.equal((await call(bob.cookie, "/referral/disputes", "POST", { commissionId: c2.id, reason: "Deuxième contestation identique" })).status, 409);
    await ok(call(boss.cookie, `/staff/economy/referral/disputes/${d1.id}/decision`, "POST", { accept: true, note: "Bail retrouvé" }));
    assert.equal((await db.query("select status from ika_referral_commissions where id = $1", [c2.id]))[0].status, "PENDING");
    const c3 = await ok(declare(alice, att.id, { activityCode: "RENTAL_CONCLUDED", evidence: "Location conclue, bail L-7" }), 201);
    const d2 = await ok(call(bob.cookie, "/referral/disputes", "POST", { attributionId: lost.id, reason: "J'ai présenté Carl à l'équipe avant son inscription, preuve par message." }), 201);
    await ok(call(boss.cookie, `/staff/economy/referral/disputes/${d2.id}/decision`, "POST", { accept: true, note: "Messages antérieurs vérifiés" }));
    const states = Object.fromEntries((await db.query("select id, status from ika_referral_attributions where id = any($1)", [[att.id, lost.id]])).map((r) => [r.id, r.status]));
    assert.deepEqual(states, { [att.id]: "REJECTED", [lost.id]: "ACTIVE" });
    assert.equal((await db.query("select status from ika_referral_commissions where id = $1", [c3.id]))[0].status, "BLOCKED");
    assert.equal((await db.query("select status from ika_referral_commissions where id = $1", [c1.id]))[0].status, "VALIDATED", "une commission déjà validée n'est pas retirée en silence");

    // 9. Aucun multiniveau : un partenaire recruté par le lien d'un autre ne lui rapporte rien ; aucune activité de recrutement ; pas de parrain enregistré.
    const fred = await register("fred", { referralCode: okA.code });
    await ok(application(fred, { name: "Fred", phone: "76 99 88 77" }), 201);
    const fredPartner = (await db.query("select id from ika_referral_partners where user_id = $1", [fred.id]))[0];
    await ok(call(boss.cookie, `/staff/economy/referral/partners/${fredPartner.id}/decision`, "POST", { action: "APPROVE" }));
    const columns = (await db.query("select column_name from information_schema.columns where table_name = 'ika_referral_partners'")).map((r) => r.column_name);
    assert.ok(!columns.some((c) => /parent|sponsor|referr|upline/.test(c)), "aucun parrain sur le partenaire");
    assert.ok(!(await db.query("select code from ika_referral_activities")).some((a) => /PARTNER|RECRUIT/.test(a.code)));
    assert.equal((await db.query("select count(*)::int as n from ika_referral_commissions where partner_id = $1", [pa.id]))[0].n, 2, "Alice : seulement ses deux déclarations");

    // 10. Coupures : module fermé → plus aucune action d'apporteur ; suspension → idem.
    await econ("/modules/REFERRAL", { enabled: false });
    assert.equal((await call(bob.cookie, "/referral/prospects", "POST", { name: "Gina", phone: "65 00 00 02" })).status, 403);
    const george = await register("george", { referralCode: okB.code });
    assert.equal((await db.query("select 1 from ika_referral_attributions where prospect_user_id = $1", [george.id])).length, 0, "lien sans effet quand le programme est fermé");
    await econ("/modules/REFERRAL", { enabled: true, confirm: true });
    await ok(call(boss.cookie, `/staff/economy/referral/partners/${pb.id}/decision`, "POST", { action: "SUSPEND", note: "Vérification en cours" }));
    assert.equal((await call(bob.cookie, "/referral/prospects", "POST", { name: "Gina", phone: "65 00 00 02" })).status, 403);

    // 11. Historique et journal d'audit ; retour arrière refusé tant qu'une commission validée existe.
    assert.ok((await db.query("select 1 from ika_referral_events where partner_id = $1", [pa.id])).length >= 4);
    assert.ok((await db.query("select 1 from ika_moderation_audit where action like 'REFERRAL_%'")).length >= 5);
    const down = await readFile(new URL("../scripts/rollback/104_apporteurs_affaires_down.sql", import.meta.url), "utf8");
    await assert.rejects(db.query(down), /commissions validées/);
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
