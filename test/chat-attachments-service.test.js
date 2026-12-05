import test from "node:test";
import assert from "node:assert/strict";
import { createEngagement } from "../server/services/engagement.js";

function fixture({ access = true, blocked = [], usage = { files: 0, bytes: 0 }, reported = true } = {}) {
  const state = { stored: [], messages: [], attachments: [], audits: [], queries: [], usage };
  const thread = { id: "thread-1", owner_id: "owner-1", visitor_id: "visitor-1", title: "Maison Bamako" };
  const db = {
    async query(sql, params = []) {
      state.queries.push({ sql, params });
      if (sql.includes("from ika_threads t")) return access ? [thread] : [];
      if (sql.includes("select blocker_id from ika_user_blocks")) return blocked;
      if (sql.includes("insert into ika_notifications")) return [{ id: params[0] }];
      if (sql.includes("select a.file_name, a.mime_type")) return reported ? [{ file_name: "plan.pdf", mime_type: "application/pdf", file_size: 100, content: Buffer.from("%PDF-") }] : [];
      if (sql.includes("where status = 'REPORTED' order by reported_at")) return reported ? [{ id: "ma-1", thread_id: "thread-1" }] : [];
      if (sql.includes("where a.id = $1 and a.status = 'REPORTED'")) return reported ? [{ id: "ma-1", thread_id: "thread-1", file_name: "plan.pdf", mime_type: "application/pdf", file_size: 100, content: Buffer.from("%PDF-") }] : [];
      if (sql.includes("set status = 'REPORTED'")) return [{ id: params[0] }];
      if (sql.includes("set status = 'REMOVED'")) return [{ id: params[0], thread_id: "thread-1", file_id: "00000000-0000-4000-8000-000000000001" }];
      return [];
    },
    async transaction(fn) {
      const tx = {
        async query(sql, params = []) {
          state.queries.push({ sql, params, transactional: true });
          if (sql.includes("select pg_advisory_xact_lock")) return [];
          if (sql.includes("select count(*)::int as files")) return [state.usage];
          if (sql.includes("insert into stored_files")) { state.stored.push(params); return []; }
          if (sql.includes("delete from stored_files")) { state.deleted = (state.deleted ?? 0) + 1; return []; }
          if (sql.includes("insert into ika_audit")) { state.auditRows = (state.auditRows ?? 0) + 1; return []; }
          if (sql.includes("set status = 'REMOVED'")) return [{ id: params[0], thread_id: "thread-1", file_id: "00000000-0000-4000-8000-000000000001" }];
          if (sql.includes("set status = 'ACTIVE'")) return [{ id: params[0], thread_id: "thread-1" }];
          if (sql.includes("insert into ika_messages")) { state.messages.push(params); return []; }
          if (sql.includes("insert into ika_message_attachments")) { state.attachments.push(params); return []; }
          return [];
        },
      };
      return fn(tx);
    },
  };
  const accounts = {
    async ensureProfile(userId) { return { user_id: userId }; },
    assertCanPublish() {},
    async requireActive() {},
    async requirePermission() {},
    async audit(...args) { state.audits.push(args); if (args[4]?.query) await args[4].query("insert into ika_audit", []); },
  };
  return { engagement: createEngagement({ db, notifiers: [] }, accounts), state };
}

const jpeg = "data:image/jpeg;base64,/9j/AA==";

test("pièce jointe : enregistre le fichier, le message et le lien dans une transaction", async () => {
  const h = fixture();
  const out = await h.engagement.uploadAttachment("visitor-1", "thread-1", { dataUrl: jpeg, fileName: "photo.jpg" });
  assert.equal(out.threadId, "thread-1");
  assert.equal(out.mimeType, "image/jpeg");
  assert.equal(h.state.stored.length, 1);
  assert.equal(h.state.messages.length, 1);
  assert.equal(h.state.attachments.length, 1);
  assert.ok(h.state.queries.some((q) => q.sql.includes("pg_advisory_xact_lock")));
  assert.ok(h.state.queries.some((q) => q.sql.includes("update ika_threads set last_message_at")));
});

test("pièce jointe : le quota journalier bloque avant tout stockage", async () => {
  const h = fixture({ usage: { files: 10, bytes: 10 * 1024 * 1024 } });
  await assert.rejects(
    h.engagement.uploadAttachment("visitor-1", "thread-1", { dataUrl: jpeg, fileName: "photo.jpg" }),
    /Quota journalier/,
  );
  assert.equal(h.state.stored.length, 0);
  assert.equal(h.state.messages.length, 0);
});

test("pièce jointe : un utilisateur hors conversation ne peut pas télécharger par ID", async () => {
  const h = fixture({ access: false });
  await assert.rejects(h.engagement.privateAttachment("outsider", "thread-1", "ma-1"), /Conversation introuvable/);
});

test("pièce jointe : le blocage entre membres interdit le téléchargement", async () => {
  const h = fixture({ blocked: [{ blocker_id: "owner-1" }] });
  await assert.rejects(h.engagement.privateAttachment("visitor-1", "thread-1", "ma-1"), /message n'a pas pu être envoyé/);
});

test("modération : la consultation de la file des signalements est auditée", async () => {
  const h = fixture({ reported: true });
  const rows = await h.engagement.reportedAttachments("moderator-1");
  assert.equal(rows.length, 1);
  assert.equal(h.state.audits.length, 1);
});

test("modération : le personnel ne lit que les fichiers signalés et chaque lecture est auditée", async () => {
  const h = fixture({ reported: true });
  const file = await h.engagement.staffAttachment("moderator-1", "ma-1");
  assert.equal(file.file_name, "plan.pdf");
  assert.equal(h.state.audits.length, 1);
  const missing = fixture({ reported: false });
  await assert.rejects(missing.engagement.staffAttachment("moderator-1", "ma-1"), /signalée introuvable/);
  assert.equal(missing.state.audits.length, 0);
});

test("modération : un signalement infondé peut être classé sans suite avec audit", async () => {
  const h = fixture();
  assert.deepEqual(await h.engagement.dismissAttachment("moderator-1", "ma-1", "Fichier conforme"), { ok: true });
  assert.equal(h.state.audits.length, 1);
  assert.ok(h.state.audits[0][4], "le classement et sa trace doivent être transactionnels");
});

test("signalement et retrait : le retrait est réservé aux fichiers signalés", async () => {
  const h = fixture();
  assert.deepEqual(await h.engagement.reportAttachment("visitor-1", "thread-1", "ma-1", "Document suspect"), { ok: true });
  assert.deepEqual(await h.engagement.removeAttachment("moderator-1", "ma-1", "Document interdit"), { ok: true });
  assert.equal(h.state.audits.length, 1);
  assert.equal(h.state.deleted, 1, "le contenu binaire doit être purgé lors du retrait");
  assert.ok(h.state.audits[0][4], "la trace de retrait doit partager la transaction");
});
