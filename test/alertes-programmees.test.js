import test from "node:test";
import assert from "node:assert/strict";
import { createAlerts, effectiveStatus } from "../server/services/alerts.js";

const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
test("statut affiché : expirée d'après la date de fin, programmée avant le début, pause conservée", () => {
  assert.equal(effectiveStatus({ status: "ACTIVE", starts_on: day(-5), ends_on: day(-1) }), "EXPIRED");
  assert.equal(effectiveStatus({ status: "ACTIVE", starts_on: day(2), ends_on: day(9) }), "SCHEDULED");
  assert.equal(effectiveStatus({ status: "ACTIVE", starts_on: day(-1), ends_on: day(3) }), "ACTIVE");
  assert.equal(effectiveStatus({ status: "PAUSED", starts_on: null, ends_on: null }), "PAUSED");
  assert.equal(effectiveStatus({ status: "ACTIVE", starts_on: null, ends_on: null }), "ACTIVE");
});

function mk({ rules = {}, existing = 0 } = {}) {
  const inserts = [], hist = [];
  const db = { query: async (sql, a = []) => {
    if (/count\(\*\)::int as n from ika_saved_searches/.test(sql)) return [{ n: existing }];
    if (/insert into ika_saved_searches/.test(sql)) { inserts.push(a); return []; }
    if (/insert into ika_alert_history/.test(sql)) { hist.push(a[4]); return []; }
    return [];
  } };
  const svc = createAlerts({ db, accounts: { requireActive: async () => ({}) }, rules: { official: async () => ({ alertsEnabled: true, alertsMaxPerUser: 10, alertsMaxDays: 90, ...rules }) }, moderationAudit: null, engagement: {} });
  return { svc, inserts, hist };
}
test("création : dates obligatoires ensemble, fin après début, durée max, prix cohérents", async () => {
  const { svc } = mk();
  await assert.rejects(svc.create("u", { startsOn: day(0), filters: { category: "Maison" } }), /date de fin/);
  await assert.rejects(svc.create("u", { endsOn: day(5), filters: { category: "Maison" } }), /date de début/);
  await assert.rejects(svc.create("u", { startsOn: day(5), endsOn: day(2), filters: {} }), /après la date de début/);
  await assert.rejects(svc.create("u", { startsOn: day(0), endsOn: day(120), filters: {} }), /90 jours/);
  await assert.rejects(svc.create("u", { startsOn: day(0), endsOn: day(5), filters: { minPrice: 300, maxPrice: 100 } }), /minimum dépasse/);
});
test("création valide : critères vides = sans restriction, historique tracé ; plafond et interrupteur respectés", async () => {
  const { svc, inserts, hist } = mk();
  const out = await svc.create("u", { startsOn: day(0), endsOn: day(30), filters: {} });
  assert.equal(out.label, "Toutes les annonces"); assert.equal(inserts.length, 1); assert.deepEqual(hist, ["CREATED"]);
  await assert.rejects(mk({ existing: 10 }).svc.create("u", { startsOn: day(0), endsOn: day(5), filters: {} }), /déjà 10 alertes/);
  await assert.rejects(mk({ rules: { alertsEnabled: false } }).svc.create("u", { startsOn: day(0), endsOn: day(5), filters: {} }), /indisponibles/);
});

test("file quotidienne : suspension sans perte puis reprise après réactivation", async () => {
  const { createEngagement } = await import("../server/services/engagement.js");
  const queries = [];
  let enabled = false;
  const db = {
    transaction: async (fn) => fn({ query: async (sql) => {
      queries.push(sql);
      if (/pg_try_advisory_xact_lock/.test(sql)) return [{ ok: true }];
      if (/select distinct p.user_id from ika_alert_pending/.test(sql)) return [];
      throw new Error("La file ne doit pas être modifiée par un chemin inattendu.");
    } }),
  };
  const engagement = createEngagement({ db }, {}, { alertsEnabled: async () => enabled });
  assert.deepEqual(await engagement.flushDigests(), { sent: 0, suspended: true });
  assert.equal(queries.length, 1);
  enabled = true;
  assert.deepEqual(await engagement.flushDigests(), { sent: 0 });
  assert.equal(queries.length, 3);
  assert.match(queries[2], /select distinct p.user_id from ika_alert_pending/);
});


test("file quotidienne : les éléments en attente survivent à la suspension, sont livrés une fois à la reprise", async () => {
  const { createEngagement } = await import("../server/services/engagement.js");
  let enabled = false;
  let pending = [{ user_id: "u1", listing_id: "l1", label: "Recherche Bamako", created_at: new Date() }];
  const notifications = [];
  const queries = [];
  const db = {
    transaction: async (fn) => fn({ query: async (sql, args = []) => {
      queries.push(sql);
      if (/pg_try_advisory_xact_lock/.test(sql)) return [{ ok: true }];
      if (/select distinct p.user_id from ika_alert_pending/.test(sql)) {
        return pending.length ? [{ user_id: "u1" }] : [];
      }
      if (/with gone as \(delete from ika_alert_pending/.test(sql)) {
        const taken = pending.filter((p) => p.user_id === args[0]);
        pending = pending.filter((p) => p.user_id !== args[0]);
        return taken.map((p) => ({ id: p.listing_id, title: "Terrain à Bamako", neighborhood: "Bamako", label: p.label }));
      }
      if (/insert into ika_notifications/.test(sql)) { notifications.push(args); return []; }
      if (/update ika_alert_prefs set last_digest_at/.test(sql)) return [];
      throw new Error(`Requête inattendue : ${sql}`);
    } })
  };
  const engagement = createEngagement({ db }, {}, { alertsEnabled: async () => enabled });

  assert.deepEqual(await engagement.flushDigests(), { sent: 0, suspended: true });
  assert.equal(pending.length, 1, "la suspension ne doit ni supprimer ni consommer la file");
  assert.equal(notifications.length, 0);

  enabled = true;
  assert.deepEqual(await engagement.flushDigests(), { sent: 1 });
  assert.equal(pending.length, 0, "la reprise consomme l’élément traité dans la transaction");
  assert.equal(notifications.length, 1, "une seule notification interne doit être créée");
  assert.equal(notifications[0][1], "u1");
  assert.equal(notifications[0][2], "Nouvelle annonce : Terrain à Bamako");
  assert.match(queries.find((sql) => /insert into ika_notifications/.test(sql)), /\x27SEARCH_DIGEST\x27/);

  assert.deepEqual(await engagement.flushDigests(), { sent: 0 });
  assert.equal(notifications.length, 1, "un second passage ne doit pas créer de doublon");
});