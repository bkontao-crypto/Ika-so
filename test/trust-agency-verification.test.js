import test from "node:test";
import assert from "node:assert/strict";
import { createTrust } from "../server/services/trust.js";

const pdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n" + "x".repeat(240)).toString("base64");

function accounts() {
  return {
    requireActive: async () => ({ full_name: "Agence Test" }),
    requireStaff: async () => ({ staff_role: "ADMIN" }),
    requirePermission: async (_id, permission) => {
      if (permission !== "trust.agency_badge") throw new Error("Permission refusée");
      return { staff_role: "ADMIN" };
    },
    audit: async () => {},
  };
}

test("nouveau RCCM : l'ancienne vérification agence est invalidée dans la même transaction", async () => {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (sql.includes("count(*)::int as n from ika_proofs")) return [{ n: 0 }];
    return [];
  };
  const db = { query, transaction: async (fn) => fn({ query }) };
  const trust = createTrust({ db }, accounts());
  const result = await trust.submitProof("agency", { kind: "AGENCE", fileData: pdf });
  assert.equal(result.status, "PENDING");
  assert.ok(calls.some((c) => /update ika_profiles set agency_verified_at = null, agency_name = null/.test(c.sql)));
  assert.ok(calls.some((c) => /insert into ika_proofs/.test(c.sql)));
});

test("un ancien RCCM ne peut pas rétablir la vérification si un justificatif plus récent existe", async () => {
  const calls = [];
  const db = { async query(sql, params = []) {
    calls.push({ sql, params });
    if (/select p\.id, p\.owner_id, p\.listing_id, p\.kind/.test(sql)) {
      return [{ id: "proof-old", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }];
    }
    if (/select id from ika_proofs where owner_id/.test(sql)) return [{ id: "proof-new" }];
    return [];
  }, transaction: async (fn) => fn({ query: async (sql, params = []) => { calls.push({ sql, params }); return sql.includes("select id from ika_proofs where owner_id") ? [{ id: "proof-new" }] : sql.includes("select p.id, p.owner_id, p.listing_id, p.kind, p.status") ? [{ id: "proof-old", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }] : []; } }) };
  const trust = createTrust({ db }, accounts());
  await assert.rejects(
    trust.decideProof("admin", "proof-old", { action: "ACCEPT", note: "RCCM contrôlé auprès du registre.", agencyName: "Agence Test" }),
    /plus récent/,
  );
  assert.ok(!calls.some((c) => /update ika_proofs/.test(c.sql)));
});

test("seul le dernier RCCM accepté peut rétablir la vérification agence", async () => {
  const calls = [];
  const db = { async query(sql, params = []) {
    calls.push({ sql, params });
    if (/select p\.id, p\.owner_id, p\.listing_id, p\.kind/.test(sql)) {
      return [{ id: "proof-latest", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }];
    }
    if (/select id from ika_proofs where owner_id/.test(sql)) return [{ id: "proof-latest" }];
    if (/update ika_proofs/.test(sql)) return [{ id: "proof-latest" }];
    return [];
  }, transaction: async (fn) => fn({ query: async (sql, params = []) => { calls.push({ sql, params }); if (/select id from ika_proofs where owner_id/.test(sql)) return [{ id: "proof-latest" }]; if (/select p.id, p.owner_id, p.listing_id, p.kind, p.status/.test(sql)) return [{ id: "proof-latest", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }]; if (/update ika_proofs/.test(sql)) return [{ id: "proof-latest" }]; if (/update ika_profiles set agency_verified_at = now/.test(sql)) return [{ user_id: "agency" }]; return []; } }) };
  const trust = createTrust({ db }, accounts());
  const result = await trust.decideProof("admin", "proof-latest", { action: "ACCEPT", note: "RCCM contrôlé auprès du registre.", agencyName: "Agence Test" });
  assert.equal(result.ok, true);
  assert.ok(calls.some((c) => /update ika_profiles set agency_verified_at = now\(\)/.test(c.sql)));
});
