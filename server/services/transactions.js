import { randomUUID } from "node:crypto";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { parseStoredDataUrl } from "../lib/file-storage.js";
import {
  TRANSACTION_STATUS, transactionDraftErrors, checkTransactionTransition, commissionSnapshot,
} from "../lib/transaction-rules.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean = (value, max = 160) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
const isStaff = async (accounts, userId) => {
  try { await accounts.requirePermission(userId, "trust.proof_review"); return true; }
  catch (error) { if (error?.status === 403) return false; throw error; }
};

export function createTransactions({ db, accounts, fileStorage = null }) {
  async function rowForParticipant(userId, id, q = db) {
    if (!UUID.test(String(id ?? ""))) throw notFound("Dossier introuvable.");
    const rows = await q.query(
      "select * from ika_transactions where id = $1 and (owner_id = $2 or counterparty_id = $2)",
      [id, userId],
    );
    return rows[0] ?? null;
  }

  async function canRead(userId, transaction) {
    if (transaction.owner_id === userId || transaction.counterparty_id === userId) return true;
    return isStaff(accounts, userId);
  }

  async function view(row, userId) {
    const proofs = await db.query(
      "select id, kind, original_name, uploaded_by, created_at from ika_transaction_proofs where transaction_id = $1 order by created_at, id",
      [row.id],
    );
    const history = await db.query(
      "select actor_id, from_status, to_status, note, created_at from ika_transaction_history where transaction_id = $1 order by created_at, id",
      [row.id],
    );
    return {
      id: row.id, type: row.type, listingId: row.listing_id, ownerId: row.owner_id,
      counterpartyId: row.counterparty_id, createdBy: row.created_by,
      declaredAmount: Number(row.declared_amount), currency: row.currency,
      concludedAt: row.concluded_at, status: row.status,
      ownerConfirmed: Boolean(row.owner_confirmed_at),
      counterpartyConfirmed: Boolean(row.counterparty_confirmed_at),
      contractReference: row.contract_reference,
      proofs, history,
      commission: commissionSnapshot(),
      canConfirm: (row.owner_id === userId && !row.owner_confirmed_at) || (row.counterparty_id === userId && !row.counterparty_confirmed_at),
    };
  }

  return {
    async create(userId, input = {}) {
      await accounts.requireActive(userId);
      const listingId = clean(input.listingId, 200);
      const id = randomUUID();
      const result = await db.transaction(async (tx) => {
        // Verrouiller l'annonce sérialise les créations concurrentes pour cette même annonce.
        // Le contrôle anti-doublon et l'insertion se font sous ce verrou, dans la même transaction.
        const listingRows = await tx.query(
          "select id, owner_id, transaction_type, status from ika_listings where id = $1 for update",
          [listingId],
        );
        const listing = listingRows[0];
        if (!listing || listing.owner_id !== userId) throw forbidden("Seul le propriétaire de l’annonce peut ouvrir ce dossier.");
        if (!["PUBLISHED", "SOLD", "RENTED", "ARCHIVED"].includes(listing.status)) {
          throw badRequest("Le dossier doit provenir d’une annonce publiée ou clôturée.");
        }
        const expectedType = listing.transaction_type === "Location" ? "LOCATION" : listing.transaction_type === "Vente" ? "VENTE" : null;
        const draft = {
          type: input.type, listingId, ownerId: listing.owner_id,
          counterpartyId: clean(input.counterpartyId, 200),
          declaredAmount: input.declaredAmount, currency: clean(input.currency, 8).toUpperCase(),
          concludedAt: input.concludedAt || null,
        };
        const errors = transactionDraftErrors(draft);
        if (errors.length) throw badRequest(errors[0]);
        if (draft.type !== expectedType) throw badRequest("Le type de transaction ne correspond pas à l’annonce.");
        if (draft.counterpartyId === userId) throw badRequest("Le propriétaire ne peut pas être sa propre contrepartie.");
        const duplicate = await tx.query(
          "select id from ika_transactions where listing_id = $1 and counterparty_id = $2 and status <> 'CANCELLED' limit 1",
          [listing.id, draft.counterpartyId],
        );
        if (duplicate.length) throw conflict("Un dossier existe déjà pour cette annonce et cette contrepartie. Ouvrez le dossier existant.");
        if (!(await tx.query("select 1 from ika_users where id = $1 and deleted_at is null", [draft.counterpartyId])).length) {
          throw badRequest("Le compte du locataire ou de l’acheteur est introuvable.");
        }
        const rows = await tx.query(
          `insert into ika_transactions
            (id, type, listing_id, owner_id, counterparty_id, created_by, declared_amount, currency, concluded_at)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
          [id, draft.type, listing.id, listing.owner_id, draft.counterpartyId, userId, draft.declaredAmount, draft.currency, draft.concludedAt],
        );
        await tx.query(
          "insert into ika_transaction_history (transaction_id, actor_id, from_status, to_status, note) values ($1,$2,null,'DECLARED','Dossier créé')",
          [id, userId],
        );
        return rows[0];
      });
      return view(result, userId);
    },

    async mine(userId) {
      await accounts.requireActive(userId);
      const rows = await db.query(
        "select * from ika_transactions where owner_id = $1 or counterparty_id = $1 order by created_at desc limit 100",
        [userId],
      );
      return Promise.all(rows.map((row) => view(row, userId)));
    },

    async get(userId, id) {
      await accounts.requireActive(userId);
      let row = await rowForParticipant(userId, id);
      if (!row) {
        if (!(await isStaff(accounts, userId))) throw notFound("Dossier introuvable.");
        row = (await db.query("select * from ika_transactions where id = $1", [id]))[0] ?? null;
      }
      if (!row) throw notFound("Dossier introuvable.");
      return view(row, userId);
    },

    async confirm(userId, id) {
      await accounts.requireActive(userId);
      const updatedRow = await db.transaction(async (tx) => {
        const rows = await tx.query(
          "select * from ika_transactions where id = $1 and (owner_id = $2 or counterparty_id = $2) for update",
          [id, userId],
        );
        const row = rows[0];
        if (!row) throw notFound("Dossier introuvable.");
        if (["VALIDATED", "CANCELLED"].includes(row.status)) throw badRequest("Ce dossier est déjà clôturé.");
        const isOwner = row.owner_id === userId;
        const column = isOwner ? "owner_confirmed_at" : "counterparty_confirmed_at";
        // Une confirmation répétée est idempotente : elle ne crée pas un second événement d'historique.
        if (row[column]) return row;
        const updated = await tx.query(
          `update ika_transactions set ${column} = now(), updated_at = now() where id = $1 returning *`,
          [id],
        );
        const note = isOwner
          ? "Confirmation du propriétaire / vendeur"
          : "Confirmation du locataire / acheteur";
        // L'événement est historisé sans inventer une transition de statut.
        await tx.query(
          "insert into ika_transaction_history (transaction_id, actor_id, from_status, to_status, note) values ($1,$2,$3,$3,$4)",
          [id, userId, row.status, note],
        );
        return updated[0];
      });
      return view(updatedRow, userId);
    },

    async addProof(userId, id, input = {}) {
      await accounts.requireActive(userId);
      const row = await rowForParticipant(userId, id);
      if (!row) throw notFound("Dossier introuvable.");
      let file;
      try { file = parseStoredDataUrl(input.dataUrl); }
      catch (error) { throw badRequest(error.message); }
      const proofId = randomUUID();
      const kind = ["CONTRACT", "RECEIPT", "IDENTITY", "OTHER"].includes(input.kind) ? input.kind : "OTHER";
      const originalName = clean(input.originalName, 160);
      let storedObject = null;
      if (fileStorage) {
        storedObject = await fileStorage.upload({
          bucket: "private-documents",
          folder: `transactions/${id}`,
          buffer: file.content,
          mimeType: file.mimeType,
          maxFileBytes: 2 * 1024 * 1024,
        });
      }
      try {
        await db.transaction(async (tx) => {
          const locked = await tx.query(
            "select status from ika_transactions where id = $1 and (owner_id = $2 or counterparty_id = $2) for update",
            [id, userId],
          );
          if (!locked[0]) throw notFound("Dossier introuvable.");
          if (["VALIDATED", "CANCELLED"].includes(locked[0].status)) throw badRequest("Ce dossier n’accepte plus de justificatif.");
          const storageKey = storedObject
            ? `supabase:${storedObject.bucket}/${storedObject.objectKey}`
            : proofId;
          await tx.query(
            "insert into stored_files (id, storage_key, mime_type, file_size, content) values ($1,$2,$3,$4,$5)",
            [proofId, storageKey, file.mimeType, file.fileSize, storedObject ? Buffer.alloc(0) : file.content],
          );
          await tx.query(
            "insert into ika_transaction_proofs (id, transaction_id, file_id, uploaded_by, kind, original_name) values ($1,$2,$3,$4,$5,$6)",
            [proofId, id, proofId, userId, kind, originalName],
          );
          await tx.query("update ika_transactions set updated_at = now() where id = $1", [id]);
        });
      } catch (error) {
        if (storedObject) {
          await fileStorage.remove({ bucket: storedObject.bucket, objectKey: storedObject.objectKey }).catch(() => undefined);
        }
        throw error;
      }
      return { id: proofId, kind, originalName };
    },

    async readProof(userId, id, proofId) {
      await accounts.requireActive(userId);
      if (!UUID.test(String(proofId ?? ""))) throw notFound("Justificatif introuvable.");
      let row = await rowForParticipant(userId, id);
      if (!row) {
        if (!(await isStaff(accounts, userId))) throw notFound("Justificatif introuvable.");
        row = (await db.query("select * from ika_transactions where id = $1", [id]))[0] ?? null;
      }
      if (!row) throw notFound("Justificatif introuvable.");
      const files = await db.query(
        `select f.mime_type, f.content, f.storage_key, p.original_name
         from ika_transaction_proofs p join stored_files f on f.id = p.file_id
         where p.id = $1 and p.transaction_id = $2`,
        [proofId, id],
      );
      const file = files[0];
      if (!file) return null;
      const stored = /^supabase:([^/]+)\/(.+)$/.exec(String(file.storage_key ?? ""));
      if (!stored) return { mime_type: file.mime_type, content: file.content, original_name: file.original_name };
      if (!fileStorage) return null;
      const object = await fileStorage.download({ bucket: stored[1], objectKey: stored[2] });
      return { mime_type: object.mimeType || file.mime_type, content: object.buffer, original_name: file.original_name };
    },

    async listForStaff(userId, status = "") {
      await accounts.requirePermission(userId, "trust.proof_review");
      const allowed = Object.values(TRANSACTION_STATUS);
      const filter = allowed.includes(status) ? status : null;
      const rows = await db.query(
        "select * from ika_transactions where ($1::text is null or status = $1) order by created_at desc limit 100",
        [filter],
      );
      return Promise.all(rows.map((row) => view(row, userId)));
    },

    async transition(userId, id, input = {}) {
      await accounts.requirePermission(userId, "trust.proof_review");
      if (!UUID.test(String(id ?? ""))) throw notFound("Dossier introuvable.");
      const to = clean(input.status, 30);
      const note = clean(input.note, 500);
      const updatedRow = await db.transaction(async (tx) => {
        const rows = await tx.query("select * from ika_transactions where id = $1 for update", [id]);
        const row = rows[0];
        if (!row) throw notFound("Dossier introuvable.");
        const proofs = await tx.query("select id, kind from ika_transaction_proofs where transaction_id = $1", [id]);
        const check = checkTransactionTransition({
          from: row.status, to,
          evidence: {
            declaredConfirmed: Boolean(row.owner_confirmed_at && row.counterparty_confirmed_at),
            contractReference: input.contractReference ?? row.contract_reference,
            proofs,
          },
        });
        if (!check.ok) throw badRequest(check.reason);
        const contractReference = to === TRANSACTION_STATUS.VALIDATED
          ? clean(input.contractReference ?? row.contract_reference, 120) : row.contract_reference;
        if (to === TRANSACTION_STATUS.VALIDATED && contractReference.length < 3) throw badRequest("Référence contractuelle obligatoire.");
        const updated = await tx.query(
          "update ika_transactions set status = $2, contract_reference = $3, updated_at = now() where id = $1 returning *",
          [id, to, contractReference],
        );
        await tx.query(
          "insert into ika_transaction_history (transaction_id, actor_id, from_status, to_status, note) values ($1,$2,$3,$4,$5)",
          [id, userId, row.status, to, note],
        );
        return updated[0];
      });
      return view(updatedRow, userId);
    },
  };
}
