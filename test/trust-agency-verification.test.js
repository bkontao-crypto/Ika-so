import test from "node:test";
import assert from "node:assert/strict";
import { createTrust } from "../server/services/trust.js";

const pdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n" + "x".repeat(240)).toString("base64");

function accounts() {
  return {
    requireActive: async () => ({ full_name: "Agence Test" }),
    requireStaff: async () => ({ staff_role: "ADMIN" }),
    requirePermission: async (_id, permission) => {
      if (!["trust.proof_review", "trust.agency_badge"].includes(permission)) {
        throw new Error("Permission refusée");
      }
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
  const db = {
    async query(sql, params = []) {
      calls.push({ scope: "db", sql, params });
      if (/select p\.kind from ika_proofs p/.test(sql)) return [{ kind: "AGENCE" }];
      return [];
    },
    async transaction(fn) {
      return fn({ async query(sql, params = []) {
        calls.push({ scope: "tx", sql, params });
        if (/select p\.id, p\.owner_id, p\.listing_id, p\.kind/.test(sql)) {
          return [{ id: "proof-old", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }];
        }
        if (/select id from ika_proofs where owner_id/.test(sql)) return [{ id: "proof-new" }];
        return [];
      } });
    },
  };
  const trust = createTrust({ db }, accounts());
  await assert.rejects(
    trust.decideProof("admin", "proof-old", { action: "ACCEPT", note: "RCCM contrôlé auprès du registre.", agencyName: "Agence Test" }),
    /plus récent/,
  );
  assert.ok(!calls.some((c) => /update ika_proofs/.test(c.sql)));
});

test("seul le dernier RCCM accepté peut rétablir la vérification agence", async () => {
  const calls = [];
  const db = {
    async query(sql, params = []) {
      calls.push({ scope: "db", sql, params });
      if (/select p\.kind from ika_proofs p/.test(sql)) return [{ kind: "AGENCE" }];
      return [];
    },
    async transaction(fn) {
      return fn({ async query(sql, params = []) {
        calls.push({ scope: "tx", sql, params });
        if (/select p\.id, p\.owner_id, p\.listing_id, p\.kind/.test(sql)) {
          return [{ id: "proof-latest", owner_id: "agency", listing_id: null, kind: "AGENCE", status: "PENDING" }];
        }
        if (/select id from ika_proofs where owner_id/.test(sql)) return [{ id: "proof-latest" }];
        if (/update ika_proofs/.test(sql)) return [{ id: "proof-latest" }];
        if (/update ika_profiles/.test(sql)) return [{ user_id: "agency" }];
        return [];
      } });
    },
  };
  const trust = createTrust({ db }, accounts());
  const result = await trust.decideProof("admin", "proof-latest", { action: "ACCEPT", note: "RCCM contrôlé auprès du registre.", agencyName: "Agence Test" });
  assert.equal(result.ok, true);
  assert.ok(calls.some((c) => /update ika_profiles set agency_verified_at = now\(\)/.test(c.sql)));
});


test("justificatif agence : upload privé Supabase et lecture contrôlée par le service", async () => {
  const writes = [];
  const bytes = Buffer.from("%PDF-1.4\\n" + "x".repeat(240));
  const storage = {
    upload: async (input) => {
      writes.push(input);
      return { bucket: input.bucket, objectKey: "trust-proofs/agency/proof.pdf", mimeType: input.mimeType, fileSize: input.buffer.length };
    },
    download: async ({ bucket, objectKey }) => {
      assert.equal(bucket, "private-documents");
      assert.equal(objectKey, "trust-proofs/agency/proof.pdf");
      return { buffer: bytes, mimeType: "application/pdf" };
    },
    remove: async () => true,
  };
  const statements = [];
  const db = {
    async query(sql, params = []) {
      statements.push({ sql, params });
      if (sql.includes("select p.kind, p.file_type, p.file_data")) {
        return [{ kind: "AGENCE", file_type: "application/pdf", file_data: "", listing_id: null, content: Buffer.alloc(0), storage_key: "supabase:private-documents/trust-proofs/agency/proof.pdf" }];
      }
      return [];
    },
    async transaction(fn) {
      return fn({ query: async (sql, params = []) => {
        statements.push({ sql, params });
        if (sql.includes("count(*)::int as n from ika_proofs")) return [{ n: 0 }];
        return [];
      } });
    },
  };
  const svc = createTrust({ db, fileStorage: storage }, accounts());
  const result = await svc.submitProof("agency", { kind: "AGENCE", fileData: pdf });
  assert.equal(result.status, "PENDING");
  assert.equal(writes[0].bucket, "private-documents");
  const stored = statements.find((s) => s.sql.includes("insert into stored_files"));
  assert.ok(stored.params[1].startsWith("supabase:private-documents/"));
  assert.equal(stored.params[4].length, 0);

  const viewed = await svc.viewProof("admin", "proof-1");
  assert.equal(viewed.fileType, "application/pdf");
  assert.equal(Buffer.from(viewed.fileData.split(",")[1], "base64").toString(), bytes.toString());
});
