// Messagerie en plein écran, à la manière de WhatsApp : discussions à gauche, conversation à droite (une seule à la fois sur téléphone).
import { api, fail, h, mount, toast } from "/js/dom.js";
import { app, refreshUnread } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";
import { field, select } from "/js/components/ui.js";
import { avatar, clock, dayLabel, listTime, ticks, attachmentPicker, attachmentView, presenceLine } from "/js/components/chat.js";
import { icon } from "/js/icons.js";
import { voiceRecorder, voiceView } from "/js/components/voice.js";
import { moduleNotice } from "/js/components/module-notice.js";

const USER_REPORT_REASONS = ["Harcèlement ou insultes", "Arnaque ou demande d'acompte", "Spam ou publicité", "Autre"];
const wide = () => window.matchMedia("(min-width: 900px)").matches;

export async function messagesPage() { await messagingScreen(null); }
export async function threadPage(id) { await messagingScreen(id); }

/** Colonne des discussions : recherche, liste rafraîchie toutes les 8 secondes. */
function threadList(threads, currentId) {
  let query = "";
  const list = h("ul", { class: "chat-list wa-rows" });
  const draw = () => {
    const rows = threads.filter((t) => !query || `${t.otherName ?? ""} ${t.title ?? ""} ${t.lastBody ?? ""}`.toLowerCase().includes(query));
    mount(list, rows.length ? rows.map((t) => {
      const unread = t.id !== currentId && t.unreadCount > 0;
      return h("li", null, h("a", { class: `chat-row${unread ? " unread" : ""}`, href: `#/boite/${encodeURIComponent(t.id)}`, "aria-current": t.id === currentId ? "page" : "false" },
        avatar(t.otherName),
        h("span", { class: "chat-main" },
          h("span", { class: "chat-line" }, h("strong", { class: "chat-name" }, t.otherName || "Utilisateur"), h("span", { class: "chat-time" }, t.lastMessageAt ? listTime(t.lastMessageAt) : "")),
          h("span", { class: "chat-listing" }, t.title),
          h("span", { class: "chat-line" }, h("span", { class: "chat-preview" }, t.lastMine ? ticks(t.lastRead) : null, t.blockedByMe ? "Personne bloquée" : (t.lastBody ?? "")),
            unread ? h("span", { class: "chat-badge" }, String(t.unreadCount)) : null))));
    }) : h("li", { class: "wa-none" }, threads.length ? "Aucune discussion ne correspond." : "Aucune discussion. Écrivez à un annonceur depuis une fiche d'annonce."));
  };
  draw();
  const hash = location.hash;
  const timer = setInterval(async () => {
    if (location.hash !== hash || !list.isConnected) return clearInterval(timer);
    if (document.hidden) return;
    try { threads = await api("/me/threads"); draw(); } catch { /* hors connexion */ }
  }, 8000);
  const search = h("input", { class: "input", type: "search", "aria-label": "Rechercher une discussion", placeholder: "Rechercher", onInput: (e) => { query = e.target.value.trim().toLowerCase(); draw(); } });
  return [h("div", { class: "wa-search" }, search), list];
}

async function messagingScreen(id) {
  if (needLogin()) return;
  let hash = location.hash;
  const [threads, counts] = await Promise.all([api("/me/threads"), api("/me/unread").catch(() => ({}))]);
  if (location.hash !== hash) return;
  // Grand écran : la discussion la plus récente s'ouvre à droite.
  // L'adresse est corrigée sans relancer la navigation : l'écran n'est dessiné qu'une fois (pas de clignotement).
  if (!id && wide() && threads.length) {
    id = threads[0].id;
    history.replaceState(history.state, "", `#/boite/${encodeURIComponent(id)}`);
    hash = location.hash;
    window.dispatchEvent(new Event("ika:route-replaced"));
  }
  const open = id ? await conversation(id) : null;
  if (location.hash !== hash) return;
  document.body.classList.add("wa-open");
  const alerts = (counts.notifications ?? 0) + (counts.visits ?? 0);
  mount(app, h("div", { class: `wa${id ? " has-thread" : ""}` },
    h("aside", { class: "wa-side", "aria-label": "Discussions" },
      h("header", { class: "wa-top" },
        h("a", { class: "wa-home", href: "#/", "aria-label": "Accueil du site", title: "Accueil du site" }, icon("home")),
        h("h1", null, "Messages"),
        h("a", { class: "wa-alerts", href: "#/boite", "aria-label": alerts ? `Alertes et visites, ${alerts} non lue(s)` : "Alertes et visites" }, icon("bell"), alerts ? h("span", { class: "chat-badge" }, String(alerts)) : null)),
      threadList(threads, id)),
    h("div", { class: "wa-main" }, open ? open.view : h("p", { class: "wa-none" }, "Choisissez une discussion."))));
  open?.start();
}

async function conversation(id) {
  const t = await api(`/me/threads/${encodeURIComponent(id)}`);
  refreshUnread();
  const hash = `#/boite/${encodeURIComponent(id)}`;
  const body = h("textarea", { class: "input", rows: "1", maxlength: "1000", "aria-label": "Votre message", placeholder: "Votre message" });
  const grow = () => { body.style.height = "auto"; body.style.height = `${Math.min(body.scrollHeight, 140)}px`; };
  const list = h("ul", { class: "chat-body", "aria-live": "polite", "aria-label": "Messages" });
  let count = -1; let timer = null;
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  function drawMessages(messages, stick) {
    let last = "";
    const items = [];
    for (const m of messages) {
      const day = dayLabel(m.createdAt);
      if (day !== last) { items.push(h("li", { class: "chat-day" }, h("span", null, day))); last = day; }
      items.push(h("li", { class: `bubble-row ${m.mine ? "mine" : ""}` }, h("div", { class: `bubble ${m.mine ? "bubble-mine" : "bubble-their"}` },
        m.voice ? voiceView(m.voice) : h("p", null, m.body), attachmentView(m.attachment), h("span", { class: "bubble-meta" }, h("time", { datetime: m.createdAt }, clock(m.createdAt)), m.mine ? ticks(m.read) : null))));
    }
    mount(list, items.length ? items : h("li", { class: "chat-day" }, h("span", null, "Aucun message")));
    if (stick) list.scrollTop = list.scrollHeight;
  }
  async function refresh() {
    if (location.hash !== hash) return stop(); // on a quitté la conversation
    try {
      const fresh = await api(`/me/threads/${encodeURIComponent(id)}`);
      const changed = fresh.messages.length !== count || fresh.messages.some((m, i) => m.read !== t.messages[i]?.read);
      if (changed) { const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80; t.messages = fresh.messages; count = fresh.messages.length; drawMessages(fresh.messages, atBottom); refreshUnread(); }
    } catch { /* hors connexion : on réessaie au prochain passage */ }
  }
  const picker = attachmentPicker();
  const mic = voiceRecorder();
  const send = async () => {
    const text = body.value.trim();
    try {
      const voice = await mic.read();
      const attachment = voice ? null : await picker.read();
      if (text.length < 2 && !attachment && !voice) return;
      await api(`/me/threads/${encodeURIComponent(id)}/messages`, { method: "POST", body: { body: voice ? "" : text, attachment, voice } });
      if (voice) mic.clear(); else { body.value = ""; picker.clear(); grow(); }
      const fresh = await api(`/me/threads/${encodeURIComponent(id)}`);
      t.messages = fresh.messages; count = fresh.messages.length; drawMessages(fresh.messages, true);
    } catch (error) { fail(error); }
  };
  body.addEventListener("input", grow);
  // Ordinateur : Entrée envoie, Maj+Entrée saute une ligne. Téléphone : Entrée saute une ligne (comme WhatsApp).
  body.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(); } });
  const setBlock = async (on) => {
    if (on && !window.confirm("Bloquer cette personne ? Elle ne pourra plus vous écrire ni demander de visite. Vous pouvez la débloquer à tout moment.")) return;
    try { stop(); await api(`/me/threads/${encodeURIComponent(id)}/${on ? "block" : "unblock"}`, { method: "POST", body: {} }); toast(on ? "Personne bloquée." : "Personne débloquée."); messagingScreen(id); } catch (error) { fail(error); }
  };
  let reason = USER_REPORT_REASONS[0];
  const details = h("textarea", { class: "input", rows: "3", maxlength: "1000", "aria-label": "Précisions facultatives", placeholder: "Précisions facultatives" });
  const dialog = h("dialog", { "aria-labelledby": "ureport-title" }, h("form", { class: "pad stack", method: "dialog" },
    h("h2", { id: "ureport-title" }, "Signaler cette personne"),
    field("Motif", select(USER_REPORT_REASONS, reason, (v) => { reason = v; })), details,
    h("p", { class: "small muted" }, "La modération ne reçoit que les 10 derniers messages de cette conversation, pas le reste."),
    h("div", { class: "row" }, h("button", { class: "btn btn-quiet", value: "cancel" }, "Annuler"),
      h("button", { class: "btn btn-primary", type: "button", onClick: async () => {
        try { await api(`/me/threads/${encodeURIComponent(id)}/report`, { method: "POST", body: { reason, details: details.value } }); dialog.close(); toast("Signalement transmis à la modération."); } catch (error) { fail(error); }
      } }, "Envoyer"))));
  const view = [
    h("section", { class: "chat" },
      h("header", { class: "chat-head" },
        h("a", { class: "wa-back", href: "#/messages", "aria-label": "Retour aux discussions" }, "←"),
        avatar(t.otherName),
        h("div", { class: "chat-who" }, h("h1", null, t.otherName || "Conversation"), t.listingId ? h("a", { class: "small", href: `#/annonce/${encodeURIComponent(t.listingId)}` }, t.title) : h("a", { class: "small", href: "#/decouvrir" }, `Publication : ${t.title}`), presenceLine(id, body)),
        h("div", { class: "chat-actions" },
          t.otherIsAdvertiser ? h("a", { class: "btn btn-quiet btn-small", href: `#/annonceur/${encodeURIComponent(t.otherId)}` }, "Profil") : null,
          h("button", { class: "btn btn-quiet btn-small", type: "button", onClick: () => dialog.showModal() }, "Signaler"),
          h("button", { class: "btn btn-quiet btn-small", type: "button", onClick: () => setBlock(!t.blockedByMe) }, t.blockedByMe ? "Débloquer" : "Bloquer"))),
      list,
      t.blockedByMe
        ? h("p", { class: "notice chat-blocked" }, "Vous avez bloqué cette personne. Débloquez-la pour lui écrire.")
        : h("form", { class: "chat-composer", "data-module": "messaging", onSubmit: (e) => { e.preventDefault(); send(); } }, picker.el, mic.el, body,
            h("button", { class: "chat-send", type: "submit", "aria-label": "Envoyer le message" }, icon("send"))),
      moduleNotice("messaging")),
    dialog,
  ];
  count = t.messages.length;
  // La liste est descendue en bas une fois affichée ; le rafraîchissement démarre avec elle.
  return { view, start: () => { drawMessages(t.messages, true); timer = setInterval(refresh, 8000); } };
}
