def ed(f,a,b,n=1):
    s=open(f).read(); assert a in s,(f,a); open(f,'w').write(s.replace(a,b,n))
p='server/services/engagement.js'
ed(p,'    // ---------- Blocage et signalement d\'une personne ----------','''    /**
     * Battement de présence pendant qu'une conversation est ouverte. Renvoie l'état de l'autre personne.
     * Rien n'est montré en cas de blocage (dans un sens ou l'autre) ni pour les échanges avec l'équipe.
     */
    async presence(userId, threadId, typing = false) {
      const t = await threadFor(userId, threadId);
      await db.query(
        `insert into ika_presence (user_id, last_seen_at, typing_thread_id, typing_until)
         values ($1, now(), $2, case when $3::boolean then now() + interval '8 seconds' end)
         on conflict (user_id) do update set last_seen_at = now(), typing_thread_id = excluded.typing_thread_id, typing_until = excluded.typing_until`,
        [userId, t.id, typing === true],
      );
      const hidden = { online: false, typing: false, lastSeenAt: null };
      const other = t.owner_id === userId ? t.visitor_id : t.owner_id;
      if (t.central) return hidden;
      const blocked = await db.query(
        "select 1 from ika_user_blocks where (blocker_id = $1 and blocked_id = $2) or (blocker_id = $2 and blocked_id = $1)", [userId, other]);
      if (blocked.length) return hidden;
      const rows = await db.query(
        `select last_seen_at, last_seen_at > now() - interval '30 seconds' as online,
                coalesce(typing_thread_id = $2 and typing_until > now(), false) as typing
           from ika_presence where user_id = $1`, [other, t.id]);
      if (!rows[0]) return hidden;
      return { online: rows[0].online, typing: rows[0].typing, lastSeenAt: rows[0].last_seen_at };
    },

    // ---------- Blocage et signalement d\'une personne ----------''')
ed('server/routes/index.js','  router.post("/me/threads/:id/block"','''  router.post("/me/threads/:id/presence", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await engagement.presence(requireUser(req), id(req), req.body?.typing === true));
  });
  router.post("/me/threads/:id/block"''')
ed('server/services/rights.js','        // Publications du compte : leurs images','        await tx.query("delete from ika_presence where user_id = $1", [userId]);\n        // Publications du compte : leurs images')
open('public/js/components/chat.js','a').write('''
/** « En ligne », « écrit… » ou dernière activité de l'autre personne. S'arrête quand la conversation quitte l'écran. */
export function presenceLine(threadId, input) {
  const el = h("p", { class: "presence", "aria-live": "polite" });
  let lastKey = 0, shown = false, timer = null;
  const beat = async () => {
    if (shown && !el.isConnected) { clearInterval(timer); return; }
    shown ||= el.isConnected;
    if (document.hidden) return;
    try {
      const typing = Date.now() - lastKey < 4000 && Boolean(input.value.trim());
      const p = await api(`/me/threads/${encodeURIComponent(threadId)}/presence`, { method: "POST", body: { typing } });
      el.textContent = p.typing ? "En train d'écrire…" : p.online ? "En ligne"
        : p.lastSeenAt ? `Hors ligne · vu ${listTime(p.lastSeenAt)}` : "";
    } catch { el.textContent = ""; }
  };
  input.addEventListener("input", () => { const first = Date.now() - lastKey >= 4000; lastKey = Date.now(); if (first) beat(); });
  timer = setInterval(beat, 5000);
  beat();
  return el;
}
''')
ed('public/js/components/chat.js','import { h } from "/js/dom.js";','import { h, api } from "/js/dom.js";')
open('public/css/components.css','a').write('.presence { margin: 0; font-size: .75rem; opacity: .75; min-height: 1em; }\n')
p='public/js/pages/inbox.js'
ed(p,'attachmentPicker, attachmentView }','attachmentPicker, attachmentView, presenceLine }')
p='server/lib/rules.js'
ed(p,'current === "REJECTED" || current === "EXPIRED"','current === "REJECTED" || current === "CORRECTION" || current === "EXPIRED"')
ed(p,'if (action !== "APPROVE" && action !== "REJECT") {','if (!["APPROVE", "REJECT", "CORRECTION", "SUSPEND", "REACTIVATE"].includes(action)) {')
ed(p,'        throw new Error("Le motif de refus est obligatoire.");\n    }','        throw new Error("Le motif de refus est obligatoire.");\n    }\n    if ((action === "CORRECTION" || action === "SUSPEND") && reason.trim().length < 3) {\n        throw new Error("Le motif est obligatoire.");\n    }')
p='server/services/moderation.js'
ed(p,'      asBadRequest(() => assertDecision(action, reason));\n','''      asBadRequest(() => assertDecision(action, reason));
      const step = {
        CORRECTION: { from: "PENDING", to: "CORRECTION", kind: "LISTING_CORRECTION", title: "Corrections demandées" },
        SUSPEND: { from: "PUBLISHED", to: "SUSPENDED", kind: "LISTING_SUSPENDED", title: "Annonce suspendue" },
        REACTIVATE: { from: "SUSPENDED", to: "PUBLISHED", kind: "LISTING_APPROVED", title: "Annonce remise en ligne" },
      }[action];
      if (step) {
        const note = step.to === "PUBLISHED" ? null : reason;
        await db.transaction(async (tx) => {
          const rows = await tx.query(
            `update ika_listings set status = $2, moderation_note = $3, updated_at = now(),
               featured_until = case when $2 = 'PUBLISHED' then featured_until end
             where id = $1 and status = $4 returning id`,
            [id, step.to, note, step.from],
          );
          if (!rows[0]) throw conflict("Annonce déjà traitée.");
          await tx.query(
            "insert into ika_listing_events (listing_id, actor_id, actor_kind, action, old_value, new_value) values ($1,$2,'STAFF',$3,$4,$5)",
            [id, userId, action, step.from, step.to],
          );
          await accounts.audit(userId, action, id, reason, tx);
          await moderationAudit?.log(userId, { action: `listing_${action.toLowerCase()}`, targetType: "listing", targetId: id, details: { reason, status: step.to } }, tx);
        });
        const [owner] = await db.query("select owner_id, title from ika_listings where id = $1", [id]);
        await engagement.notify(owner.owner_id, { kind: step.kind, title: `${step.title} : ${owner.title}`, body: note ?? "", link: "#/mes-annonces" });
        return { ok: true };
      }
''')
p='server/lib/notifier.js'
ed(p,'"LISTING_REJECTED"','"LISTING_REJECTED", "LISTING_CORRECTION", "LISTING_SUSPENDED"')
ed(p,'LISTING_REJECTED: "Votre annonce a été refusée",','LISTING_REJECTED: "Votre annonce a été refusée", LISTING_CORRECTION: "Votre annonce est à corriger", LISTING_SUSPENDED: "Votre annonce est suspendue",')
p='server/services/listings.js'
ed(p,'["PUBLISHED", "REJECTED", "EXPIRED", "PENDING", "DRAFT"]','["PUBLISHED", "REJECTED", "CORRECTION", "EXPIRED", "PENDING", "DRAFT"]')
ed(p,'      if (outcome === "RENEW") {','      if (row.status === "SUSPENDED") throw conflict("Cette annonce est suspendue par la modération.");\n      if (outcome === "RENEW") {')
p='server/services/advertiser-center.js'
s=open(p).read().replace("l.status in ('PUBLISHED', 'PENDING', 'REJECTED', 'EXPIRED')","l.status in ('PUBLISHED', 'PENDING', 'REJECTED', 'EXPIRED', 'CORRECTION', 'SUSPENDED')"); open(p,'w').write(s)
# écrans annonceur
p='public/js/pages/account.js'
ed(p,'const STATUS_LABEL = { ','const STATUS_LABEL = { CORRECTION: "À corriger", SUSPENDED: "Suspendue", ')
ed(p,'["PUBLISHED", "REJECTED", "EXPIRED", "PENDING"]','["PUBLISHED", "REJECTED", "CORRECTION", "EXPIRED", "PENDING"]')
ed(p,'item.status === "REJECTED" || item.status === "EXPIRED" ? btn("Renvoyer"','["REJECTED", "CORRECTION", "EXPIRED"].includes(item.status) ? btn("Renvoyer"')
ed(p,'item.status !== "ARCHIVED" ? btn("Archiver"','!["ARCHIVED", "SUSPENDED"].includes(item.status) ? btn("Archiver"')
p='public/js/pages/mon-profil.js'
ed(p,'const STATUS = { ','const STATUS = { CORRECTION: ["amber", "À corriger"], SUSPENDED: ["red", "Suspendue"], ')
ed(p,'["PUBLISHED", "REJECTED", "EXPIRED", "PENDING"]','["PUBLISHED", "REJECTED", "CORRECTION", "EXPIRED", "PENDING"]')
ed(p,'l.status === "REJECTED" && l.moderationNote','["REJECTED", "CORRECTION", "SUSPENDED"].includes(l.status) && l.moderationNote')
p='public/js/pages/compte-unifie.js'
ed(p,'["PUBLISHED", "REJECTED", "EXPIRED", "PENDING"]','["PUBLISHED", "REJECTED", "CORRECTION", "EXPIRED", "PENDING"]')
for p in ['public/js/pages/centre.js','public/js/pages/centre-standard.js']:
    ed(p,'const STATUS = { ','const STATUS = { CORRECTION: ["À corriger", "pill-warn"], SUSPENDED: ["Suspendue", "pill-warn"], ')
# écrans de l'équipe
p='public/js/owner/v-modules.js'
ed(p,'r.featured ? "Retirer de la une" : "Mettre à la une")) }], d.online','''r.featured ? "Retirer de la une" : "Mettre à la une"), h("button", { class: "btn sm", type: "button", onClick: async () => { const v = await formDialog("Suspendre l'annonce", [{ name: "reason", label: "Motif (transmis à l'annonceur)", type: "textarea", required: true, min: 3, max: 500 }], { submit: "Suspendre" }); if (v) act(() => api(`/staff/listings/${encodeURIComponent(r.id)}/decision`, { method: "POST", body: { action: "SUSPEND", reason: v.reason } }), "Annonce suspendue.", reload); } }, "Suspendre")) }], d.online''')
ed(p,'panel("En ligne (20 dernières)", null, online))','''panel("En ligne (20 dernières)", null, online)),
      d.suspended?.length ? panel("Annonces suspendues", null, table([{ label: "Annonce", key: "title" }, { label: "Motif", key: "moderationNote" }, { label: "", render: (r) => h("button", { class: "btn sm", type: "button", onClick: () => act(() => api(`/staff/listings/${encodeURIComponent(r.id)}/decision`, { method: "POST", body: { action: "REACTIVATE" } }), "Annonce remise en ligne.", reload) }, "Remettre en ligne") }], d.suspended)) : null''')
s=open(p).read(); a=s.index('const v = await formDialog("Refuser l\'annonce"'); start=s.rfind('h("button"',0,a)
s=s[:start]+'''h("button", { class: "btn sm", type: "button", onClick: async () => { const v = await formDialog("Demander des corrections", [{ name: "reason", label: "Ce qu'il faut corriger", type: "textarea", required: true, min: 3, max: 500 }], { submit: "Envoyer" }); if (v) act(() => api(`/staff/listings/${enc(r.id)}/decision`, { method: "POST", body: { action: "CORRECTION", reason: v.reason } }), "Corrections demandées.", refresh); } }, "À corriger"),
        '''+s[start:]
open(p,'w').write(s)
en={"À corriger":"Needs changes","Suspendue":"Suspended","Suspendre":"Suspend","Suspendre l'annonce":"Suspend the listing","Motif (transmis à l'annonceur)":"Reason (sent to the advertiser)","Annonce suspendue.":"Listing suspended.","Annonces suspendues":"Suspended listings","Annonce remise en ligne.":"Listing back online.","Remettre en ligne":"Put back online","Demander des corrections":"Request changes","Ce qu'il faut corriger":"What needs to be fixed","Corrections demandées.":"Changes requested.","Cette annonce est suspendue par la modération.":"This listing is suspended by moderation."}
p='public/js/i18n/dictionaries/en.js'; s=open(p).read()
add=''.join(f'  "{k}": "{v}",\n' for k,v in en.items() if f'"{k}":' not in s)
ed(p,'  "Autre": "Other",\n','  "Autre": "Other",\n'+add)
p='public/js/pages/inbox.js'
ed(p,'h("span", null, cur.title)))),','h("span", null, cur.title)), presenceLine(cur.id, input))),')
t=open(p).read(); a=t.index('h("div", { class: "chat-who" }'); e=t.index('\n',a)
t=t[:a]+t[a:e][:-2]+', presenceLine(id, body)),'+t[e:]
open(p,'w').write(t)
p='public/js/i18n/dictionaries/en.js'
for k,v in [("En ligne","Online"),("En train d'écrire…","Typing…")]:
    if f'"{k}":' not in open(p).read(): ed(p,'  "Autre": "Other",\n',f'  "Autre": "Other",\n  "{k}": "{v}",\n')
p='server/services/moderation.js'
ed(p,'      const journal = await db.query(','      const suspended = await db.query("select id, title, moderation_note from ika_listings where status = \'SUSPENDED\' order by updated_at desc limit 50");\n      const journal = await db.query(')
ed(p,'        online: online.map((row) => ({','        suspended: suspended.map((row) => ({ id: row.id, title: row.title, moderationNote: row.moderation_note ?? "" })),\n        online: online.map((row) => ({')
