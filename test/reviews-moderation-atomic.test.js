import test from "node:test";
import assert from "node:assert/strict";
import { createReviews } from "../server/services/reviews.js";
import { forbidden } from "../server/lib/errors.js";

function setup({ review = true, failReports = false, allowed = true } = {}) {
  const committed = [];
  const queries = [];
  const audits = [];
  const db = {
    async query() { throw new Error("Les écritures de modération doivent passer par une transaction."); },
    async transaction(fn) {
      const pending = [];
      const tx = { async query(sql, params = []) {
        queries.push({ sql, params });
        if (/update ika_reviews/.test(sql)) return review ? [{ id: params[0] }] : [];
        if (/select id from ika_reviews/.test(sql)) return review ? [{ id: params[0] }] : [];
        if (/update ika_review_reports/.test(sql)) {
          if (failReports) throw new Error("Échec simulé de mise à jour des signalements");
          pending.push({ sql, params });
          return [];
        }
        throw new Error("Requête inattendue : " + sql);
      } };
      const result = await fn(tx);
      committed.push(...pending);
      return result;
    },
  };
  const accounts = {
    async requirePermission(_id, permission) {
      assert.equal(permission, "moderation.review");
      if (!allowed) throw forbidden("Permission refusée.");
    },
    async audit(...args) { audits.push(args); },
  };
  return { service: createReviews({ db }, accounts), committed, queries, audits };
}

test("masquer un avis et écarter ses signalements dans une seule transaction", async () => {
  const s = setup();
  assert.deepEqual(await s.service.hide("mod1", "rev1"), { ok: true });
  assert.equal(s.queries.length, 2);
  assert.match(s.queries[0].sql, /update ika_reviews set status = 'HIDDEN'/);
  assert.match(s.queries[1].sql, /update ika_review_reports set status = 'DISMISSED'/);
  assert.equal(s.committed.length, 1);
  assert.equal(s.audits.length, 1);
  assert.equal(s.audits[0][1], "HIDE_REVIEW");
  assert.equal(s.audits[0][4] != null, true, "l'audit utilise la transaction");
});

test("un avis absent n'est pas masqué et ne produit aucun audit", async () => {
  const s = setup({ review: false });
  await assert.rejects(s.service.hide("mod1", "missing"), (e) => e.status === 404);
  assert.equal(s.committed.length, 0);
  assert.equal(s.audits.length, 0);
});

test("écarter les signalements vérifie l'existence de l'avis et trace atomiquement", async () => {
  const s = setup();
  assert.deepEqual(await s.service.dismissReports("mod1", "rev1"), { ok: true });
  assert.match(s.queries[0].sql, /for update/i);
  assert.equal(s.committed.length, 1);
  assert.equal(s.audits[0][1], "DISMISS_REVIEW_REPORTS");
  assert.equal(s.audits[0][4] != null, true);
});

test("écarter les signalements d'un avis inexistant renvoie 404 sans audit", async () => {
  const s = setup({ review: false });
  await assert.rejects(s.service.dismissReports("mod1", "missing"), (e) => e.status === 404);
  assert.equal(s.committed.length, 0);
  assert.equal(s.audits.length, 0);
});

test("un échec de mise à jour des signalements annule le masquage et son audit", async () => {
  const s = setup({ failReports: true });
  await assert.rejects(s.service.hide("mod1", "rev1"), /Échec simulé/);
  assert.equal(s.committed.length, 0);
  assert.equal(s.audits.length, 0);
});

test("la permission moderation.review reste obligatoire avant toute transaction", async () => {
  const s = setup({ allowed: false });
  await assert.rejects(s.service.hide("intrus", "rev1"), (e) => e.status === 403);
  await assert.rejects(s.service.dismissReports("intrus", "rev1"), (e) => e.status === 403);
  assert.equal(s.queries.length, 0);
  assert.equal(s.audits.length, 0);
});
