// Planning des visites : report d'un créneau, réponse du visiteur, archivage (server/services/visit-planning.js).
import test from "node:test";
import assert from "node:assert/strict";
import { createVisitPlanning } from "../server/services/visit-planning.js";

const DAY = 24 * 3600 * 1000;
const inDays = (n) => new Date(Date.now() + n * DAY).toISOString();

function make(status = "PENDING") {
  const row = { id: "vr1", requester_id: "visiteur", owner_id: "annonceur", status, proposed_at: inDays(2), title: "Maison à louer", previous: null, archived: { owner: null, requester: null }, answer_note: "" };
  const sent = [];
  const db = {
    async query(rawSql, p = []) {
      const sql = rawSql.replace(/\s+/g, " ").trim();
      if (/^select v\.id, v\.requester_id/.test(sql)) return p[0] === row.id ? [row] : [];
      if (/^update ika_visit_requests set status = 'RESCHEDULED'/.test(sql)) {
        if (!/^(PENDING|ACCEPTED|RESCHEDULED)$/.test(row.status)) return [];
        if (row.status !== "RESCHEDULED") row.previous = row.proposed_at;
        Object.assign(row, { status: "RESCHEDULED", proposed_at: p[1], answer_note: p[2] }); row.archived = { owner: null, requester: null };
        return [{ id: row.id }];
      }
      if (/^update ika_visit_requests set status = \$2/.test(sql)) {
        if (row.status !== "RESCHEDULED" || row.requester_id !== p[3]) return [];
        row.status = p[1]; if (p[2]) row.answer_note = p[2];
        return [{ id: row.id }];
      }
      const arch = /^update ika_visit_requests set (owner|requester)_archived_at = (now\(\)|null) where id = \$1 and status not in/.exec(sql);
      if (arch) {
        if (row.status === "PENDING" || row.status === "RESCHEDULED") return [];
        row.archived[arch[1]] = arch[2] === "null" ? null : "now";
        return [{ id: row.id }];
      }
      throw new Error(`SQL inattendu : ${sql}`);
    },
  };
  const planning = createVisitPlanning({ db, accounts: { requireActive: async () => undefined }, notify: async (userId, n) => { sent.push({ userId, ...n }); return true; } });
  return { row, sent, planning };
}
const status = (code) => (e) => e.status === code;

test("report : l'annonceur propose un autre créneau, l'ancien est gardé et le visiteur est prévenu", async () => {
  const { planning, row, sent } = make("PENDING");
  const old = row.proposed_at;
  const next = inDays(5);
  await planning.reschedule("annonceur", "vr1", { proposedAt: next, note: "Plutôt en fin de semaine" });
  assert.equal(row.status, "RESCHEDULED"); assert.equal(row.proposed_at, next); assert.equal(row.previous, old);
  assert.equal(sent.length, 1); assert.equal(sent[0].userId, "visiteur"); assert.match(sent[0].title, /reportée/);
  // Un second report garde le tout premier créneau comme « ancien ».
  await planning.reschedule("annonceur", "vr1", { proposedAt: inDays(6) });
  assert.equal(row.previous, old);
});

test("report : une visite confirmée peut être reportée ; une visite refusée ou annulée non", async () => {
  const a = make("ACCEPTED"); await a.planning.reschedule("annonceur", "vr1", { proposedAt: inDays(4) }); assert.equal(a.row.status, "RESCHEDULED");
  for (const closed of ["DECLINED", "CANCELLED"]) {
    const b = make(closed);
    await assert.rejects(() => b.planning.reschedule("annonceur", "vr1", { proposedAt: inDays(4) }), status(409));
  }
});

test("report : réservé à l'annonceur, dates contrôlées", async () => {
  const { planning, row } = make("PENDING");
  await assert.rejects(() => planning.reschedule("visiteur", "vr1", { proposedAt: inDays(4) }), status(403));
  await assert.rejects(() => planning.reschedule("annonceur", "vr1", { proposedAt: "pas une date" }), status(400));
  await assert.rejects(() => planning.reschedule("annonceur", "vr1", { proposedAt: new Date(Date.now() + 60_000).toISOString() }), status(400)); // moins d'une heure
  await assert.rejects(() => planning.reschedule("annonceur", "vr1", { proposedAt: inDays(61) }), status(400));
  await assert.rejects(() => planning.reschedule("annonceur", "vr1", { proposedAt: row.proposed_at }), status(400)); // même créneau
  await assert.rejects(() => planning.reschedule("annonceur", "inconnue", { proposedAt: inDays(4) }), status(404));
  assert.equal(row.status, "PENDING");
});

test("réponse au report : accepté = confirmée, refusé = annulée, annonceur prévenu", async () => {
  const a = make("RESCHEDULED"); await a.planning.respond("visiteur", "vr1", { accept: true });
  assert.equal(a.row.status, "ACCEPTED"); assert.equal(a.sent[0].userId, "annonceur"); assert.match(a.sent[0].title, /accepté/);
  const b = make("RESCHEDULED"); await b.planning.respond("visiteur", "vr1", { accept: false });
  assert.equal(b.row.status, "CANCELLED"); assert.match(b.sent[0].title, /refusé/);
});

test("réponse au report : seulement le visiteur, seulement après un report", async () => {
  const a = make("RESCHEDULED");
  await assert.rejects(() => a.planning.respond("annonceur", "vr1", { accept: true }), status(403));
  const b = make("PENDING");
  await assert.rejects(() => b.planning.respond("visiteur", "vr1", { accept: true }), status(409));
});

test("archivage : par personne, impossible tant que la demande est ouverte, restauration possible", async () => {
  const a = make("ACCEPTED");
  await a.planning.archive("visiteur", "vr1", { on: true });
  assert.equal(a.row.archived.requester, "now"); assert.equal(a.row.archived.owner, null); // l'annonceur la voit toujours
  await a.planning.archive("visiteur", "vr1", { on: false });
  assert.equal(a.row.archived.requester, null);
  await assert.rejects(() => a.planning.archive("intrus", "vr1", { on: true }), status(404));
  for (const open of ["PENDING", "RESCHEDULED"]) {
    const b = make(open);
    await assert.rejects(() => b.planning.archive("annonceur", "vr1", { on: true }), status(409));
  }
});
