// Visite de vérification sur place : demande de l'annonceur, rapport d'un agent, validation par une seconde personne.
// Le badge dit que le bien a été vu sur place à une date ; il ne prouve ni la propriété ni l'absence de litige.
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { parseStoredDataUrl, storeDataUrl } from "../lib/file-storage.js";
import { newId } from "../lib/security.js";

export const BADGE_DAYS = 90;
export const MAX_INSPECTION_PHOTOS = 6;
const CHECKS = ["exists", "addressOk", "descriptionOk"];

export function createInspections({ db, accounts, notify, modules, fileStorage = null }) {
  // Interrupteur « visites » : coupé, plus de demande, de rapport, de validation ni d'affichage. Les données sont conservées.
  const open = async () => (modules ? modules.isOpen("visits") : true);
  const assertOpen = async () => modules?.assertOpen("visits");
  const key = (v) => String(v ?? "").slice(0, 80);
  const coordinate = (v, max) => {
    if (v == null || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || Math.abs(n) > max) throw badRequest("Position GPS invalide.");
    return n;
  };
  const photosOf = async (inspectionId, listingId) =>
    (await db.query("select file_id::text as id from ika_inspection_photos where inspection_id = $1 order by position", [inspectionId]))
      .map((r) => `/api/listings/${encodeURIComponent(listingId)}/inspection/photos/${r.id}`);
  const parseKey = (storageKey) => /^supabase:([a-z0-9_-]+)\/(.+)$/.exec(String(storageKey ?? ""));
  /** Contenu d'une photo : Supabase pour les nouveaux fichiers, BYTEA pour les anciens. null si le stockage ne répond pas. */
  async function contentOf(file) {
    if (!String(file.storage_key ?? "").startsWith("supabase:")) return file.content;
    const match = parseKey(file.storage_key);
    if (!match || !fileStorage) return null;
    try { return (await fileStorage.download({ bucket: match[1], objectKey: match[2] })).buffer; } catch { return null; }
  }
  async function find(id) {
    const rows = await db.query(
      `select i.id, i.listing_id, i.status, i.inspector_id, l.owner_id, l.title, l.neighborhood, l.city, l.category, l.surface_label, l.status as listing_status
         from ika_listing_inspections i join ika_listings l on l.id = i.listing_id where i.id = $1`, [key(id)]);
    if (!rows[0]) throw notFound("Demande de visite introuvable.");
    return rows[0];
  }
  const tell = (userId, title, body, listingId) => notify(userId, { kind: "VISIT_ANSWER", title, body, link: `#/annonce/${listingId}` }).catch(() => undefined);

  return {
    /** L'annonceur demande la visite d'une de ses annonces publiées (gratuite pendant le pilote). */
    async request(userId, listingId) {
      await assertOpen();
      await accounts.requireActive(userId);
      const l = (await db.query("select id, status from ika_listings where id = $1 and owner_id = $2", [key(listingId), userId]))[0];
      if (!l) throw notFound("Annonce introuvable.");
      if (l.status !== "PUBLISHED") throw conflict("Seule une annonce publiée peut être visitée.");
      const rows = await db.query(
        `insert into ika_listing_inspections (id, listing_id, requested_by) values ($1, $2, $3)
         on conflict (listing_id) where status in ('REQUESTED', 'SUBMITTED') do nothing returning id`,
        [newId("vi"), l.id, userId]);
      if (!rows[0]) throw conflict("Une visite est déjà demandée pour cette annonce.");
      return { ok: true, id: rows[0].id };
    },

    /** État pour la fiche : visite validée (publique) ; demande en cours pour l'annonceur seulement. */
    async forListing(listingId, viewerId = null) {
      const l = (await db.query(
        "select id, owner_id from ika_listings where id = $1 and status = 'PUBLISHED' and visibility <> 'HIDDEN' and (expires_at is null or expires_at > now())", [key(listingId)]))[0];
      if (!l) throw notFound("Annonce introuvable.");
      if (!(await open())) return { visit: null, canRequest: false, pending: null };
      const ok = (await db.query(
        `select id, visited_at, expires_at, report from ika_listing_inspections
          where listing_id = $1 and status = 'APPROVED' and expires_at > now() order by visited_at desc limit 1`, [l.id]))[0];
      const mine = l.owner_id === viewerId;
      const pending = mine
        ? (await db.query("select status from ika_listing_inspections where listing_id = $1 and status in ('REQUESTED', 'SUBMITTED')", [l.id]))[0]
        : null;
      return {
        visit: ok ? {
          visitedAt: ok.visited_at, expiresAt: ok.expires_at, photos: await photosOf(ok.id, l.id),
          // La position exacte reste privée (choix de l'annonceur) : seuls les constats sortent.
          water: ok.report.water ?? null, electricity: ok.report.electricity ?? null, comment: ok.report.comment ?? "",
        } : null,
        canRequest: mine && !pending,
        pending: pending?.status ?? null,
      };
    },

    async photo(listingId, fileId) {
      if (!(await open())) throw notFound("Photo introuvable.");
      if (!/^[0-9a-f-]{36}$/i.test(String(fileId))) throw notFound("Photo introuvable.");
      const rows = await db.query(
        `select f.mime_type, f.content, f.storage_key from ika_inspection_photos p
           join ika_listing_inspections i on i.id = p.inspection_id join stored_files f on f.id = p.file_id
           join ika_listings l on l.id = i.listing_id
          where i.listing_id = $1 and p.file_id = $2 and i.status = 'APPROVED' and i.expires_at > now()
            and l.status = 'PUBLISHED' and l.visibility <> 'HIDDEN' and (l.expires_at is null or l.expires_at > now())`,
        [key(listingId), fileId]);
      if (!rows[0]) throw notFound("Photo introuvable.");
      const content = await contentOf(rows[0]);
      if (!content) throw notFound("Photo introuvable.");
      return { mime_type: rows[0].mime_type, content };
    },

    // ---------- Équipe (permission trust.proof_review, vérifiée ici à chaque appel) ----------
    async queue(staffId) {
      await accounts.requirePermission(staffId, "trust.proof_review");
      const rows = await db.query(
        `select i.id, i.listing_id, i.status, i.visited_at, i.report, i.created_at, i.inspector_id, l.title, l.neighborhood, l.owner_name,
                (select name from ika_users u where u.id = i.inspector_id) as inspector_name
           from ika_listing_inspections i join ika_listings l on l.id = i.listing_id
          where i.status in ('REQUESTED', 'SUBMITTED') or (i.status = 'APPROVED' and i.expires_at > now())
          order by i.created_at limit 100`);
      return Promise.all(rows.map(async (r) => ({
        id: r.id, listingId: r.listing_id, status: r.status, title: r.title, neighborhood: r.neighborhood, ownerName: r.owner_name,
        inspectorName: r.inspector_name, mine: r.inspector_id === staffId, visitedAt: r.visited_at, createdAt: r.created_at, report: r.report,
        photos: await db.query("select f.mime_type, f.content, f.storage_key from ika_inspection_photos p join stored_files f on f.id = p.file_id where p.inspection_id = $1 order by p.position", [r.id])
          .then((list) => Promise.all(list.map(async (p) => {
            const content = await contentOf(p);
            return content ? `data:${p.mime_type};base64,${Buffer.from(content).toString("base64")}` : null;
          })))
          .then((list) => list.filter(Boolean)),
      })));
    },

    /** Fiche à remplir sur place. */
    async sheet(staffId, id) {
      await accounts.requirePermission(staffId, "trust.proof_review");
      const i = await find(id);
      return { id: i.id, listingId: i.listing_id, status: i.status, title: i.title, neighborhood: i.neighborhood, city: i.city, category: i.category, surfaceLabel: i.surface_label };
    },

    async submit(staffId, id, input = {}) {
      await accounts.requirePermission(staffId, "trust.proof_review");
      await assertOpen();
      const i = await find(id);
      if (i.owner_id === staffId) throw forbidden("Vous ne pouvez pas vérifier votre propre annonce.");
      if (i.status !== "REQUESTED") throw conflict("Ce rapport a déjà été envoyé ou la demande est close.");
      const photos = Array.isArray(input.photos) ? input.photos : [];
      if (!photos.length || photos.length > MAX_INSPECTION_PHOTOS) throw badRequest(`Ajoutez de 1 à ${MAX_INSPECTION_PHOTOS} photos prises sur place.`);
      for (const p of photos) {
        try { parseStoredDataUrl(p, { imagesOnly: true }); } catch (error) { throw badRequest(error.message); }
      }
      const report = Object.fromEntries(CHECKS.map((c) => [c, input[c] === true]));
      report.water = typeof input.water === "boolean" ? input.water : null;
      report.electricity = typeof input.electricity === "boolean" ? input.electricity : null;
      report.comment = String(input.comment ?? "").trim().slice(0, 600);
      report.latitude = coordinate(input.latitude, 90);
      report.longitude = coordinate(input.longitude, 180);
      const uploaded = [];
      await db.transaction(async (tx) => {
        const rows = await tx.query(
          "update ika_listing_inspections set status = 'SUBMITTED', inspector_id = $2, report = $3::jsonb, visited_at = now() where id = $1 and status = 'REQUESTED' returning id",
          [i.id, staffId, JSON.stringify(report)]);
        if (!rows[0]) throw conflict("Ce rapport a déjà été envoyé.");
        for (const [position, dataUrl] of photos.entries()) {
          const file = await storeDataUrl(tx, dataUrl, { imagesOnly: true, fileStorage, bucket: "private-documents", folder: "inspections", includeStorageKey: true });
          uploaded.push(file.storageKey);
          await tx.query("insert into ika_inspection_photos (inspection_id, file_id, position) values ($1, $2, $3)", [i.id, file.id, position]);
        }
        await accounts.audit(staffId, "INSPECTION_SUBMIT", i.listing_id, i.id, tx);
      }).catch(async (error) => {
        // Transaction annulée : on retire les objets déjà envoyés pour ne pas laisser d'orphelins.
        for (const match of uploaded.map(parseKey)) {
          if (match && fileStorage) await fileStorage.remove({ bucket: match[1], objectKey: match[2] }).catch(() => undefined);
        }
        throw error;
      });
      return { ok: true };
    },

    /** APPROVE, REJECT (rapport envoyé ou demande) ou REVOKE (badge affiché). */
    async decide(staffId, id, { action, note } = {}) {
      const staff = await accounts.requirePermission(staffId, "trust.proof_review");
      const i = await find(id);
      const text = String(note ?? "").trim().slice(0, 300);
      if (i.owner_id === staffId) throw forbidden("Vous ne pouvez pas décider pour votre propre annonce.");
      let sql;
      if (action === "APPROVE") {
        await assertOpen();
        if (i.status !== "SUBMITTED") throw conflict("Aucun rapport à valider.");
        if (i.inspector_id === staffId && staff.staff_role !== "SUPERADMIN") throw forbidden("Une autre personne doit valider votre rapport.");
        const report = (await db.query("select report from ika_listing_inspections where id = $1", [i.id]))[0].report;
        if (!CHECKS.every((c) => report[c] === true)) throw conflict("Le rapport signale un écart : refusez-le, le badge ne peut pas être donné.");
        if (i.listing_status !== "PUBLISHED") throw conflict("L'annonce n'est plus publiée.");
        sql = `status = 'APPROVED', expires_at = visited_at + interval '${BADGE_DAYS} days'`;
      } else if (action === "REJECT" || action === "REVOKE") {
        if (text.length < 3) throw badRequest("Indiquez le motif.");
        const from = action === "REJECT" ? ["REQUESTED", "SUBMITTED"] : ["APPROVED"];
        if (!from.includes(i.status)) throw conflict("Cette demande ne peut plus être modifiée ainsi.");
        sql = `status = '${action === "REJECT" ? "REJECTED" : "REVOKED"}'`;
      } else throw badRequest("Action inconnue.");
      const rows = await db.query(
        `update ika_listing_inspections set ${sql}, decided_by = $2, decided_at = now(), decision_note = $3 where id = $1 and status = $4 returning id`,
        [i.id, staffId, text, i.status]);
      if (!rows[0]) throw conflict("Demande déjà traitée.");
      await accounts.audit(staffId, `INSPECTION_${action}`, i.listing_id, text);
      await tell(i.owner_id, action === "APPROVE" ? `Visite validée : ${i.title}` : `Visite non validée : ${i.title}`,
        action === "APPROVE" ? `Le badge « Visité sur place » est affiché pendant ${BADGE_DAYS} jours.` : text, i.listing_id);
      return { ok: true };
    },
  };
}
