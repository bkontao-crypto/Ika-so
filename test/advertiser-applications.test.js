// Demandes annonceur et restriction de publication : fausse base, on vérifie la logique et le SQL émis.
import test from "node:test";
import assert from "node:assert/strict";
import { createAdvertiserApplications } from "../server/services/advertiser-applications.js";
import { createAccounts } from "../server/services/accounts.js";

function fakeDb(handlers = []) {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/information_schema\.tables/.test(sql)) {
      return [
        "stored_files", "ika_listings", "ika_listing_photos", "ika_proofs", "ika_transaction_proofs",
        "ika_advertiser_applications", "ika_advertiser_profiles", "ika_homepage_settings", "ika_partners",
        "ika_publication_photos", "ika_publications", "ika_star_documents", "ika_message_attachments",
        "ika_campaigns", "ika_campaign_moderation_events", "ika_settings", "ika_audit", "ika_inspection_photos",
      ].map((table_name) => ({ table_name }));
    }
    for (const [re, fn] of handlers) if (re.test(sql)) return fn(sql, params);
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}
const staffAccounts = (extra = {}) => {
  const audits = [];
  return {
    audits,
    ensureProfile: async () => ({ account_status: "ACTIVE", full_name: "Awa" }),
    requireStaff: async (id) => { if (id !== "mod") { const e = new Error("Réservé."); e.status = 403; throw e; } return { staff_role: "MODERATOR" }; },
    // Le service demande désormais la permission nommée (BUG-004, lot 3) : même simulation, même refus.
    requirePermission: async (id) => { if (id !== "mod") { const e = new Error("Réservé."); e.status = 403; throw e; } return { staff_role: "MODERATOR" }; },
    audit: async (...a) => { audits.push(a); },
    ...extra,
  };
};
const rejects = (promise, re) => assert.rejects(promise, (e) => re.test(e.message));

test("une demande a un identifiant aléatoire (pas de collision dans la même milliseconde)", async () => {
  const db = fakeDb();
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  const a = await svc.submit("u1", { type: "PARTICULIER" });
  const b = await svc.submit("u2", { type: "AGENCE", agencyName: "Agence X" });
  assert.notEqual(a.id, b.id);
  assert.match(a.id, /^app_[0-9a-f-]{36}$/);
});

test("demande AGENCE : nom légal obligatoire pour comparer le RCCM", async () => {
  const svc = createAdvertiserApplications({ db: fakeDb(), accounts: staffAccounts() });
  await rejects(svc.submit("u1", { type: "AGENCE" }), /nom légal/);
});
test("une seule demande en cours par compte", async () => {
  const db = fakeDb([[/status in \('PENDING', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED'\)/, () => [{ id: "app_x" }]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  await rejects(svc.submit("u1", {}), /déjà une demande/);
});

test("décision : réservée à l'équipe, action connue, motif obligatoire hors approbation", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", status: "PENDING", display_role_requested: "Agence immobilière" }]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  await rejects(svc.decide("u1", "a1", { action: "APPROVE" }), /Réservé/);
  await rejects(svc.decide("mod", "a1", { action: "constructor" }), /Action inconnue/);
  await rejects(svc.decide("mod", "a1", { action: "REJECT" }), /motif/i);
  await rejects(svc.decide("mod", "a1", { action: "NEED_INFO", note: "  " }), /motif/i);
});

test("décision : une demande déjà traitée ne se retraite pas", async () => {
  for (const status of ["APPROVED", "REJECTED", "CANCELLED"]) {
    const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", status }]]]);
    const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
    await rejects(svc.decide("mod", "a1", { action: "APPROVE" }), /déjà traitée/);
    assert.ok(!db.calls.some((c) => /^update/.test(c.sql.trim())));
  }
});

test("approbation : statut, rôle affiché, journal et notification", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", status: "PENDING", display_role_requested: "Propriétaire direct" }]]]);
  const accounts = staffAccounts();
  const sent = [];
  const svc = createAdvertiserApplications({ db, accounts, notify: async (...a) => { sent.push(a); } });
  const r = await svc.decide("mod", "a1", { action: "APPROVE" });
  assert.equal(r.status, "APPROVED");
  assert.ok(db.calls.some((c) => /update ika_profiles set display_role/.test(c.sql) && c.params[1] === "u1"));
  assert.equal(accounts.audits[0][1], "ADVERTISER_APPLICATION_APPROVE");
  assert.equal(accounts.audits[0][2], null, "pas de clé étrangère annonce dans le journal");
  assert.equal(sent[0][0], "u1");
  assert.equal(sent[0][1].kind, "ADVERTISER_APPROVED");
});

test("agence : un modérateur ne peut pas approuver le compte avec la seule permission de revue", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", type: "AGENCE", status: "PENDING", display_role_requested: "Agence immobilière" }]]]);
  const accounts = staffAccounts({ requirePermission: async (_id, permission) => {
    if (permission === "moderation.review") return { staff_role: "MODERATOR" };
    const e = new Error("Réservé aux administrateurs habilités."); e.status = 403; throw e;
  } });
  const svc = createAdvertiserApplications({ db, accounts });
  await rejects(svc.decide("mod", "a1", { action: "APPROVE" }), /administrateurs habilités/);
  assert.ok(!db.calls.some((call) => /update ika_advertiser_applications/.test(call.sql)));
});

test("agence : approbation refusée sans RCCM accepté, puis autorisée à un ADMIN habilité", async () => {
  const makeDb = (verified, verifiedName = "Agence Test") => fakeDb([
    [/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", type: "AGENCE", status: "PENDING", display_role_requested: "Agence immobilière", data: { agencyName: "Agence Test" } }]],
    [/select agency_verified_at, agency_name from ika_profiles/, () => [{ agency_verified_at: verified ? new Date() : null, agency_name: verifiedName }]],
  ]);
  const accounts = staffAccounts({ requirePermission: async (_id, permission) => {
    if (permission === "moderation.review") return { staff_role: "MODERATOR" };
    if (permission === "trust.agency_badge") return { staff_role: "ADMIN" };
    throw new Error("Permission refusée");
  } });
  const deniedDb = makeDb(false);
  await rejects(createAdvertiserApplications({ db: deniedDb, accounts }).decide("admin", "a1", { action: "APPROVE" }), /RCCM/);
  assert.ok(!deniedDb.calls.some((call) => /update ika_advertiser_applications/.test(call.sql)));
  const mismatchDb = makeDb(true, "Autre agence");
  await rejects(createAdvertiserApplications({ db: mismatchDb, accounts }).decide("admin", "a1", { action: "APPROVE" }), /correspondre/);
  assert.ok(!mismatchDb.calls.some((call) => /update ika_advertiser_applications/.test(call.sql)));
  const approvedDb = makeDb(true);
  const result = await createAdvertiserApplications({ db: approvedDb, accounts }).decide("admin", "a1", { action: "APPROVE" });
  assert.equal(result.status, "APPROVED");
  assert.ok(approvedDb.calls.some((call) => /update ika_profiles set display_role/.test(call.sql) && call.params[0] === "Agence immobilière"));
});
test("demande d'infos : statut dédié, motif transmis, rôle inchangé ; un échec de notification n'annule rien", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", status: "UNDER_REVIEW" }]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts(), notify: async () => { throw new Error("boom"); } });
  const r = await svc.decide("mod", "a1", { action: "NEED_INFO", note: "Envoyez une pièce d'identité." });
  assert.equal(r.status, "ADDITIONAL_INFO_REQUIRED");
  assert.ok(!db.calls.some((c) => /update ika_profiles/.test(c.sql)));
});

// --- restriction de publication ---
function accountsWith(profile, approved) {
  const db = fakeDb([
    [/from ika_profiles where user_id/, () => [profile]],
    [/from ika_advertiser_applications where user_id/, () => (approved ? [{ "?column?": 1 }] : [])],
  ]);
  return createAccounts({ db, config: {} });
}

test("publication : USER non approuvé refusé, avec renvoi vers « Devenir annonceur »", async () => {
  const acc = accountsWith({ user_id: "u1", staff_role: "USER", account_status: "ACTIVE" }, false);
  await rejects(acc.assertCanPublishListing("u1"), /Devenir annonceur/);
});

test("publication : USER approuvé et personnel acceptés ; compte restreint ou banni refusé même approuvé", async () => {
  const ok = await accountsWith({ user_id: "u1", staff_role: "USER", account_status: "ACTIVE" }, true).assertCanPublishListing("u1");
  assert.equal(ok.user_id, "u1");
  await accountsWith({ user_id: "m", staff_role: "MODERATOR", account_status: "ACTIVE" }, false).assertCanPublishListing("m");
  await rejects(accountsWith({ user_id: "u1", staff_role: "USER", account_status: "RESTRICTED" }, true).assertCanPublishListing("u1"), /bloqués/);
  await rejects(accountsWith({ user_id: "u1", staff_role: "USER", account_status: "BANNED" }, true).assertCanPublishListing("u1"), /bloqué/);
});

test("candidat : le statut du dernier RCCM est renvoyé avec sa demande, sans exposer le fichier", async () => {
  const db = fakeDb();
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  await svc.listMine("u1");
  const sql = db.calls.find((call) => /from ika_advertiser_applications a/.test(call.sql)).sql;
  assert.match(sql, /kind = 'AGENCE'/);
  assert.match(sql, /as agency_proof_status/);
  assert.match(sql, /where a\.user_id = \$1/);
  assert.ok(!/file_data|file_id/.test(sql));
});

test("liste équipe : l'état du dernier RCCM du candidat est joint, sans exposer le fichier", async () => {
  const db = fakeDb();
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  await svc.listForStaff("mod", { status: "PENDING" });
  const sql = db.calls.find((c) => /from ika_advertiser_applications a/.test(c.sql)).sql;
  assert.match(sql, /kind = 'AGENCE'/);
  assert.match(sql, /as agency_proof_status/);
  assert.ok(!/file_data|file_id/.test(sql));
});

// --- pièces jointes facultatives ---
const pdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n" + "x".repeat(400)).toString("base64");
const withApp = (row, files = []) => fakeDb([
  [/select status, documents from ika_advertiser_applications/, () => (row ? [row] : [])],
  [/select user_id, type, documents from ika_advertiser_applications/, () => (row ? [row] : [])],
  [/select mime_type, content, storage_key from stored_files/, () => files],
]);

test("pièce jointe : facultative, étiquette connue sinon « autre », ajoutée à la demande ouverte du compte", async () => {
  const db = withApp({ status: "PENDING", documents: [] });
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  const r = await svc.addDocument("u1", "a1", { label: "PIECE_IDENTITE", fileData: pdf });
  assert.equal(r.label, "PIECE_IDENTITE");
  assert.equal(r.count, 1);
  const r2 = await svc.addDocument("u1", "a1", { label: "constructor", fileData: pdf });
  assert.equal(r2.label, "AUTRE");
  const update = db.calls.find((c) => /update ika_advertiser_applications set documents/.test(c.sql));
  assert.ok(update.params[0] === "a1");
  assert.ok(db.calls.some((c) => /for update/.test(c.sql) && c.params[1] === "u1"), "demande verrouillée et limitée au compte");
});

test("pièce jointe : refus si demande inconnue ou close, fichier illisible, ou plus de cinq pièces", async () => {
  const mk = (row) => createAdvertiserApplications({ db: withApp(row), accounts: staffAccounts() });
  await rejects(mk(null).addDocument("u1", "a1", { fileData: pdf }), /introuvable/i);
  await rejects(mk({ status: "APPROVED", documents: [] }).addDocument("u1", "a1", { fileData: pdf }), /déjà traitée/);
  await rejects(mk({ status: "PENDING", documents: [] }).addDocument("u1", "a1", { fileData: "data:text/html;base64,AAAA" }), /Format refusé|illisible/);
  const five = Array.from({ length: 5 }, (_, i) => ({ id: "d" + i, fileId: "f" + i, label: "AUTRE" }));
  await rejects(mk({ status: "UNDER_REVIEW", documents: five }).addDocument("u1", "a1", { fileData: pdf }), /Cinq pièces/);
});

test("pièce jointe : acceptée aussi quand l'équipe a demandé des informations", async () => {
  const db = withApp({ status: "ADDITIONAL_INFO_REQUIRED", documents: [] });
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  assert.equal((await svc.addDocument("u1", "a1", { fileData: pdf })).count, 1);
});

test("lecture d'une pièce : équipe seulement, pièce réellement jointe à la demande, lecture journalisée", async () => {
  const row = { user_id: "u1", type: "PARTICULIER", documents: [{ id: "d1", fileId: "f1", label: "PIECE_IDENTITE" }] };
  const files = [{ mime_type: "application/pdf", content: Buffer.from("%PDF-1.4") }];
  const accounts = staffAccounts();
  const svc = createAdvertiserApplications({ db: withApp(row, files), accounts });
  await rejects(svc.viewDocument("u1", "a1", "d1"), /Réservé/);
  await rejects(svc.viewDocument("mod", "a1", "autre"), /Pièce introuvable/);
  const out = await svc.viewDocument("mod", "a1", "d1");
  assert.match(out.fileData, /^data:application\/pdf;base64,/);
  assert.equal(accounts.audits.at(-1)[1], "VIEW_APPLICATION_DOCUMENT");
});

test("nettoyage des fichiers orphelins : les pièces jointes aux demandes sont considérées comme référencées", async () => {
  const { findOrphans } = await import("../server/lib/orphan-files.js");
  const db = fakeDb([[/count\(\*\)/, () => [{ n: 0, bytes: 0 }]]]);
  await findOrphans(db, {});
  assert.ok(db.calls.some((c) => /from stored_files f/i.test(c.sql) && /ika_advertiser_applications/.test(c.sql)));
});

// --- conservation d'une année, renouvelable ---
test("décision finale : échéance d'un an posée sur les pièces ; demande d'infos : aucune échéance", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{ id: "a1", user_id: "u1", status: "PENDING" }]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  await svc.decide("mod", "a1", { action: "REJECT", note: "Pièces illisibles." });
  const upd = db.calls.find((c) => /set status = \$1/.test(c.sql));
  assert.match(upd.sql, /documents_expire_at = case when \$1 in \('APPROVED', 'REJECTED'\)/);
  assert.match(upd.sql, /interval '1 year'/);
  assert.equal(upd.params[0], "REJECTED");
});

test("renouvellement : seulement le titulaire, demande décidée, pièces encore conservées ; repart d'aujourd'hui", async () => {
  const db = fakeDb([[/update ika_advertiser_applications set documents_expire_at/, (sql, p) => (p[1] === "u1" ? [{ documents_expire_at: "2027-11-10" }] : [])]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  const r = await svc.renewDocuments("u1", "a1");
  assert.equal(r.ok, true);
  const q = db.calls.at(-1).sql;
  assert.match(q, /documents_expire_at = now\(\) \+ interval '1 year'/, "à partir d'aujourd'hui : pas de cumul");
  assert.match(q, /user_id = \$2/);
  assert.match(q, /status in \('APPROVED', 'REJECTED'\)/);
  await rejects(svc.renewDocuments("u2", "a1"), /Aucune pièce conservée/);
});

test("conservation : simulation compte les pièces échues ; application efface les fichiers, garde la décision", async () => {
  const { planRetention, applyRetention } = await import("../server/lib/retention.js");
  const handlers = [
    [/count\(\*\)::int as n from ika_advertiser_applications where documents_expire_at/, () => [{ n: 2 }]],
    [/count\(\*\)/, () => [{ n: 0 }]],
    [/select id, documents from ika_advertiser_applications where documents_expire_at/, () => [{ id: "a1", documents: [{ fileId: "f1" }, { fileId: "f2" }] }]],
    [/select storage_key from stored_files/, (_sql, params) => [{ storage_key: params[0] }]],
    [/with d as/, () => [{ n: 0 }]],
  ];
  const plan = await planRetention(fakeDb(handlers));
  assert.equal(plan.find((p) => p.key === "application_documents").count, 2);
  const db = fakeDb(handlers);
  const done = await applyRetention(db, { actor: "test" });
  assert.equal(done.find((d) => d.key === "application_documents").count, 2);
  assert.equal(db.calls.filter((c) => /delete from stored_files/.test(c.sql) && ["f1", "f2"].includes(c.params[0])).length, 2);
  const clear = db.calls.find((c) => /set documents = \$2::jsonb, documents_expire_at = case when \$3::int = 0 then null/.test(c.sql));
  assert.equal(clear.params[0], "a1");
  assert.deepEqual(JSON.parse(clear.params[1]), []);
  assert.equal(clear.params[2], 0);
  assert.ok(!db.calls.some((c) => /delete from ika_advertiser_applications/.test(c.sql)), "la demande et sa décision sont conservées");
});

// --- rappel avant échéance ---
test("rappel : marque puis notifie, 30 jours avant l'échéance, une seule fois, sans supprimer", async () => {
  const sent = [];
  const db = fakeDb([[/update ika_advertiser_applications set documents_expiry_notified_at/, () => [
    { user_id: "u1", documents_expire_at: new Date("2027-01-05T10:00:00Z") },
    { user_id: "u2", documents_expire_at: new Date("2027-01-20T10:00:00Z") },
  ]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts(), notify: async (u, n) => { sent.push([u, n]); } });
  assert.equal(await svc.notifyExpiringDocuments(), 2);
  const q = db.calls[0].sql;
  assert.match(q, /documents_expiry_notified_at is null/, "un seul rappel par échéance");
  assert.match(q, /interval '30 days'/);
  assert.match(q, /documents_expire_at > now\(\)/, "pas de rappel pour une échéance déjà passée");
  assert.match(q, /status in \('APPROVED', 'REJECTED'\)/);
  assert.ok(!db.calls.some((c) => /delete/i.test(c.sql)));
  assert.equal(sent[0][1].kind, "ADVERTISER_DOCS_EXPIRING");
  assert.match(sent[0][1].title, /05\/01\/2027/);
  assert.equal(sent[0][1].link, "#/devenir-annonceur");
});

test("rappel : un échec de notification n'empêche pas les autres ; sans notificateur, rien n'est marqué", async () => {
  const rows = [{ user_id: "u1", documents_expire_at: new Date("2027-01-05") }, { user_id: "u2", documents_expire_at: new Date("2027-01-06") }];
  let n = 0;
  const db = fakeDb([[/set documents_expiry_notified_at/, () => rows]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts(), notify: async () => { n += 1; if (n === 1) throw new Error("boom"); } });
  assert.equal(await svc.notifyExpiringDocuments(), 1);
  const silent = fakeDb();
  assert.equal(await createAdvertiserApplications({ db: silent, accounts: staffAccounts() }).notifyExpiringDocuments(), 0);
  assert.equal(silent.calls.length, 0);
});

test("document privé AGENCE : un modérateur ne peut pas lire le RCCM ; trust.agency_badge est requis", async () => {
  const db = fakeDb([
    [/select user_id, type, documents from ika_advertiser_applications/, () => [{ user_id: "u1", type: "AGENCE", documents: [{ id: "d1", fileId: "f1", label: "RCCM" }] }]],
    [/select mime_type, content, storage_key from stored_files/, () => [{ mime_type: "application/pdf", content: Buffer.from("%PDF-1.4") }]],
  ]);
  const accounts = staffAccounts({ requirePermission: async (id, permission) => {
    if (id === "mod" && permission === "moderation.review") return { staff_role: "MODERATOR" };
    if (id === "admin" && ["moderation.review", "trust.agency_badge"].includes(permission)) return { staff_role: "ADMIN" };
    const e = new Error("Réservé."); e.status = 403; throw e;
  } });
  const svc = createAdvertiserApplications({ db, accounts });
  await rejects(svc.viewDocument("mod", "a1", "d1"), /Réservé/);
  const result = await svc.viewDocument("admin", "a1", "d1");
  assert.equal(result.fileType, "application/pdf");
  assert.match(result.fileData, /^data:application\/pdf;base64,/);
});
test("renouvellement : remet le rappel à zéro pour la nouvelle échéance", async () => {
  const db = fakeDb([[/update ika_advertiser_applications set documents_expire_at/, () => [{ documents_expire_at: "2027-11-10" }]]]);
  await createAdvertiserApplications({ db, accounts: staffAccounts() }).renewDocuments("u1", "a1");
  assert.match(db.calls.at(-1).sql, /documents_expiry_notified_at = null/);
});

test("file annonceur : les pièces AGENCE sont masquées sans trust.agency_badge", async () => {
  const db = fakeDb([[/from ika_advertiser_applications a/, () => [{
    id: "a1", type: "AGENCE", documents: [{ id: "doc1", label: "RCCM" }],
  }]]]);
  const accounts = staffAccounts({
    requirePermission: async (_userId, permission) => {
      if (permission === "trust.agency_badge") { const e = new Error("Permission refusée."); e.status = 403; throw e; }
      return { staff_role: "ADMIN" };
    },
  });
  const svc = createAdvertiserApplications({ db, accounts });
  const rows = await svc.listForStaff("admin", { status: "OPEN" });
  assert.deepEqual(rows[0].documents, []);
  assert.equal(rows[0].documentsRestricted, true);
});

test("file annonceur : les pièces AGENCE restent listées pour un rôle habilité", async () => {
  const documents = [{ id: "doc1", label: "RCCM" }];
  const db = fakeDb([[/from ika_advertiser_applications a/, () => [{ id: "a1", type: "AGENCE", documents }]]]);
  const accounts = staffAccounts({ requirePermission: async () => ({ staff_role: "ADMIN" }) });
  const svc = createAdvertiserApplications({ db, accounts });
  const rows = await svc.listForStaff("admin", { status: "OPEN" });
  assert.deepEqual(rows[0].documents, documents);
  assert.equal(rows[0].documentsRestricted, false);
});


test("décision concurrente : la demande est verrouillée et le statut ouvert est revérifié à l'écriture", async () => {
  const db = fakeDb([[/select \* from ika_advertiser_applications/, () => [{
    id: "a-lock", user_id: "u1", type: "PARTICULIER", status: "PENDING",
    display_role_requested: "Propriétaire direct",
  }]]]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts() });
  const result = await svc.decide("mod", "a-lock", { action: "APPROVE" });
  assert.equal(result.status, "APPROVED");
  const lock = db.calls.find((call) => /select \* from ika_advertiser_applications/.test(call.sql));
  assert.match(lock.sql, /for update/i);
  const update = db.calls.find((call) => /update ika_advertiser_applications/.test(call.sql));
  assert.match(update.sql, /status = any\(\$5::text\[\]\)/i);
  assert.deepEqual(update.params[4], ["PENDING", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED"]);
});


test("pièces annonceur : upload privé Supabase, lecture réservée et BYTEA vide", async () => {
  const bytes = Buffer.from("%PDF-1.4\\n" + "x".repeat(500));
  let documentRows = [];
  let storedRow = null;
  const uploaded = [];
  const downloaded = [];
  const storage = {
    upload: async (input) => {
      uploaded.push(input);
      return { bucket: input.bucket, objectKey: "advertiser-applications/document.pdf", mimeType: input.mimeType, fileSize: input.buffer.length };
    },
    download: async (input) => { downloaded.push(input); return { buffer: bytes, mimeType: "application/pdf" }; },
    remove: async () => true,
  };
  const db = fakeDb([
    [/select status, documents from ika_advertiser_applications/, () => [{ status: "PENDING", documents: documentRows }]],
    [/insert into stored_files/, (_sql, params) => { storedRow = { id: params[0], storage_key: params[1], mime_type: params[2], content: params[4] }; return []; }],
    [/update ika_advertiser_applications set documents =/, (_sql, params) => { documentRows = JSON.parse(params[1]); return []; }],
    [/select user_id, type, documents from ika_advertiser_applications/, () => [{ user_id: "u1", type: "PARTICULIER", documents: documentRows }]],
    [/select mime_type, content, storage_key from stored_files/, () => storedRow ? [storedRow] : []],
  ]);
  const accounts = staffAccounts();
  const svc = createAdvertiserApplications({ db, accounts, fileStorage: storage });
  const added = await svc.addDocument("u1", "a1", { label: "RCCM", fileData: `data:application/pdf;base64,${bytes.toString("base64")}` });
  assert.equal(added.count, 1);
  assert.equal(uploaded[0].bucket, "private-documents");
  assert.equal(storedRow.storage_key, "supabase:private-documents/advertiser-applications/document.pdf");
  assert.equal(storedRow.content.length, 0, "le contenu binaire n'est pas conservé en BYTEA");
  const opened = await svc.viewDocument("mod", "a1", documentRows[0].id);
  assert.equal(opened.fileType, "application/pdf");
  assert.equal(Buffer.from(opened.fileData.split(",")[1], "base64").toString(), bytes.toString());
  assert.deepEqual(downloaded, [{ bucket: "private-documents", objectKey: "advertiser-applications/document.pdf" }]);
  assert.equal(accounts.audits.at(-1)[1], "VIEW_APPLICATION_DOCUMENT");
});

test("pièce annonceur : échec de mise à jour SQL supprime l'objet uploadé", async () => {
  const bytes = Buffer.from("%PDF-1.4\\n" + "x".repeat(500));
  const removed = [];
  const storage = {
    upload: async () => ({ bucket: "private-documents", objectKey: "advertiser-applications/failed.pdf", mimeType: "application/pdf", fileSize: bytes.length }),
    remove: async (input) => { removed.push(input); return true; },
  };
  const db = fakeDb([
    [/select status, documents from ika_advertiser_applications/, () => [{ status: "PENDING", documents: [] }]],
    [/insert into stored_files/, () => []],
    [/update ika_advertiser_applications set documents =/, () => { throw new Error("write failed"); }],
  ]);
  const svc = createAdvertiserApplications({ db, accounts: staffAccounts(), fileStorage: storage });
  await assert.rejects(() => svc.addDocument("u1", "a1", { fileData: `data:application/pdf;base64,${bytes.toString("base64")}` }), /write failed/);
  assert.deepEqual(removed, [{ bucket: "private-documents", objectKey: "advertiser-applications/failed.pdf" }]);
});
