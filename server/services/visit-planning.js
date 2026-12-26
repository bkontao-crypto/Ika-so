// Planning des visites : report d'un créneau par l'annonceur, réponse du visiteur, archivage par chacune des deux personnes.
// Complète engagement.js (demande, confirmation, refus, annulation), qui reste inchangé.
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";

const DAY = 24 * 3600 * 1000;
const RESCHEDULABLE = ["PENDING", "ACCEPTED", "RESCHEDULED"];

/** `notify(userId, { kind, title, body, link })` : celui d'engagement.js. */
export function createVisitPlanning({ db, accounts, notify }) {
  const when = (d) => new Date(d).toISOString().slice(0, 16).replace("T", " ");
  async function find(id) {
    const rows = await db.query("select v.id, v.requester_id, v.owner_id, v.status, v.proposed_at, v.central, l.title from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.id = $1", [String(id ?? "").slice(0, 80)]);
    if (!rows[0]) throw notFound("Demande introuvable.");
    return rows[0];
  }
  const involved = (v, userId) => {
    if (!(v.owner_id === userId && !v.central) && v.requester_id !== userId) throw notFound("Demande introuvable.");
  };

  return {
    /** Visites de la personne (200 au plus), avec l'état d'archivage qui la concerne et l'ancien créneau en cas de report. */
    async list(userId) {
      const rows = await db.query(
        `select v.id, v.listing_id, v.proposed_at, v.previous_proposed_at, v.note, v.status, v.answer_note, v.owner_id, l.title,
                ((v.owner_id = $1 and v.owner_archived_at is not null) or (v.requester_id = $1 and v.requester_archived_at is not null)) as archived,
                (select name from ika_users u where u.id = case when v.owner_id = $1 then v.requester_id else v.owner_id end) as other_name
         from ika_visit_requests v join ika_listings l on l.id = v.listing_id
         where (v.owner_id = $1 and v.central is not true) or v.requester_id = $1 order by v.proposed_at desc limit 200`,
        [userId],
      );
      return rows.map((r) => ({
        id: r.id, listingId: r.listing_id, title: r.title, proposedAt: r.proposed_at, previousProposedAt: r.previous_proposed_at ?? null, note: r.note, status: r.status,
        answerNote: r.answer_note, otherName: r.other_name, asOwner: r.owner_id === userId, archived: Boolean(r.archived),
      }));
    },

    /** L'annonceur propose un autre créneau (demande en attente, visite confirmée ou déjà reportée). Le visiteur doit l'accepter. */
    async reschedule(userId, id, { proposedAt, note } = {}) {
      await accounts.requireActive(userId);
      const v = await find(id);
      if (v.owner_id !== userId) throw forbidden("Seul l'annonceur reporte une visite.");
      if (v.central) throw notFound("Demande introuvable.");
      if (!RESCHEDULABLE.includes(v.status)) throw conflict("Cette demande est close : elle ne peut plus être reportée.");
      const date = new Date(proposedAt);
      if (Number.isNaN(date.getTime())) throw badRequest("Date de visite invalide.");
      if (date.getTime() < Date.now() + 3600 * 1000) throw badRequest("Proposez une date dans le futur (au moins une heure).");
      if (date.getTime() > Date.now() + 60 * DAY) throw badRequest("Proposez une date dans les 60 prochains jours.");
      if (date.getTime() === new Date(v.proposed_at).getTime()) throw badRequest("Proposez un créneau différent du créneau actuel.");
      const text = String(note ?? "").trim().slice(0, 300);
      const rows = await db.query(
        `update ika_visit_requests set status = 'RESCHEDULED', previous_proposed_at = case when status = 'RESCHEDULED' then previous_proposed_at else proposed_at end, proposed_at = $2, answer_note = $3, answered_at = now(), owner_archived_at = null, requester_archived_at = null where id = $1 and status in ('PENDING', 'ACCEPTED', 'RESCHEDULED') returning id`,
        [v.id, date.toISOString(), text],
      );
      if (!rows[0]) throw conflict("Demande déjà traitée.");
      await notify(v.requester_id, { kind: "VISIT_ANSWER", title: `Visite reportée : ${v.title}`, body: `Nouveau créneau proposé le ${when(date)} (heure du Mali)${text ? ` — ${text}` : ""}`, link: "#/boite?onglet=visites" });
      return { ok: true };
    },

    /** Le visiteur répond au nouveau créneau : accepté = visite confirmée, refusé = demande annulée. */
    async respond(userId, id, { accept } = {}) {
      await accounts.requireActive(userId);
      const v = await find(id);
      if (v.requester_id !== userId) throw forbidden("Seul le visiteur répond à un nouveau créneau.");
      if (v.status !== "RESCHEDULED") throw conflict("Aucun nouveau créneau à confirmer pour cette demande.");
      const ok = accept === true;
      const rows = await db.query(
        "update ika_visit_requests set status = $2, answered_at = now(), answer_note = coalesce($3::text, answer_note) where id = $1 and requester_id = $4 and status = 'RESCHEDULED' returning id",
        [v.id, ok ? "ACCEPTED" : "CANCELLED", ok ? null : "Nouveau créneau refusé par le visiteur.", userId],
      );
      if (!rows[0]) throw conflict("Demande déjà traitée.");
      if (!v.central) await notify(v.owner_id, { kind: "VISIT_ANSWER", title: `Nouveau créneau ${ok ? "accepté" : "refusé"} : ${v.title}`, body: ok ? `Visite confirmée le ${when(v.proposed_at)} (heure du Mali)` : "Le visiteur n'a pas retenu le nouveau créneau.", link: "#/boite?onglet=visites" });
      return { ok: true };
    },

    /** Archive (on) ou restaure (off) une visite, pour la personne seulement. Une demande encore ouverte ne s'archive pas. */
    async archive(userId, id, { on } = {}) {
      const v = await find(id);
      involved(v, userId);
      const col = v.owner_id === userId ? "owner_archived_at" : "requester_archived_at";
      const rows = await db.query(
        `update ika_visit_requests set ${col} = ${on === false ? "null" : "now()"} where id = $1 and status not in ('PENDING', 'RESCHEDULED') returning id`,
        [v.id],
      );
      if (!rows[0]) throw conflict("Répondez d'abord à cette demande avant de l'archiver.");
      return { ok: true, archived: on !== false };
    },
  };
}
