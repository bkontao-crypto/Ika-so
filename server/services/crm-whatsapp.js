// WhatsApp depuis le CRM d'un annonceur : l'envoi part du numéro officiel de la plateforme, il est donc encadré (audit A-01, A-02).
// L'équipe (« contenu.gerer ») garde l'envoi libre. Un annonceur n'écrit qu'à une personne qui l'a réellement contacté, avec un quota.
import { AppError, forbidden, tooMany } from "../lib/errors.js";

const ROUTE_WINDOW_DAYS = 30; // un message entrant n'est rattaché qu'à un annonceur ayant écrit à ce numéro récemment
const digits = (value) => String(value ?? "").replace(/\D/g, "");
const international = (value) => { const d = digits(value); return d.length === 8 ? `223${d}` : d; };

export function createCrmWhatsApp({ db, accounts, whatsapp, crm, env = process.env }) {
  const dailyLimit = Math.max(1, Number(env.WHATSAPP_CRM_DAILY_LIMIT) || 20);
  // Modèles Meta utilisables par un annonceur (noms séparés par des virgules). Vide : aucun, seule l'équipe les envoie.
  const allowedTemplates = new Set(String(env.WHATSAPP_CRM_TEMPLATES ?? "").split(",").map((s) => s.trim()).filter(Boolean));

  async function isStaff(userId) {
    try { await accounts.requirePermission(userId, "contenu.gerer"); return true; } catch { return false; }
  }

  async function assertAdvertiser(userId) {
    await accounts.requireVerifiedPhone(userId);
    const [published] = await db.query("select 1 from ika_listings where owner_id = $1 and status = 'PUBLISHED' limit 1", [userId]);
    if (!published) throw forbidden("L'envoi WhatsApp est réservé aux annonceurs ayant une annonce en ligne.");
  }

  async function assertInteraction(userId, to) {
    const [known] = await db.query(
      `select 1 from ika_profiles p
        where right(regexp_replace(coalesce(p.phone, ''), '\\D', '', 'g'), 8) = right($2, 8)
          and p.user_id <> $1
          and (exists (select 1 from ika_visit_requests v where v.owner_id = $1 and v.central is not true and v.requester_id = p.user_id)
            or exists (select 1 from ika_threads t where t.owner_id = $1 and t.visitor_id = p.user_id)
            or exists (select 1 from ika_contact_events e join ika_listings l on l.id = e.listing_id where l.owner_id = $1 and e.user_id = p.user_id))
        limit 1`,
      [userId, to],
    );
    if (!known) throw forbidden("Vous ne pouvez écrire qu'à une personne qui vous a contacté depuis l'une de vos annonces.");
  }

  /** Réserve une place dans le quota journalier (compté et inscrit sous verrou, donc sûr en parallèle). */
  async function reserve(userId, to, text, limit) {
    return db.transaction(async (tx) => {
      await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`crm-wa:${userId}`]);
      if (limit) {
        const [used] = await tx.query(
          "select count(*)::int as n from ika_whatsapp_messages where sent_by = $1 and direction = 'outbound' and created_at > now() - interval '24 hours'",
          [userId],
        );
        if (Number(used.n) >= limit) throw tooMany(`Limite de ${limit} messages WhatsApp par jour atteinte.`);
      }
      const [row] = await tx.query(
        "insert into ika_whatsapp_messages (direction, phone_number, message_text, status, sent_by) values ('outbound', $1, $2, 'sent', $3) returning id",
        [to, String(text).slice(0, 4096), userId],
      );
      return row.id;
    });
  }

  async function deliver(userId, lead, { text, template, language, components }) {
    if (!whatsapp.isConfigured()) throw new AppError(503, "WhatsApp Business non configuré");
    const to = international(lead.contact_phone);
    const staff = await isStaff(userId);
    if (!staff) {
      await assertAdvertiser(userId);
      await assertInteraction(userId, to);
      if (template && !allowedTemplates.has(template)) throw forbidden("Ce modèle WhatsApp n'est pas autorisé pour les annonceurs.");
    }
    const log = await reserve(userId, to, template ? `[modèle] ${template}` : text, staff ? 0 : dailyLimit);
    let out;
    try {
      out = template ? await whatsapp.sendTemplate(to, template, language, staff ? components : []) : await whatsapp.sendText(to, text);
    } catch (error) {
      await db.query("update ika_whatsapp_messages set status = 'failed', error_text = $2, updated_at = now() where id = $1", [log, String(error?.message ?? error).slice(0, 500)]);
      throw error;
    }
    const messageId = out?.messages?.[0]?.id ?? null;
    if (messageId) await db.query("update ika_whatsapp_messages set wa_message_id = $2 where id = $1", [log, messageId]);
    return messageId;
  }

  return {
    sendText: (userId, lead, text) => deliver(userId, lead, { text }),
    sendTemplate: (userId, lead, template, language, components) => deliver(userId, lead, { template, language, components }),

    async listTemplates(userId) {
      const staff = await isStaff(userId);
      if (!staff) await assertAdvertiser(userId);
      const data = await whatsapp.listTemplates();
      const all = data.data || data;
      return staff ? all : all.filter((t) => allowedTemplates.has(t.name));
    },

    /**
     * Message reçu : rattaché à un contact seulement si UN SEUL annonceur a écrit à ce numéro récemment.
     * Sinon il reste dans la boîte de l'équipe : on ne devine jamais entre plusieurs comptes.
     */
    async receive(from, text) {
      const phone = digits(from);
      const senders = await db.query(
        `select distinct sent_by from ika_whatsapp_messages
          where phone_number = $1 and direction = 'outbound' and status <> 'failed' and sent_by is not null
            and created_at > now() - make_interval(days => $2)`,
        [phone, ROUTE_WINDOW_DAYS],
      );
      if (senders.length !== 1) return false;
      const [lead] = await db.query(
        `select id, advertiser_id, notes, status from ika_crm_leads
          where advertiser_id = $1 and right(regexp_replace(contact_phone, '\\D', '', 'g'), 8) = right($2, 8)
          order by updated_at desc limit 1`,
        [senders[0].sent_by, phone],
      );
      if (!lead) return false;
      const patch = { notes: (lead.notes ? lead.notes + "\n" : "") + `[WhatsApp reçu] ${String(text).slice(0, 300)}` };
      if (lead.status === "NEW") patch.status = "CONTACTED"; // jamais de recul d'un contact déjà avancé
      await crm.update(lead.advertiser_id, lead.id, patch);
      return true;
    },
  };
}
