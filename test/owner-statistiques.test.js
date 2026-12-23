// Statistiques Owner : chaque écran répond sur une base réelle, les droits sont respectés, aucun contact n'est exposé.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Statistiques Owner : tous les écrans, permissions et connaissance des membres", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const { SCREENS } = await import("../server/services/insights.js");
  const name = `ika_test_statistiques_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  let server;
  try {
    await migrate(db, () => {});
    const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true" });
    server = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") }).listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const get = async (path, cookie = "") => { const r = await fetch(base + path, { headers: { cookie } }); return { status: r.status, body: await r.json() }; };
    const register = async (who) => {
      const r = await fetch(`${base}/auth/register`, { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" }) });
      assert.equal(r.status, 201);
      return r.headers.get("set-cookie").split(";")[0];
    };
    const boss = await register("patron");
    const member = await register("membre");

    for (const id of Object.keys(SCREENS)) {
      const r = await get(`/staff/owner/insights/${id}?days=30`, boss);
      assert.equal(r.status, 200, `${id} : ${JSON.stringify(r.body)}`);
      assert.equal(r.body.values.length, 30);
    }
    assert.equal((await get("/staff/owner/insights/users", "")).status, 401);
    assert.equal((await get("/staff/owner/insights/users", member)).status, 403);
    assert.equal((await get("/staff/owner/audience", member)).status, 403);
    assert.equal((await get("/staff/owner/insights/inconnu", boss)).status, 404);
    assert.equal((await get("/staff/owner/audience?days=12", boss)).status, 400);

    // Un administrateur ne voit que les écrans qui lui sont délégués, jamais la liste des membres.
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = (select id from ika_users where email = 'membre@test.local')");
    assert.equal((await get("/staff/owner/insights/users", member)).status, 403);
    await db.query("insert into ika_owner_delegations (user_id, module, granted_by) select m.id, 'users', b.id from ika_users m, ika_users b where m.email = 'membre@test.local' and b.email = 'patron@test.local'");
    assert.equal((await get("/staff/owner/insights/users", member)).status, 200);
    assert.equal((await get("/staff/owner/insights/payments", member)).status, 403);
    assert.equal((await get("/staff/owner/audience", member)).status, 403);

    await register("client");
    const a = await get("/staff/owner/audience?days=7", boss);
    assert.equal(a.status, 200, JSON.stringify(a.body));
    assert.equal(a.body.totals.members, 1, "le personnel n'est pas compté comme membre");
    assert.equal(a.body.funnel[0].value, 1);
    assert.doesNotMatch(JSON.stringify(a.body), /@test\.local/, "aucune adresse e-mail ne doit sortir");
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
