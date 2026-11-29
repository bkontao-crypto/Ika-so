// Mode de contact et coordonnées personnalisées d'UNE annonce (modes A propriétaire, B centralisé IKA SÔ, C personnalisé).
// Réservé au Superadmin et aux administrateurs habilités (membres de la boîte commune des contacts) ; le propriétaire de l'annonce ne les modifie pas.
// Chaque changement est journalisé avec l'état avant et après. Sans choix (mode vide), la règle par défaut de la catégorie s'applique.
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { CONTACT_MODES, normalizePhone } from "../lib/contact-central.js";

export function createListingContact({ db, accounts, contactCentral, moderationAudit = null }) {
  async function requireManager(staffId) {
    const actor = await accounts.requireStaff(staffId, "ADMIN");
    if (actor?.staff_role === "SUPERADMIN") return actor;
    const members = await contactCentral.deskMembers();
    if (!members.includes(staffId)) throw forbidden("Réservé au Superadmin et aux administrateurs habilités (boîte commune des contacts).");
    return actor;
  }

  async function read(listingId) {
    const rows = await db.query(
      "select id, title, owner_id, contact_mode, contact_custom_phone, contact_custom_whatsapp from ika_listings where id = $1",
      [String(listingId ?? "").slice(0, 80)],
    );
    if (!rows[0]) throw notFound("Annonce introuvable.");
    return rows[0];
  }

  const state = (row) => ({ mode: row.contact_mode ?? null, customPhone: row.contact_custom_phone ?? null, customWhatsapp: row.contact_custom_whatsapp ?? null });

  return {
    async getListingContact(staffId, listingId) {
      await requireManager(staffId);
      const row = await read(listingId);
      const effective = await contactCentral.forListing({ listingId: row.id });
      return { listingId: row.id, title: row.title, ownerId: row.owner_id, ...state(row), effective: { active: effective.active, mode: effective.mode, routing: effective.routing, category: effective.category ?? null, phone: effective.phone, whatsapp: effective.whatsapp } };
    },

    async setListingContact(staffId, listingId, input) {
      await requireManager(staffId);
      const row = await read(listingId);
      const mode = input?.mode === undefined || input?.mode === null || input?.mode === "" ? null : input.mode;
      if (mode !== null && !CONTACT_MODES.includes(mode)) throw badRequest("Mode de contact inconnu.");
      let customPhone = null;
      let customWhatsapp = null;
      if (mode === "CUSTOM") {
        customPhone = normalizePhone(input?.customPhone);
        if (!customPhone) throw badRequest("Contact personnalisé : renseignez un téléphone valide au format international (par exemple +223 70 00 00 00).");
        const given = String(input?.customWhatsapp ?? "").trim();
        if (given) {
          customWhatsapp = normalizePhone(given);
          if (!customWhatsapp) throw badRequest("WhatsApp personnalisé : numéro invalide (format international).");
        }
      }
      const before = state(row);
      await db.query("update ika_listings set contact_mode = $2, contact_custom_phone = $3, contact_custom_whatsapp = $4 where id = $1", [row.id, mode, customPhone, customWhatsapp]);
      const after = { mode, customPhone, customWhatsapp };
      await moderationAudit?.log(staffId, { action: "LISTING_CONTACT_UPDATE", targetType: "listing", targetId: row.id, details: { before, after } });
      return { listingId: row.id, ...after };
    },
  };
}
