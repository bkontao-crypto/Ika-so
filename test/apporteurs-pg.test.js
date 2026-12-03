// Apporteurs d'affaires (Phase 4, cahier §14 ; socle des migrations 104 et 105) sur PostgreSQL + Express réels.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createHmac } from "node:crypto";

const url = process.env.DATABASE_URL_TEST;
const SECRET = "essai-apporteurs";
const agencyPdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n" + "x".repeat(400)).toString("base64");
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

    const referral = (path, method, payload, who = boss) => call(who.cookie, `/staff/economy/referral${path}`, method, payload);
    const application = (who, extra = {}) => call(who.cookie, "/referral/apply", "POST", {
      name: "Alice Apporteuse", phone: "76 11 22 33", country: "ML", city: "Bamako", activityType: "Agent indépendant", payoutMethod: "Mobile Money", rulesVersion: 1, ...extra });
    const advertiser = async (who, type) => {
      const a = await ok(call(who.cookie, "/me/advertiser-applications", "POST", {
        type, fullName: "Prospect Essai", phone: "76 00 00 00", city: "Bamako",
        agencyName: type === "AGENCE" ? "Agence Essai" : undefined,
      }), 201);
      if (type === "AGENCE") {
        // Option C : l'approbation sans RCCM accepté est refusée, puis réussit après contrôle.
        await assert.rejects(
          services.advertiserApplications.decide(boss.id, a.id, { action: "APPROVE" }),
          (error) => error.status === 409,
        );
        const proof = await ok(call(who.cookie, "/me/proofs", "POST", { kind: "AGENCE", fileData: agencyPdf }), 201);
        await services.trust.decideProof(boss.id, proof.id, {
          action: "ACCEPT", note: "RCCM contrôlé auprès du registre.", agencyName: "Agence Essai",
        });
      }
      await services.advertiserApplications.decide(boss.id, a.id, { action: "APPROVE" });
      return a;
    };
    // Commande payée directement en base : le cycle de paiement est couvert par commandes-pg ; ici, seul le raccord compte.
    const paidOrder = async (who, ref, total = 10000, minutes = 0) => {
      await db.query(`insert into ika_commercial_orders (id, reference, user_id, module_code, status, country_code, currency, total_amount, terms_version, paid_at)
        values ($1, $1, $2, 'SUBSCRIPTIONS', 'PAID', 'ML', 'XOF', $3, 0, now() - make_interval(mins => $4))`, [ref, who.id, total, minutes]);
      return ref;
    };
    const commissions = (partnerId) => db.query("select * from ika_referral_commissions where partner_id = $1 order by created_at", [partnerId]);

    // 1. Tout fermé par défaut ; aucun barème ni règlement n'est inventé.
    assert.equal((await ok(call(alice.cookie, "/referral/rules"))).open, false);
    assert.equal((await application(alice)).status, 403);
    assert.equal((await db.query("select 1 from ika_referral_rates")).length, 0);
    assert.equal((await ok(referral("", "GET"))).settings.attributionDays, 30, "valeur du socle de main");

    // 2. Ouverture : général + module ; tant que le règlement n'est pas publié, pas d'inscription.
    await econ("/global", { enabled: true, confirm: true });
    await econ("/modules/REFERRAL", { enabled: true, confirm: true });
    await econ("/modules/REFERRAL/categories/PARTNER", { enabled: true, confirm: true });
    assert.equal((await application(alice)).status, 403, "règlement non publié");
    assert.equal((await referral("/settings", "PUT", { rulesText: "court" })).status, 400);
    await ok(referral("/settings", "PUT", { rulesText: "Règlement d'essai fourni par le propriétaire de la plateforme." }));
    assert.equal((await application(alice, { rulesVersion: 0 })).status, 400, "règlement en vigueur obligatoire");
    const pa = await ok(application(alice), 201);
    assert.equal(pa.status, "PENDING");
    assert.equal(pa.code, null, "code non communiqué avant validation");
    assert.equal((await application(alice)).status, 409);
    const pb = await ok(application(bob, { name: "Bob Apporteur", phone: "76 44 55 66" }), 201);

    // 3. Validation par l'équipe ; motif obligatoire pour refuser.
    assert.equal((await referral(`/partners/${pa.id}/decision`, "POST", { action: "APPROVE" }, helper)).status, 403);
    assert.equal((await referral(`/partners/${pa.id}/decision`, "POST", { action: "REJECT" })).status, 400);
    const okA = await ok(referral(`/partners/${pa.id}/decision`, "POST", { action: "APPROVE" }));
    assert.match(okA.code, /^[A-HJ-NP-Z2-9]{8}$/);
    const okB = await ok(referral(`/partners/${pb.id}/decision`, "POST", { action: "APPROVE" }));
    assert.ok((await services.monetization.categoriesOf(alice.id)).includes("PARTNER"));

    // 4. Lien à l'inscription : 30 jours ; un code inconnu n'empêche pas l'inscription.
    const carl = await register("carl", { referralCode: okA.code });
    const [att] = await db.query("select * from ika_referral_attributions where prospect_user_id = $1", [carl.id]);
    assert.equal(att.status, "ACTIVE");
    assert.equal(att.origin, "LINK");
    assert.equal(Math.round((new Date(att.valid_until) - new Date(att.attributed_at)) / 86_400_000), 30);
    const dora = await register("dora", { referralCode: "ZZZZZZZZ" });
    assert.equal((await db.query("select 1 from ika_referral_attributions where prospect_user_id = $1", [dora.id])).length, 0);

    // 5. Premier apporteur ; refus journalisé une seule fois ; pas d'auto-parrainage ; aucune identité du prospect transmise.
    const claim = (who, code) => call(who.cookie, "/referral/claim", "POST", { code });
    assert.equal((await claim(carl, okB.code)).status, 409);
    assert.equal((await claim(carl, okB.code)).status, 409);
    assert.equal((await claim(alice, okA.code)).status, 400);
    const dashB = await ok(call(bob.cookie, "/me/referral"));
    const lost = dashB.history.filter((e) => e.kind === "CLAIM_REJECTED");
    assert.equal(lost.length, 1);
    assert.match(lost[0].note, /premier apporteur/);
    const dashA = await ok(call(alice.cookie, "/me/referral"));
    assert.ok(!JSON.stringify([dashA, dashB]).includes(carl.id), "identifiant du prospect jamais transmis");

    // 6. Barème : confirmation explicite, devise du pays ; sans barème actif, aucune commission.
    const rate = (body, who = boss) => referral("/rates", "PUT", body, who);
    assert.equal((await rate({ activity: "OWNER_REFERRED", country: "ML", amount: 1000, active: true })).status, 400, "confirmation obligatoire");
    assert.equal((await rate({ activity: "RECRUTEMENT", country: "ML", amount: 1000 })).status, 400, "aucune activité de recrutement");
    assert.equal((await rate({ activity: "OWNER_REFERRED", country: "ML", amount: 10.5 })).status, 400);
    assert.equal((await rate({ activity: "OWNER_REFERRED", country: "ML", amount: 1000 }, helper)).status, 403);
    const set = await ok(rate({ activity: "OWNER_REFERRED", country: "ML", amount: 1000, active: true, confirm: true }));
    assert.equal(set.currency, "XOF");

    // 7. Demande annonceur d'un particulier approuvée → commission en attente, montant du barème, une seule.
    const app1 = await advertiser(carl, "PARTICULIER");
    let list = await commissions(pa.id);
    assert.equal(list.length, 1);
    assert.deepEqual([list[0].activity, list[0].status, Number(list[0].amount), list[0].source_id], ["OWNER_REFERRED", "PENDING", 1000, app1.id]);
    await services.referrals.onAdvertiserApproved({ id: app1.id, type: "PARTICULIER", user_id: carl.id });
    assert.equal((await commissions(pa.id)).length, 1, "pas de double commission");
    await ok(rate({ activity: "OWNER_REFERRED", country: "ML", amount: 2000 }));
    assert.equal(Number((await commissions(pa.id))[0].amount), 1000, "changer le barème ne change pas une commission");
    assert.equal((await claim(carl, okB.code)).status, 409);

    // 8. Validation manuelle.
    const c1 = list[0].id;
    const decide = (cid, body, who = boss) => referral(`/commissions/${cid}/decision`, "POST", body, who);
    assert.equal((await decide(c1, { to: "VALIDATED" }, helper)).status, 403);
    assert.equal((await decide(c1, { to: "BLOCKED" })).status, 400);
    await ok(decide(c1, { to: "VALIDATED" }));
    assert.equal((await decide(c1, { to: "CANCELLED", note: "Erreur de saisie" })).status, 409);
    assert.deepEqual((await ok(call(alice.cookie, "/me/referral"))).commissions.validated, [{ currency: "XOF", total: 1000 }]);

    // 9. Agence : première commande payée seulement ; remboursement → commission bloquée et plus jamais validable.
    await ok(rate({ activity: "AGENCY_CLIENT", country: "ML", amount: 5000, active: true, confirm: true }));
    const gina = await register("gina", { referralCode: okB.code });
    await advertiser(gina, "AGENCE");
    assert.equal((await commissions(pb.id)).length, 0, "l'approbation d'une agence ne suffit pas");
    await services.referrals.onOrderPaid(await paidOrder(gina, "CMD-GRATUITE", 0, 10));
    assert.equal((await commissions(pb.id)).length, 0);
    // Parcours RÉEL : commande du catalogue, paiement d'essai, notification signée du fournisseur (raccords orders.js).
    const hook = async (payload) => {
      const raw = JSON.stringify(payload);
      const r = await fetch(`${base}/payments/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-ika-signature": createHmac("sha256", SECRET).update(raw).digest("hex") }, body: raw });
      assert.equal(r.status, 200, await r.text());
    };
    await ok(call(boss.cookie, "/staff/economy/products", "PUT", { code: "VERIF_AG", name: "Vérification d'agence", module: "VERIFICATION", country: "ML", currency: "XOF", pricingMode: "FIXED", amount: 2500, durationDays: 30, conditions: "Conditions d'essai" }));
    await ok(call(boss.cookie, "/staff/economy/products/VERIF_AG/active", "PUT", { active: true, confirm: true }));
    await econ("/modules/VERIFICATION", { enabled: true, confirm: true });
    for (const k of ["STANDARD", "ADVERTISER", "AGENCY"]) await econ(`/modules/VERIFICATION/categories/${k}`, { enabled: true, confirm: true });
    await econ("/modules/VERIFICATION/countries/ML", { enabled: true, confirm: true });
    await ok(call(boss.cookie, "/staff/superadmin-settings/payments_policy", "PUT", { value: { onlineEnabled: true } }));
    // Sans numéro confirmé exigé : cette condition est couverte par les tests des paiements.
    await db.query("update ika_profiles set phone = '+22365000009', phone_verified_at = now() where user_id = $1", [gina.id]).catch(() => undefined);
    const order = await ok(call(gina.cookie, "/orders", "POST", { country: "ML", productCode: "VERIF_AG", termsVersion: 1 }), 201);
    const paying = await ok(call(gina.cookie, `/orders/${order.id}/pay`, "POST", {}));
    const [{ provider_ref: ref }] = await db.query("select provider_ref from ika_payments where id = $1", [paying.payment.id]);
    assert.equal((await commissions(pb.id)).length, 0, "aucune commission avant la confirmation du fournisseur");
    await hook({ eventId: "ev-1", providerRef: ref, status: "PAID", amountXof: 2500 });
    const first = order.id;
    assert.equal((await commissions(pb.id)).length, 1, "commission créée par la notification du fournisseur");
    await services.referrals.onOrderPaid(first);
    await services.referrals.onOrderPaid(first);
    await services.referrals.onOrderPaid(await paidOrder(gina, "CMD-SECONDE"));
    list = await commissions(pb.id);
    assert.equal(list.length, 1);
    assert.deepEqual([list[0].activity, Number(list[0].amount), list[0].source_id], ["AGENCY_CLIENT", 5000, first]);
    await hook({ eventId: "ev-2", providerRef: ref, status: "REFUNDED", amountXof: 2500, refundRef: "R-1" });
    assert.equal((await commissions(pb.id))[0].status, "BLOCKED");
    assert.equal((await decide(list[0].id, { to: "VALIDATED" })).status, 409);

    // 10. Contestations : commission remise à l'étude ; revendication perdue acceptée → attribution transférée, validée conservée.
    const open = (who, body) => call(who.cookie, "/referral/disputes", "POST", body);
    assert.equal((await open(bob, { commissionId: list[0].id, reason: "court" })).status, 400);
    assert.equal((await open(alice, { commissionId: list[0].id, reason: "Cette commission n'est pas la mienne." })).status, 404);
    const d1 = await ok(open(bob, { commissionId: list[0].id, reason: "Le remboursement est une erreur, merci de revoir." }), 201);
    assert.equal((await open(bob, { commissionId: list[0].id, reason: "Deuxième contestation identique" })).status, 409);
    await ok(referral(`/disputes/${d1.id}/decision`, "POST", { accept: true, note: "Dossier revu" }));
    assert.equal((await commissions(pb.id))[0].status, "PENDING");
    const d2 = await ok(open(bob, { claimId: lost[0].id, reason: "J'ai présenté Carl avant son inscription, preuve par message." }), 201);
    await ok(referral(`/disputes/${d2.id}/decision`, "POST", { accept: true, note: "Messages antérieurs vérifiés" }));
    const states = await db.query("select partner_id, status, origin from ika_referral_attributions where prospect_user_id = $1 order by created_at", [carl.id]);
    assert.deepEqual(states.map((r) => [r.partner_id, r.status, r.origin]), [[pa.id, "CANCELLED", "LINK"], [pb.id, "ACTIVE", "STAFF"]]);
    assert.equal((await commissions(pa.id))[0].status, "VALIDATED", "une commission validée n'est pas retirée en silence");

    // 11. Coupures : module fermé ou apporteur suspendu → plus aucune attribution ni commission.
    await econ("/modules/REFERRAL", { enabled: false });
    assert.equal((await claim(dora, okA.code)).status, 403);
    const hugo = await register("hugo", { referralCode: okB.code });
    assert.equal((await db.query("select 1 from ika_referral_attributions where prospect_user_id = $1", [hugo.id])).length, 0);
    await econ("/modules/REFERRAL", { enabled: true, confirm: true });
    const ines = await register("ines", { referralCode: okB.code });
    await ok(referral(`/partners/${pb.id}/decision`, "POST", { action: "SUSPEND", note: "Vérification en cours" }));
    await advertiser(ines, "PARTICULIER");
    assert.equal((await db.query("select 1 from ika_referral_commissions where prospect_user_id = $1", [ines.id])).length, 0);
    assert.equal((await claim(dora, okB.code)).status, 404);
    assert.ok((await db.query("select 1 from ika_moderation_audit where action like 'REFERRAL_%'")).length >= 5);

    // 12. Supprimer le compte d'un apporteur reste possible (aucune clé étrangère bloquante) ; retours arrière 109 (moyens de paiement des
    // retraits, clé étrangère vers les apporteurs), 105 puis 104, puis remigration.
    await db.query("delete from ika_users where id = $1", [bob.id]);
    assert.equal((await db.query("select 1 from ika_referral_disputes")).length, 0);
    for (const f of ["109_demandes_retrait_down.sql", "105_apporteurs_contestations_down.sql", "104_apporteurs_down.sql"]) await db.query(await readFile(new URL(`../scripts/rollback/${f}`, import.meta.url), "utf8"));
    await migrate(db, () => {});
    assert.equal((await db.query("select 1 from ika_referral_disputes")).length, 0);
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
