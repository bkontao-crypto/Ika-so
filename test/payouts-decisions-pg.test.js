// TASK-025 / retraits : parcours PostgreSQL réel de vérification, double validation, exécution manuelle et régularisation.
// Base jetable DATABASE_URL_TEST uniquement ; fournisseur « fake » ; aucun transfert ni paiement réel.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { generateCode } from "../server/lib/referral-rules.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Retraits : double validation distincte, écriture PAYOUT atomique, frais et régularisation sans doublon", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");

  const name = `ika_test_payout_decisions_${process.pid}`;
  const adminDb = createDb(url);
  await adminDb.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;

  try {
    await migrate(db, () => {});
    const config = getConfig({
      NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true",
      PAYMENT_PROVIDER: "fake", PAYMENT_WEBHOOK_SECRET: "essai-retraits-decisions",
    });
    const services = createServices({ db, config, sendSms: async () => ({}) });
    const app = createApp({ services, config, health: () => db.query("select 1") });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (cookie, path, method = "GET", body) => {
      const response = await fetch(base + path, {
        method,
        headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) },
        body: body && JSON.stringify(body),
      });
      const type = response.headers.get("content-type") ?? "";
      return {
        status: response.status,
        body: type.includes("json") ? await response.json() : await response.text(),
        cookie: response.headers.get("set-cookie")?.split(";")[0],
      };
    };
    const ok = async (pending, status = 200) => {
      const response = await pending;
      assert.equal(response.status, status, JSON.stringify(response.body));
      return response.body;
    };
    const is = async (pending, status, pattern) => {
      const response = await pending;
      assert.equal(response.status, status, JSON.stringify(response.body));
      if (pattern) assert.match(JSON.stringify(response.body), pattern);
      return response.body;
    };
    const register = async (who) => {
      const response = await call("", "/auth/register", "POST", {
        name: `Essai ${who}`, email: `${who}@test.local`,
        password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential",
      });
      assert.equal(response.status, 201, JSON.stringify(response.body));
      const [row] = await db.query("select id from ika_users where email = $1", [`${who}@test.local`]);
      return { cookie: response.cookie, id: row.id };
    };

    const boss = await register("patron");
    const second = await register("second-superadmin");
    const alice = await register("apporteuse");
    const adminStaff = await register("admin-staff");
    const moderatorStaff = await register("moderator-staff");
    await db.query("update ika_profiles set staff_role = 'SUPERADMIN', superadmin_slot = 'SECONDARY' where user_id = $1", [second.id]);
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [adminStaff.id]);
    await db.query("update ika_profiles set staff_role = 'MODERATOR' where user_id = $1", [moderatorStaff.id]);

    const partnerId = "rpa_decisions_test";
    await db.query(
      `insert into ika_referral_partners
        (id, user_id, code, full_name, phone, country_code, city, address, activity_type, payout_method, terms_version)
       values ($1,$2,$3,$4,'+22370000001','ML','Bamako','','Essai','',1)`,
      [partnerId, alice.id, generateCode(), "Apporteuse de test"],
    );
    await db.query("update ika_referral_partners set status = 'ACTIVE' where id = $1", [partnerId]);
    await db.query(
      `insert into ika_financial_entries
        (entry_type, amount, currency, origin, beneficiary, provider, author, justification, occurred_at)
       values ('PARTNER_COMMISSION', 150000, 'XOF', 'MANUAL', $1, 'fake', 'system', 'Crédit de test isolé', now())`,
      [partnerId],
    );

    const staffPath = "/staff/economy/payouts";
    const requestPath = "/me/payouts";
    await ok(call(boss.cookie, `${staffPath}/settings/switch`, "PUT", { enabled: true, confirm: true }));
    await ok(call(boss.cookie, `${staffPath}/settings/manual`, "PUT", { enabled: true, confirm: true }));

    // Le moyen de paiement reste en attente tant qu'un membre du staff ne l'a pas vérifié.
    const method = await ok(call(alice.cookie, `${requestPath}/method`, "PUT", {
      operator: "ORANGE_MONEY", phone: "+22370000001", holderName: "Apporteuse de test",
    }));
    assert.equal(method.method.status, "PENDING");
    await is(call(adminStaff.cookie, `${staffPath}/methods/${partnerId}/verify`, "POST", {
      decision: "VERIFIED", note: "Contrôle ADMIN interdit", confirm: true,
    }), 403);
    const verified = await ok(call(boss.cookie, `${staffPath}/methods/${partnerId}/verify`, "POST", {
      decision: "VERIFIED", note: "Identité et numéro vérifiés en test", confirm: true,
    }));
    assert.equal(verified.method.status, "VERIFIED");
    assert.equal(verified.method.verifiedAt !== null, true);

    // Le seuil de 100 000 XOF est inclus : une seconde validation indépendante est exigée.
    const request = await ok(call(alice.cookie, `${requestPath}/requests`, "POST", {
      amount: 100000, currency: "XOF", test: true,
    }), 201);
    assert.equal(request.status, "REQUESTED");

    // Matrice HTTP complète des routes staff de retrait : les droits économiques sont SUPERADMIN-only,
    // même si un ADMIN dispose d'une délégation Owner ou si un MODERATOR est membre du staff.
    const deniedRoutes = [
      ["GET", staffPath],
      ["GET", `${staffPath}/settings`],
      ["PUT", `${staffPath}/settings/switch`, { enabled: false, confirm: true }],
      ["PUT", `${staffPath}/settings/manual`, { enabled: false, confirm: true }],
      ["PUT", `${staffPath}/settings/provider`, { enabled: false, confirm: true }],
      ["PUT", `${staffPath}/settings/limits/XOF`, { min: 1000, max: 50000, secondApproval: 20000, confirm: true }],
      ["POST", `${staffPath}/methods/${partnerId}/verify`, { decision: "VERIFIED", note: "Test accès", confirm: true }],
      ["GET", `${staffPath}/${request.id}/history`],
      ["POST", `${staffPath}/${request.id}/approve`, { confirm: true }],
      ["POST", `${staffPath}/${request.id}/second-approve`, { confirm: true }],
      ["POST", `${staffPath}/${request.id}/reject`, { confirm: true, reason: "Test accès" }],
      ["POST", `${staffPath}/${request.id}/execute`, { confirm: true, reference: "TEST-REF", fee: 0 }],
      ["POST", `${staffPath}/${request.id}/provider-execute`, { confirm: true }],
      ["POST", `${staffPath}/${request.id}/provider-check`, { confirm: true }],
      ["POST", `${staffPath}/${request.id}/fail`, { confirm: true, reason: "Test accès" }],
    ];
    const deniedActors = [
      ["USER", alice],
      ["MODERATOR", moderatorStaff],
      ["ADMIN", adminStaff],
    ];
    const eventsBeforeDeniedCalls = (await db.query(
      "select count(*)::int as n from ika_payout_events where request_id = $1", [request.id],
    ))[0].n;
    const journalBeforeDeniedCalls = (await db.query(
      "select count(*)::int as n from ika_financial_entries where payout_request_id = $1", [request.id],
    ))[0].n;
    for (const [role, actor] of deniedActors) {
      for (const [method, path, body] of deniedRoutes) {
        const response = await call(actor.cookie, path, method, body);
        assert.equal(response.status, 403, `${role} doit être refusé sur ${method} ${path}: ${JSON.stringify(response.body)}`);
      }
    }
    const [unchangedRequest] = await db.query("select status from ika_payout_requests where id = $1", [request.id]);
    assert.equal(unchangedRequest.status, "REQUESTED", "aucune décision ne doit être appliquée par un rôle non autorisé");
    assert.equal((await db.query(
      "select count(*)::int as n from ika_payout_events where request_id = $1", [request.id],
    ))[0].n, eventsBeforeDeniedCalls, "aucun événement de retrait ne doit être ajouté");
    assert.equal((await db.query(
      "select count(*)::int as n from ika_financial_entries where payout_request_id = $1", [request.id],
    ))[0].n, journalBeforeDeniedCalls, "aucune écriture financière ne doit être ajoutée");

    await is(call(adminStaff.cookie, `${staffPath}/${request.id}/approve`, "POST", { confirm: true }), 403);

    const approved = await ok(call(boss.cookie, `${staffPath}/${request.id}/approve`, "POST", {
      confirm: true, note: "Première validation de test",
    }));
    assert.equal(approved.status, "APPROVED");
    assert.equal(approved.secondRequired, true);
    assert.equal(approved.secondApprovedBy, null);

    await is(call(boss.cookie, `${staffPath}/${request.id}/second-approve`, "POST", {
      confirm: true, note: "Auto-validation interdite",
    }), 409, /autre personne/);
    await is(call(boss.cookie, `${staffPath}/${request.id}/execute`, "POST", {
      confirm: true, reference: "OM-TEST-0001", fee: 1500,
    }), 409, /seconde validation/);

    await is(call(adminStaff.cookie, `${staffPath}/${request.id}/second-approve`, "POST", {
      confirm: true, note: "ADMIN ne peut pas donner la seconde validation",
    }), 403);
    const secondApproval = await ok(call(second.cookie, `${staffPath}/${request.id}/second-approve`, "POST", {
      confirm: true, note: "Seconde validation indépendante",
    }));
    assert.equal(secondApproval.secondApprovedBy, second.id);

    const paid = await ok(call(boss.cookie, `${staffPath}/${request.id}/execute`, "POST", {
      confirm: true, reference: "OM-TEST-0001", fee: 1500, note: "Versement simulé uniquement",
    }));
    assert.equal(paid.status, "PAID");
    assert.equal(paid.fee, 1500);
    assert.equal(paid.test, true);

    const journal = await db.query(
      `select id, entry_type, amount::int as amount, beneficiary, provider, reverses_id, payout_seq
         from ika_financial_entries where payout_request_id = $1 order by payout_seq`,
      [request.id],
    );
    assert.deepEqual(journal.map((row) => [row.entry_type, row.amount, row.beneficiary, row.provider, row.payout_seq]), [
      ["PAYOUT", -100000, partnerId, "fake", 1],
      ["PROVIDER_FEE", -1500, "IKA", "fake", 3],
    ]);
    await is(call(boss.cookie, `${staffPath}/${request.id}/execute`, "POST", {
      confirm: true, reference: "OM-TEST-0001", fee: 1500,
    }), 409);
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where payout_request_id = $1 and payout_seq = 1", [request.id]))[0].n, 1);

    // Un échec après PAID ne modifie pas l'écriture : il ajoute une contre-écriture liée, une seule fois.
    const failed = await ok(call(boss.cookie, `${staffPath}/${request.id}/fail`, "POST", {
      confirm: true, reason: "Échec confirmé par le contrôle de test",
    }));
    assert.equal(failed.status, "FAILED");
    const finalJournal = await db.query(
      `select id, entry_type, amount::int as amount, reverses_id, payout_seq
         from ika_financial_entries where payout_request_id = $1 order by payout_seq`,
      [request.id],
    );
    assert.deepEqual(finalJournal.map((row) => [row.entry_type, row.amount, row.payout_seq]), [
      ["PAYOUT", -100000, 1],
      ["PAYOUT", 100000, 2],
      ["PROVIDER_FEE", -1500, 3],
    ]);
    assert.equal(String(finalJournal[1].reverses_id), String(finalJournal[0].id));
    await is(call(boss.cookie, `${staffPath}/${request.id}/fail`, "POST", {
      confirm: true, reason: "Rejeu interdit",
    }), 409);
    assert.equal((await db.query("select count(*)::int as n from ika_financial_entries where payout_request_id = $1 and payout_seq = 2", [request.id]))[0].n, 1);

    const events = await db.query(
      "select kind, actor_id from ika_payout_events where request_id = $1 order by id", [request.id],
    );
    assert.deepEqual(events.map((event) => [event.kind, event.actor_id]), [
      ["REQUESTED", alice.id],
      ["APPROVED", boss.id],
      ["SECOND_APPROVED", second.id],
      ["PAID", boss.id],
      ["FAILED", boss.id],
    ]);
    const auditActions = (await db.query("select action from ika_audit where action like 'PAYOUT%' order by id")).map((row) => row.action);
    assert.ok(auditActions.includes("PAYOUTS_ENABLED"));
    assert.ok(auditActions.includes("PAYOUT_MANUAL_ENABLED"));
  } finally {
    server?.closeAllConnections?.();
    server?.close();
    await db.close();
    for (let attempt = 0; ; attempt += 1) {
      try { await adminDb.query(`drop database if exists ${name}`); break; }
      catch (error) {
        if (attempt >= 50) throw error;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    await adminDb.close();
  }
});
