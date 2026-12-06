// Assistant guidé, moteur de dépendances, états vérifiés, concurrence et permissions.
// Base dédiée : les réglages sont globaux et ne doivent pas gêner les tests lancés en parallèle.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Centre des activations : assistant guidé, dépendances serveur, états vérifiés, concurrence", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createApp } = await import("../server/app.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const name = `ika_test_activation_guide_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  const servers = [];
  try {
    await migrate(db, () => {});
    const start = async (env) => {
      const config = getConfig({ NODE_ENV: "test", DATABASE_URL: target.href, BOOTSTRAP_ADMIN: "true", ...env });
      const server = createApp({ services: createServices({ db, config, sendSms: async () => ({}) }), config, health: () => db.query("select 1") }).listen(0, "127.0.0.1");
      servers.push(server);
      await once(server, "listening");
      const base = `http://127.0.0.1:${server.address().port}/api`;
      return async (cookie, path, method = "GET", body) => {
        const r = await fetch(base + path, {
          method,
          headers: { cookie, "user-agent": "Mozilla/5.0 (Linux; Android 14) Mobile", ...(body ? { "content-type": "application/json" } : {}) },
          body: body && JSON.stringify(body),
        });
        return { status: r.status, body: (r.headers.get("content-type") ?? "").includes("json") ? await r.json() : null, cookie: r.headers.get("set-cookie")?.split(";")[0] };
      };
    };
    const call = await start({});
    const register = async (who) => {
      const r = await call("", "/auth/register", "POST", { name: `Essai ${who}`, email: `${who}@test.local`, password: "MotDePasse-Test-1", acceptTerms: true, dataConsent: "essential" });
      assert.equal(r.status, 201, JSON.stringify(r.body));
      return r.cookie;
    };
    const boss = await register("patron");
    const member = await register("membre");
    const get = async (path, c = boss) => (await call(c, path)).body;
    const overview = () => get("/staff/owner/activations");
    const guide = (key) => get(`/staff/owner/activations/${key}/guide`);
    // Les réglages officiels se modifient par leur route dédiée (jamais « main »).
    const saveRules = (patch) => call(boss, "/staff/superadmin-settings/account_rules", "PUT", { value: patch });
    const verify = (key, c = boss) => call(c, `/staff/owner/activations/${key}/verify`, "POST", {});
    const activate = (key, body = {}, c = boss) => call(c, `/staff/owner/activations/${key}/activate`, "POST", body);

    /* ---------- Permissions : la lecture ET les nouveaux points d'entrée restent Superadmin ---------- */
    assert.equal((await call("", "/staff/owner/activations/comments/guide")).status, 401);
    assert.equal((await call(member, "/staff/owner/activations/comments/guide")).status, 403);
    assert.equal((await call(member, "/staff/owner/activations/comments/verify", "POST", {})).status, 403);
    assert.equal((await call(member, "/staff/owner/activations/comments/activate", "POST", {})).status, 403);
    await db.query("update ika_profiles set staff_role = 'ADMIN' where user_id = (select id from ika_users where email = 'membre@test.local')");
    assert.equal((await call(member, "/staff/owner/activations/comments/guide")).status, 403);
    assert.equal((await call(member, "/staff/owner/activations/comments/activate", "POST", {})).status, 403);

    /* ---------- Lecture : registre complet, aucun état « prêt » inventé ---------- */
    const d = await overview();
    assert.equal(d.families.length, 6);
    assert.ok(d.registryVersion >= 1);
    assert.deepEqual(d.registryProblems, []);
    assert.equal(d.capabilities.length, 15);
    assert.deepEqual(d.capabilities.map((c) => c.key).sort(), d.matrix.map((m) => m.key).sort());
    // Aucune capacité ne peut être « ready » sans vérification enregistrée.
    assert.ok(d.capabilities.every((c) => c.state !== "ready"));
    // Les quatre commandes centrales existent ; les autres renvoient à un écran officiel.
    assert.equal(d.switches.length, 4);
    assert.ok(d.elsewhereControls.every((c) => c.central === false && c.screen));
    // Chaque capacité cite sa source de vérité (traçabilité).
    assert.ok(d.capabilities.every((c) => c.sourceOfTruth));

    /* ---------- Assistant : n'affiche que les étapes manquantes, et ne modifie rien ---------- */
    const before = await db.query("select 's' as t, key, value::text from ika_settings union all select 'a', key, value::text from ika_superadmin_settings order by 1, 2");
    const commentsPlan = await guide("comments");
    assert.equal(commentsPlan.key, "comments");
    assert.ok(Array.isArray(commentsPlan.steps) && commentsPlan.steps.length > 0);
    assert.ok(commentsPlan.steps.some((s) => s.kind === "check"));
    assert.ok(commentsPlan.steps.some((s) => s.kind === "protection"), "les protections sont signalées");
    assert.equal(commentsPlan.enabled, true);
    assert.equal((await db.query("select 's' as t, key, value::text from ika_settings union all select 'a', key, value::text from ika_superadmin_settings order by 1, 2")).length, before.length, "l'assistant n'écrit rien");

    /* ---------- Vérification réelle : contrôles exécutés, état « prêt » seulement si tout passe ---------- */
    const verified = await verify("comments");
    assert.equal(verified.status, 200, JSON.stringify(verified.body));
    assert.ok(verified.body.checks.length > 0);
    assert.ok(verified.body.checks.every((c) => c.ok), "tables et base présentes sur une base migrée");
    assert.equal(verified.body.state, "ready");
    const afterVerify = await overview();
    const comments = afterVerify.capabilities.find((c) => c.key === "comments");
    assert.equal(comments.state, "ready", "un contrôle réussi et récent autorise « prêt »");
    assert.ok(comments.verifiedAt);
    // L'audit de vérification est enregistré, sans secret.
    assert.ok((await db.query("select count(*)::int as n from ika_moderation_audit where action = 'ACTIVATION_VERIFY'"))[0].n >= 1);
    // Aucune valeur de configuration sensible n'est renvoyée (seulement présent / absent / invalide).
    const serialized = JSON.stringify(afterVerify);
    assert.ok(!/webhookSecret|apiKey|privateKey|masterKey/.test(serialized), "aucune clé de configuration exposée");
    assert.ok(afterVerify.providers.every((p) => typeof p.detail !== "object"), "les fournisseurs ne renvoient que des libellés");

    /* ---------- Dépendance obligatoire : refus CÔTÉ SERVEUR, même si l'écran l'autorisait ---------- */
    // « Liens vidéo » exige « Découvrir » : on ferme Découvrir par le service officiel.
    assert.equal((await saveRules({ discoverEnabled: false, discoverVideoLinks: false })).status, 200);
    const vPlan = await guide("videoLinks");
    assert.equal(vPlan.ready, false, "la dépendance fermée rend le plan non prêt");
    assert.ok(vPlan.missing.some((m) => m.label.includes("Découvrir")));
    // La commande reste dans l'écran métier : le refus est explicite et documenté.
    const vAct = await activate("videoLinks", {}, boss);
    assert.equal(vAct.status, 403, JSON.stringify(vAct.body));
    assert.match(String(vAct.body?.error ?? ""), /écran métier|officiel/i);

    /* ---------- Fonction non centrale : la commande reste dans l'écran métier ---------- */
    assert.equal((await call(boss, "/staff/owner/activations/securityLog", "PUT", { enabled: false })).status, 403);
    assert.equal((await call(boss, "/staff/owner/activations/securityLog/activate", "POST", {})).status, 403);

    /* ---------- Concurrence : l'état attendu empêche d'écraser un changement ---------- */
    const put = (key, body) => call(boss, `/staff/owner/activations/${key}`, "PUT", body);
    assert.equal((await put("comments", { enabled: false, expected: true })).status, 200);
    const stale = await put("comments", { enabled: false, expected: true });
    assert.equal(stale.status, 409, "une seconde écriture avec le même état attendu est refusée");
    assert.equal((await put("comments", { enabled: true })).status, 200);

    /* ---------- Option facultative : son absence ne bloque jamais l'activation ---------- */
    const premiumPlan = await guide("premium");
    const optionalStep = premiumPlan.steps.find((s) => s.id === "opt:onlinePayment");
    assert.ok(optionalStep, "le paiement en ligne est bien une option");
    assert.equal(optionalStep.blocking, false);
    assert.notEqual(premiumPlan.ready, undefined);
    // Le Premium reste activable même sans paiement en ligne configuré.
    const obs = (await db.query("select value from ika_superadmin_settings where key = 'payments_policy'"))[0]?.value ?? {};
    assert.equal(obs.onlineEnabled ?? false, false);

    /* ---------- Activation guidée d'une commande centrale : contrôlée et journalisée ---------- */
    // On part d'un état désactivé pour observer une vraie activation guidée.
    assert.equal((await put("messaging", { enabled: false })).status, 200);
    const reactivate = await activate("messaging", {}, boss);
    assert.equal(reactivate.status, 200, JSON.stringify(reactivate.body));
    assert.equal(reactivate.body.changed, true);
    assert.equal(reactivate.body.state, "ready");
    const hist = (await overview()).history;
    assert.ok(hist.some((h) => h.key === "messaging" && h.guided === true), "l'activation guidée est identifiée dans l'historique");
    // Le service métier est bien rouvert : la fermeture par module ne s'applique plus.
    const gate = await call("", "/listings/id-inexistant/messages", "POST", { body: "Test" });
    assert.notEqual(gate.status, 403, "la messagerie est de nouveau ouverte");

    // Désactivation guidée impossible si non central : déjà vérifié plus haut.
    // Une capacité déjà activée ne se réactive pas deux fois.
    const again = await activate("messaging", {}, boss);
    assert.equal(again.body.changed, false);

    /* ---------- Impact commercial : confirmation explicite obligatoire ---------- */
    // Le paiement en ligne a un impact financier : sans confirmation, le refus est explicite.
    const pay = await activate("onlinePayment", {}, boss);
    assert.ok([403, 409].includes(pay.status), JSON.stringify(pay.body));
  } finally {
    for (const s of servers) { s.closeAllConnections?.(); s.close(); }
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
