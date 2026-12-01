// Demandes de visite des contacts centralisés : elles arrivent à la boîte commune (comptes désignés), jamais au propriétaire.
// Le propriétaire réel reste enregistré sur la demande (owner_id) sans y avoir accès ; la réponse est donnée par un compte désigné.
// Réglage éteint = comportement d'origine. Une demande centrale déjà ouverte reste fermée au propriétaire même après extinction.
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { newId } from "../lib/security.js";
import { brand } from "../lib/brand.js";

const MAX_PENDING_VISITS = 3;
const DAY = 24 * 3600 * 1000;
const DESK_LINK = "/owner#/contacts-centralises";
const UNAVAILABLE = "Les demandes de visite sont momentanément indisponibles. Réessayez dans un instant.";

export function createCentralVisits({ db, accounts, contactCentral, notify }) {
  async function requireDesk(staffId) {
    await accounts.requireStaff(staffId, "ADMIN");
    const members = await contactCentral.deskMembers();
    if (!members.includes(staffId)) throw forbidden("Vous ne faites pas partie de la boîte commune des contacts.");
    return members;
  }

  async function visitRow(visitId) {
    const rows = await db.query(
      "select v.id, v.central, v.owner_id, v.requester_id, v.status, v.proposed_at, l.title from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.id = $1",
      [String(visitId ?? "").slice(0, 80)],
    );
    return rows[0] ?? null;
  }

  async function answer(row, staffId, { accept, note }) {
    if (row.status !== "PENDING") throw conflict("Demande déjà traitée.");
    const text = String(note ?? "").trim().slice(0, 300);
    if (!accept && text.length < 3) throw badRequest("Indiquez pourquoi vous refusez (ou proposez une autre date).");
    await db.query("update ika_visit_requests set status = $2, answer_note = $3, answered_at = now() where id = $1", [row.id, accept ? "ACCEPTED" : "DECLINED", text]);
    await notify(row.requester_id, { kind: "VISIT_ANSWER", title: `Visite ${accept ? "acceptée" : "refusée"} : ${row.title}`, body: text, link: "#/boite?onglet=visites" });
    return { ok: true };
  }

  return {
    /** Remplace `engagement.requestVisit`. Mêmes règles que l'original ; la demande part à la boîte commune pour une annonce couverte. */
    async requestVisit(base, userId, listingId, input) {
      const route = await contactCentral.messagingRoute({ listingId });
      if (!route.central) return base(userId, listingId, input);
      const profile = await accounts.ensureProfile(userId);
      accounts.assertCanPublish(profile);
      const rows = await db.query("select id, owner_id, title, status, visibility, expires_at from ika_listings where id = $1", [String(listingId ?? "").slice(0, 80)]);
      const l = rows[0];
      // Une annonce échue n'accepte plus de demande de visite, sans attendre le passage de la tâche d'expiration.
      const expired = Boolean(l?.expires_at) && new Date(l.expires_at).getTime() <= Date.now();
      if (!l || l.status !== "PUBLISHED" || l.visibility === "HIDDEN" || expired) throw notFound("Annonce introuvable.");
      if (l.owner_id === userId) throw badRequest("C'est votre propre annonce.");
      const members = await contactCentral.deskMembers();
      if (!members.length) throw badRequest(UNAVAILABLE);
      const blocked = await db.query("select 1 from ika_user_blocks where blocker_id = any($1::text[]) and blocked_id = $2 limit 1", [members, userId]);
      if (blocked[0]) throw forbidden("Ce message n'a pas pu être envoyé.");
      const when = new Date(input?.proposedAt);
      if (Number.isNaN(when.getTime())) throw badRequest("Date de visite invalide.");
      if (when.getTime() < Date.now() + 3600 * 1000) throw badRequest("Proposez une date dans le futur (au moins une heure).");
      if (when.getTime() > Date.now() + 60 * DAY) throw badRequest("Proposez une date dans les 60 prochains jours.");
      const pending = await db.query("select count(*)::int as n from ika_visit_requests where requester_id = $1 and status = 'PENDING'", [userId]);
      if (pending[0].n >= MAX_PENDING_VISITS) throw conflict(`Vous avez déjà ${MAX_PENDING_VISITS} demandes de visite en attente.`);
      const same = await db.query("select 1 from ika_visit_requests where requester_id = $1 and listing_id = $2 and status = 'PENDING'", [userId, l.id]);
      if (same[0]) throw conflict("Une demande de visite est déjà en attente pour cette annonce.");
      const id = newId("vr");
      await db.query(
        "insert into ika_visit_requests (id, listing_id, requester_id, owner_id, proposed_at, note, central) values ($1,$2,$3,$4,$5,$6,true)",
        [id, l.id, userId, l.owner_id, when.toISOString(), String(input?.note ?? "").trim().slice(0, 300)],
      );
      for (const m of members) if (m !== userId) await notify(m, { kind: "VISIT_REQUEST", title: `Demande de visite : ${l.title}`, body: `Proposée le ${when.toISOString().slice(0, 16).replace("T", " ")} (heure du Mali)`, link: DESK_LINK });
      return { id };
    },

    /** Remplace `engagement.answerVisit` : une demande centrale est traitée par la boîte commune, jamais par le propriétaire. */
    async answerVisit(base, userId, visitId, input) {
      const row = await visitRow(visitId);
      if (!row || row.central !== true) return base(userId, visitId, input);
      if (row.requester_id === userId || row.owner_id === userId) throw forbidden("Seule la boîte commune répond à cette demande de visite.");
      return this.deskAnswerVisit(userId, visitId, input);
    },

    async deskAnswerVisit(staffId, visitId, input) {
      await requireDesk(staffId);
      const row = await visitRow(visitId);
      if (!row || row.central !== true) throw notFound("Demande introuvable.");
      return answer(row, staffId, { accept: input?.accept === true, note: input?.note });
    },

    async deskVisits(staffId) {
      await requireDesk(staffId);
      const rows = await db.query(
        `select v.id, v.listing_id, v.proposed_at, v.note, v.status, v.answer_note, v.owner_id, v.requester_id, l.title,
                (select name from ika_users u where u.id = v.requester_id) as requester_name,
                (select name from ika_users u where u.id = v.owner_id) as owner_name
           from ika_visit_requests v join ika_listings l on l.id = v.listing_id where v.central order by v.proposed_at desc limit 100`,
      );
      return rows.map((r) => ({ id: r.id, listingId: r.listing_id, title: r.title, proposedAt: r.proposed_at, note: r.note, status: r.status, answerNote: r.answer_note, requesterId: r.requester_id, requesterName: r.requester_name, ownerId: r.owner_id, ownerName: r.owner_name }));
    },

    /** Vue personnelle : le propriétaire ne voit jamais une demande centrale ; le demandeur voit le nom du site. */
    async personalVisits(base, userId) {
      const out = await base(userId);
      const central = await db.query("select id, owner_id, requester_id from ika_visit_requests where central and (owner_id = $1 or requester_id = $1)", [userId]);
      if (!central.length) return out;
      const hidden = new Set(central.filter((r) => r.owner_id === userId && r.requester_id !== userId).map((r) => r.id));
      const rename = new Set(central.filter((r) => r.requester_id === userId).map((r) => r.id));
      return out.filter((r) => !hidden.has(r.id)).map((r) => (rename.has(r.id) ? { ...r, otherName: brand() } : r));
    },

    /** Compteurs : les demandes centrales en attente ne comptent pas pour le propriétaire réel. */
    async personalUnread(base, userId) {
      const out = await base(userId);
      const rows = await db.query("select count(*)::int as n from ika_visit_requests where central and owner_id = $1 and requester_id <> $1 and status = 'PENDING'", [userId]);
      return { ...out, visits: Math.max(0, (out?.visits ?? 0) - (rows[0]?.n ?? 0)) };
    },
  };
}
