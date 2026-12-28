// Actions de l'Owner Center : droits, export journalisé, suivi d'un prospect, liste du jour, résumé hebdomadaire.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { cleanPreferences, weekStart } from "../server/services/owner-actions.js";

test("préférences : seuls les réglages connus sont gardés", () => {
  assert.deepEqual(cleanPreferences({ density: "compact", period: 12, pageSize: 25, intrus: "<x>", favorites: ["users", "users", "../x"], hidden: { "users:0": [1, "a", 99], "<bad>": [1] } }),
    { density: "compact", pageSize: 25, favorites: ["users"], hidden: { "users:0": [1] } });
});

test("résumé : la semaine commence le lundi à 07 h (heure du Mali)", () => {
  assert.equal(weekStart(new Date("2026-12-25T10:00:00Z")).toISOString(), "2026-12-21T07:00:00.000Z");
  assert.equal(weekStart(new Date("2026-12-27T23:59:00Z")).toISOString(), "2026-12-21T07:00:00.000Z");
});

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("actions Owner sur une base réelle", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_actions_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true" });
    const mails = [];
    // Le résumé part le lundi à partir de 07 h : un lundi avant 07 h, le test se place à 07 h.
    const clock = () => { const now = new Date(); const start = weekStart(now); return now < start ? start : now; };
    const services = createServices({ db, config, clock, sendSms: async () => ({}), sendEmail: async (m) => { mails.push(m); } });
    server = createApp({ services, config, health: () => db.query("select 1") }).listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const call = async (method, path, cookie = "", body) => {
      const r = await fetch(base + path, { method, headers: { cookie, origin: new URL(base).origin, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, body: await r.json().catch(() => null) };
    };
    const register = async (who) => {
      const r = await fetch(`${base}/auth/register`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" }) });
      assert.equal(r.status, 201);
      return r.headers.get("set-cookie").split(";")[0];
    };
    const boss = await register("patron");
    const member = await register("membre");
    const [{ id: memberId }] = await db.query("select id from ika_users where email = 'membre@test.local'");

    for (const [method, path, body] of [["GET", "/staff/owner/preferences"], ["GET", "/staff/owner/today"], ["GET", "/staff/owner/digest"],
      ["POST", "/staff/owner/exports", { screen: "users", rows: 1, columns: [] }], ["POST", `/staff/owner/audience/${memberId}/follow`, {}]]) {
      assert.equal((await call(method, path, member, body)).status, 403, path);
    }

    assert.equal((await call("PUT", "/staff/owner/preferences", boss, { prefs: { density: "compact" } })).status, 200);
    assert.deepEqual((await call("GET", "/staff/owner/preferences", boss)).body.prefs, { density: "compact" });

    assert.equal((await call("POST", "/staff/owner/exports", boss, { screen: "users", rows: 3, columns: ["Nom"] })).status, 200);
    const [{ n }] = await db.query("select count(*)::int as n from ika_audit where action = 'OWNER_TABLE_EXPORT'");
    assert.equal(n, 1);

    const first = await call("POST", `/staff/owner/audience/${memberId}/follow`, boss, { days: 0 });
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.equal(first.body.created, true);
    const again = await call("POST", `/staff/owner/audience/${memberId}/follow`, boss, { days: 0 });
    assert.equal(again.body.created, false, "une seule fiche par membre");
    const [lead] = await db.query("select contact_phone, user_id from ika_crm_pipeline");
    assert.deepEqual(lead, { contact_phone: null, user_id: memberId });

    const today = await call("GET", "/staff/owner/today", boss);
    assert.equal(today.status, 200, JSON.stringify(today.body));
    assert.deepEqual(today.body.blocks.map((b) => b.key), ["relances", "visites", "expirations", "reclamations"]);
    assert.equal(today.body.blocks[0].total, 1);

    assert.equal((await call("POST", `/staff/owner/pipeline/${first.body.id}/follow-up`, boss, { date: "2026-02-31" })).status, 400);
    assert.equal((await call("POST", `/staff/owner/pipeline/${first.body.id}/follow-up`, boss, { date: null })).status, 200);
    assert.equal((await call("GET", "/staff/owner/today", boss)).body.blocks[0].total, 0);

    // Résumé : désactivé par défaut, rien la semaine de l'activation, puis un seul envoi la semaine suivante.
    assert.equal((await services.ownerActions.runWeeklyDigest()).sent, 0);
    assert.equal((await call("PUT", "/staff/owner/digest", boss, { enabled: true })).status, 200);
    assert.equal((await services.ownerActions.runWeeklyDigest()).sent, 0);
    await db.query("update ika_superadmin_settings set value = jsonb_set(value, '{week}', '\"2000-01-03\"') where key = 'weekly_digest'");
    assert.equal((await services.ownerActions.runWeeklyDigest()).sent, 1);
    assert.equal((await services.ownerActions.runWeeklyDigest()).sent, 0);
    assert.match(mails.at(-1).text, /Nouveaux membres : 1/);
    assert.doesNotMatch(mails.at(-1).text, /membre@test\.local|Essai membre/);

    // Un administrateur ne voit dans « À faire » que ses modules, et jamais le résumé ni l'export.
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = $1", [memberId]);
    await db.query("insert into ika_owner_delegations (user_id, module, granted_by) select $1, 'pipeline', id from ika_users where email = 'patron@test.local'", [memberId]);
    assert.deepEqual((await call("GET", "/staff/owner/today", member)).body.blocks.map((b) => b.key), ["relances"]);
    assert.equal((await call("GET", "/staff/owner/digest", member)).status, 403);
    assert.equal((await call("POST", "/staff/owner/exports", member, { screen: "users", rows: 1, columns: [] })).status, 403);
  } finally {
    server?.closeAllConnections?.(); server?.close();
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
