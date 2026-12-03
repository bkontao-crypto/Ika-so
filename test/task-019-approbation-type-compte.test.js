// TASK-019 : à l'approbation d'une demande « Devenir annonceur », le type réel du compte (account_type) est posé avec la décision.
// Fausse base : on vérifie la logique et le SQL émis (le test PostgreSQL d'agence couvre la lecture du type).
import test from "node:test";
import assert from "node:assert/strict";
import { createAdvertiserApplications } from "../server/services/advertiser-applications.js";

function fakeDb(app) {
  const calls = [];
  const state = { transactions: 0 };
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select \* from ika_advertiser_applications/.test(sql)) return [app];
    if (/select agency_verified_at, agency_name from ika_profiles/.test(sql)) return [{ agency_verified_at: "2026-12-01T00:00:00Z", agency_name: "Agence Awa" }];
    return [];
  };
  return { calls, state, query, transaction: async (fn) => { state.transactions += 1; return fn({ query }); } };
}
const staffAccounts = () => ({
  ensureProfile: async () => ({ account_status: "ACTIVE", full_name: "Awa" }),
  requirePermission: async () => ({ staff_role: "MODERATOR" }),
  audit: async () => undefined,
});
const profileUpdates = (db) => db.calls.filter((c) => /update ika_profiles/.test(c.sql));

test("TASK-019 : approuver une demande d'agence pose account_type = AGENCY", async () => {
  const db = fakeDb({ id: "a1", user_id: "u1", type: "AGENCE", status: "PENDING", display_role_requested: "Agence immobilière", data: { agencyName: "Agence Awa" } });
  const result = await createAdvertiserApplications({ db, accounts: staffAccounts() }).decide("mod", "a1", { action: "APPROVE" });
  assert.equal(result.status, "APPROVED");
  const updates = profileUpdates(db);
  assert.equal(updates.length, 1);
  assert.match(updates[0].sql, /account_type/);
  assert.deepEqual(updates[0].params, ["Agence immobilière", "u1", "AGENCY"]);
});

test("TASK-019 : approuver une demande de particulier pose account_type = OWNER", async () => {
  const db = fakeDb({ id: "a2", user_id: "u2", type: "PARTICULIER", status: "PENDING", display_role_requested: "Propriétaire direct" });
  await createAdvertiserApplications({ db, accounts: staffAccounts() }).decide("mod", "a2", { action: "APPROVE" });
  assert.deepEqual(profileUpdates(db)[0].params, ["Propriétaire direct", "u2", "OWNER"]);
});

test("TASK-019 : la décision et le type du compte sont écrits dans la même transaction", async () => {
  const db = fakeDb({ id: "a3", user_id: "u3", type: "AGENCE", status: "PENDING", display_role_requested: "Agence immobilière", data: { agencyName: "Agence Awa" } });
  await createAdvertiserApplications({ db, accounts: staffAccounts() }).decide("mod", "a3", { action: "APPROVE" });
  assert.equal(db.state.transactions, 1);
  const statusAt = db.calls.findIndex((c) => /update ika_advertiser_applications set status/.test(c.sql));
  const typeAt = db.calls.findIndex((c) => /update ika_profiles/.test(c.sql));
  assert.ok(statusAt >= 0 && typeAt > statusAt, "le statut de la demande est écrit avant le type du compte");
});

test("TASK-019 : refus et demande d'informations ne touchent ni le type ni le libellé du compte", async () => {
  for (const [action, note] of [["REJECT", "Pièces illisibles."], ["NEED_INFO", "Envoyez une pièce d'identité."]]) {
    const db = fakeDb({ id: "a4", user_id: "u4", type: "AGENCE", status: "PENDING", display_role_requested: "Agence immobilière" });
    await createAdvertiserApplications({ db, accounts: staffAccounts() }).decide("mod", "a4", { action, note });
    assert.equal(profileUpdates(db).length, 0, action);
  }
});
