// Boîte commune des contacts centralisés : les messages des annonces et profils couverts arrivent aux comptes Superadmin/Admin désignés,
// jamais au propriétaire. Le propriétaire réel reste enregistré sur le fil (owner_id) mais n'y a plus accès. Chaque réponse garde son auteur réel.
// Le module enveloppe les points d'entrée de la messagerie existante : réglage éteint = comportement d'origine, strictement.
import { badRequest, conflict, forbidden, notFound, tooMany } from "../lib/errors.js";
import { newId } from "../lib/security.js";
import { brand } from "../lib/brand.js";

const MAX_MESSAGES_PER_HOUR = 30;
const DESK_LINK = "/owner#/contacts-centralises";
const UNAVAILABLE = "La messagerie est momentanément indisponible. Réessayez dans un instant.";

export function createCentralDesk({ db, accounts, contactCentral, notify }) {
  const cleanText = (body) => {
    const text = String(body ?? "").trim().slice(0, 1000);
    if (text.length < 2) throw badRequest("Le message est trop court.");
    return text;
  };

  /** Seuls les comptes de la boîte commune (revérifiés à chaque appel) et au moins Admin peuvent la lire ou y répondre. */
  async function requireDesk(staffId) {
    await accounts.requireStaff(staffId, "ADMIN");
    const members = await contactCentral.deskMembers();
    if (!members.includes(staffId)) throw forbidden("Vous ne faites pas partie de la boîte commune des contacts.");
    return members;
  }

  async function assertCanWrite(userId, deskIds) {
    if (deskIds.length) {
      const blocked = await db.query("select 1 from ika_user_blocks where blocker_id = any($1::text[]) and blocked_id = $2 limit 1", [deskIds, userId]);
      if (blocked[0]) throw forbidden("Ce message n'a pas pu être envoyé.");
    }
    const recent = await db.query("select count(*)::int as n from ika_messages where sender_id = $1 and created_at > now() - interval '1 hour'", [userId]);
    if (recent[0].n >= MAX_MESSAGES_PER_HOUR) throw tooMany("Trop de messages envoyés. Réessayez plus tard.");
  }

  async function notifyDesk(ids, userId, title, text) {
    for (const id of ids) if (id !== userId) await notify(id, { kind: "MESSAGE", title: `Nouveau message : ${title}`, body: text.slice(0, 120), link: DESK_LINK });
  }

  async function threadRow(threadId) {
    const rows = await db.query(
      `select t.id, t.central, t.owner_id, t.visitor_id, coalesce(l.title, left(pb.content, 60), 'Publication') as title
         from ika_threads t left join ika_listings l on l.id = t.listing_id left join ika_publications pb on pb.id = t.publication_id where t.id = $1`,
      [String(threadId ?? "").slice(0, 80)],
    );
    return rows[0] ?? null;
  }

  async function persistVisitorMessage(tx, thread, userId, text) {
    await tx.query("insert into ika_messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)", [newId("ms"), thread.id, userId, text]);
    await tx.query("update ika_threads set last_message_at = now(), visitor_read_at = now() where id = $1", [thread.id]);
  }

  async function notifyDesk(ids, userId, title, text) {
    for (const id of ids) if (id !== userId) {
      try { await notify(id, { kind: "MESSAGE", title: `Nouveau message : ${title}`, body: text.slice(0, 120), link: DESK_LINK }); }
      catch { /* Le message est conservé ; une panne d'alerte ne doit pas faire renvoyer le message. */ }
    }
  }

  async function writeVisitorMessage(thread, userId, text, deskIds) {
    await db.transaction((tx) => persistVisitorMessage(tx, thread, userId, text));
    await notifyDesk(deskIds, userId, thread.title, text);
    return { threadId: thread.id };
  }

  /** Premier message d'un visiteur vers une annonce ou une publication couverte : fil marqué central. */
  async function openCentral(userId, target, text) {
    const members = await contactCentral.deskMembers();
    if (!members.length) throw badRequest(UNAVAILABLE);
    await assertCanWrite(userId, members);
    let thread;
    await db.transaction(async (tx) => {
      const rows = target.publicationId
        ? await tx.query(
          `insert into ika_threads (id, publication_id, owner_id, visitor_id, central) values ($1,$2,$3,$4,true)
           on conflict (publication_id, visitor_id) where publication_id is not null do update set last_message_at = ika_threads.last_message_at returning id, central`,
          [newId("th"), target.publicationId, target.owner_id, userId])
        : await tx.query(
          `insert into ika_threads (id, listing_id, owner_id, visitor_id, central) values ($1,$2,$3,$4,true)
           on conflict (listing_id, visitor_id) do update set last_message_at = ika_threads.last_message_at returning id, central`,
          [newId("th"), target.id, target.owner_id, userId]);
      if (!rows[0] || rows[0].central !== true) throw conflict("La conversation existe déjà dans la messagerie personnelle. Actualisez la page avant de réessayer.");
      thread = { id: rows[0].id, title: target.title };
      await persistVisitorMessage(tx, thread, userId, text);
    });
    await notifyDesk(members, userId, thread.title, text);
    return { threadId: thread.id };
  }

  const mapNames = (central) => (row) => (central.has(row.id) ? { ...row, otherName: brand() } : row);

  return {
    /** Remplace `engagement.sendToListing`. Un fil personnel déjà ouvert avec le propriétaire continue comme avant. */
    async sendToListing(base, userId, listingId, body) {
      const route = await contactCentral.messagingRoute({ listingId });
      if (!route.central) return base(userId, listingId, body);
      const existing = await db.query("select central from ika_threads where listing_id = $1 and visitor_id = $2", [String(listingId ?? "").slice(0, 80), userId]);
      if (existing[0] && existing[0].central !== true) return base(userId, listingId, body);
      const profile = await accounts.ensureProfile(userId);
      accounts.assertCanPublish(profile);
      const text = cleanText(body);
      const rows = await db.query("select id, owner_id, title, status, visibility, expires_at from ika_listings where id = $1", [String(listingId ?? "").slice(0, 80)]);
      const l = rows[0];
      if (!l || l.status !== "PUBLISHED" || l.visibility === "HIDDEN" || (l.expires_at && new Date(l.expires_at) <= new Date())) throw notFound("Annonce introuvable.");
      if (l.owner_id === userId) throw badRequest("C'est votre propre annonce.");
      return openCentral(userId, { id: l.id, owner_id: l.owner_id, title: l.title }, text);
    },

    /** Remplace `engagement.sendToPublication` (profil et publications « Découvrir »). */
    async sendToPublication(base, userId, publicationId, body) {
      const rows = await db.query(
        `select pb.id, pb.user_id as owner_id, left(pb.content, 60) as title from ika_publications pb
           join ika_users u on u.id = pb.user_id and u.deleted_at is null join ika_profiles pr on pr.user_id = pb.user_id and pr.account_status <> 'BANNED'
          where pb.id = $1 and pb.status = 'PUBLISHED'`, [String(publicationId ?? "").slice(0, 80)]);
      const pub = rows[0];
      if (!pub) return base(userId, publicationId, body); // la messagerie d'origine produit son erreur habituelle
      const route = await contactCentral.messagingRoute({ ownerId: pub.owner_id });
      if (!route.central) return base(userId, publicationId, body);
      const existing = await db.query("select central from ika_threads where publication_id = $1 and visitor_id = $2", [pub.id, userId]);
      if (existing[0] && existing[0].central !== true) return base(userId, publicationId, body);
      const profile = await accounts.ensureProfile(userId);
      accounts.assertCanPublish(profile);
      const text = cleanText(body);
      if (pub.owner_id === userId) throw badRequest("C'est votre propre publication.");
      return openCentral(userId, { publicationId: pub.id, owner_id: pub.owner_id, title: pub.title }, text);
    },

    /** Remplace `engagement.reply` : un fil central est répondu par le visiteur ou par la boîte commune, jamais par le propriétaire. */
    async reply(base, userId, threadId, body) {
      const t = await threadRow(threadId);
      if (!t || t.central !== true) return base(userId, threadId, body);
      if (t.visitor_id === userId) {
        const profile = await accounts.ensureProfile(userId);
        accounts.assertCanPublish(profile);
        const text = cleanText(body);
        const members = await contactCentral.deskMembers();
        await assertCanWrite(userId, members);
        return writeVisitorMessage(t, userId, text, members);
      }
      return this.deskReply(userId, threadId, body);
    },

    /** Boîte commune : réponse d'un compte désigné. L'auteur réel (sender_id) est conservé ; le visiteur voit le nom du site. */
    async deskReply(staffId, threadId, body) {
      await requireDesk(staffId);
      const text = cleanText(body);
      const t = await threadRow(threadId);
      if (!t || t.central !== true) throw notFound("Conversation introuvable.");
      await db.transaction(async (tx) => {
        await tx.query("insert into ika_messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)", [newId("ms"), t.id, staffId, text]);
        await tx.query("update ika_threads set last_message_at = now(), owner_read_at = now() where id = $1", [t.id]);
      });
      await notify(t.visitor_id, { kind: "MESSAGE", title: `Nouveau message : ${t.title}`, body: text.slice(0, 120), link: `#/boite/${t.id}` }).catch(() => undefined);
      return { threadId: t.id };
    },

    async deskThreads(staffId) {
      await requireDesk(staffId);
      const rows = await db.query(
        `select t.id, t.listing_id, t.publication_id, t.owner_id, t.visitor_id, t.last_message_at,
                coalesce(l.title, left(pb.content, 60), 'Publication') as title,
                (t.owner_read_at is null or t.owner_read_at < t.last_message_at) as unread,
                (select body from ika_messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last_body,
                (select coalesce(nullif(p.full_name, ''), u.name) from ika_users u left join ika_profiles p on p.user_id = u.id where u.id = t.visitor_id) as visitor_name,
                (select coalesce(nullif(p.full_name, ''), u.name) from ika_users u left join ika_profiles p on p.user_id = u.id where u.id = t.owner_id) as owner_name
           from ika_threads t left join ika_listings l on l.id = t.listing_id left join ika_publications pb on pb.id = t.publication_id
          where t.central order by t.last_message_at desc limit 100`,
      );
      return rows.map((r) => ({ id: r.id, listingId: r.listing_id, publicationId: r.publication_id, title: r.title, visitorId: r.visitor_id, visitorName: r.visitor_name, ownerId: r.owner_id, ownerName: r.owner_name, lastBody: r.last_body, unread: r.unread, lastMessageAt: r.last_message_at }));
    },

    async deskThread(staffId, threadId) {
      await requireDesk(staffId);
      const t = await threadRow(threadId);
      if (!t || t.central !== true) throw notFound("Conversation introuvable.");
      const messages = await db.query(
        `select m.id, m.sender_id, m.body, m.created_at, (select coalesce(nullif(p.full_name, ''), u.name) from ika_users u left join ika_profiles p on p.user_id = u.id where u.id = m.sender_id) as author
           from ika_messages m where m.thread_id = $1 order by m.created_at asc limit 200`,
        [t.id],
      );
      await db.query("update ika_threads set owner_read_at = now() where id = $1", [t.id]);
      return { id: t.id, title: t.title, visitorId: t.visitor_id, ownerId: t.owner_id,
        messages: messages.map((m) => ({ id: m.id, fromVisitor: m.sender_id === t.visitor_id, authorId: m.sender_id, author: m.author ?? "", body: m.body, createdAt: m.created_at })) };
    },

    /** Vues personnelles : le propriétaire ne voit jamais un fil central ; le visiteur voit le nom du site, pas un compte personnel. */
    async personalThreads(base, userId) {
      const out = await base(userId);
      const central = await db.query("select id, owner_id, visitor_id from ika_threads where central and (owner_id = $1 or visitor_id = $1)", [userId]);
      if (!central.length) return out;
      const hidden = new Set(central.filter((r) => r.owner_id === userId && r.visitor_id !== userId).map((r) => r.id));
      const rename = new Set(central.filter((r) => r.visitor_id === userId).map((r) => r.id));
      return out.filter((r) => !hidden.has(r.id)).map(mapNames(rename));
    },

    async personalThread(base, userId, threadId) {
      const t = await threadRow(threadId);
      if (!t || t.central !== true) return base(userId, threadId);
      if (t.visitor_id !== userId) throw notFound("Conversation introuvable.");
      return { ...(await base(userId, threadId)), otherName: brand(), otherIsAdvertiser: true };
    },

    /** Compteurs : les fils centraux non lus ne comptent pas pour le propriétaire réel. */
    async personalUnread(base, userId) {
      const out = await base(userId);
      const rows = await db.query(
        `select count(*)::int as n from ika_threads t where t.central and t.owner_id = $1 and t.visitor_id <> $1 and (t.owner_read_at is null or t.owner_read_at < t.last_message_at)`,
        [userId],
      );
      return { ...out, threads: Math.max(0, (out?.threads ?? 0) - (rows[0]?.n ?? 0)) };
    },
  };
}
