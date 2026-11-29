import test from "node:test";
import assert from "node:assert/strict";
import { createGeo } from "../server/services/geo.js";
import { createDiscover } from "../server/services/discover.js";

// Écarts E1 et E2 : une annonce échue ne doit plus apparaître dans la carte publique ni dans Découvrir,
// sans attendre le passage de la tâche d'expiration (le statut peut rester PUBLISHED jusqu'à une minute).

test("carte : la lecture publique exclut les annonces échues (expires_at)", async () => {
  const sqls = [];
  const db = { query: async (sql) => { sqls.push(sql); return []; } };
  const geo = createGeo({ db }, {});
  const r = await geo.getPublic("L1");
  assert.equal(r.geo, null);
  assert.match(sqls[0], /l\.expires_at is null or l\.expires_at > now\(\)/);
});

test("Découvrir : republier une annonce échue est refusé, la requête exclut les annonces échues", async () => {
  const sqls = [];
  const db = { query: async (sql) => { sqls.push(sql); return []; } };
  const svc = createDiscover({
    db,
    accounts: { ensureProfile: async () => ({}), assertCanPublish: () => {}, requireVerifiedPhone: async () => {} },
    rules: { official: async () => ({ discoverEnabled: true, discoverMaxPhotos: 0, discoverPostsPerDay: 5, discoverRequirePhone: false, discoverVideoLinks: false }) },
    engagement: {}, moderationAudit: null, requestsHub: null,
  });
  await assert.rejects(svc.create("u1", { content: "x", shared: { type: "LISTING", id: "L1" } }), (e) => e.status === 404);
  assert.match(sqls[0], /expires_at is null or expires_at > now\(\)/);
});
