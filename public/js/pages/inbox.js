import { api, fail, formatDate, h, mount, toast } from "/js/dom.js";
import { S, app, refreshUnread } from "/js/core/state.js";
import { currentRoute, needLogin } from "/js/core/router.js";
import { notificationTarget } from "/js/core/notification-target.js";
import { field, select } from "/js/components/ui.js";
import { icon } from "/js/icons.js";
import { createVisitPlanner, isActiveVisit, loadBoiteCss } from "/js/components/visit-planner.js";

const KIND = { SEARCH_MATCH: "Alerte", SEARCH_DIGEST: "Résumé", MESSAGE: "Message", VISIT_REQUEST: "Visite", VISIT_ANSWER: "Visite", LISTING_APPROVED: "Annonce", LISTING_REJECTED: "Annonce", ADVERTISER_APPLICATION: "Demande annonceur", LISTING_PENDING: "Annonce à valider", FEATURED_REQUEST: "Mise à la une", PREMIUM_REQUEST: "Demande Premium", PREMIUM: "Premium", TEAM_REQUEST: "Équipe" };
const FILTER = { transaction: "Transaction", category: "Type", zone: "Quartier", maxPrice: "Prix max", minPrice: "Prix min", minSurface: "Surface min (m²)", bedrooms: "Chambres min.", q: "Mots" };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const frDay = (iso) => cap(new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", year: "numeric" }));
const frShort = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const bxToast = (message) => {
  let box = document.querySelector(".bx-toasts");
  if (!box) { box = h("div", { class: "bx-toasts", "aria-live": "polite" }); document.body.append(box); }
  const t = h("div", { class: "bx-toast", role: "status" }, h("i"), h("span", null, message));
  box.append(t);
  requestAnimationFrame(() => t.classList.add("is-on"));
  setTimeout(() => { t.classList.remove("is-on"); setTimeout(() => t.remove(), 300); }, 3000);
};

export async function inboxPage() {
  if (needLogin()) return;
  document.body.classList.remove("in-chat");
  loadBoiteCss(); // en-tête commun aux trois onglets et onglet Visites (voir components/visit-planner.js)
  let tab = currentRoute().params.get("onglet") || "alertes";
  // Les conversations ont leur écran plein : les anciens liens « ?onglet=messages » y mènent.
  if (tab === "messages") return location.replace("#/messages");
  if (!["alertes", "visites"].includes(tab)) tab = "alertes";
  let filter = "all"; let query = "";
  let from = ""; let to = ""; // filtre « entre deux dates » (AAAA-MM-JJ), commun aux trois onglets
  const [notes, searches, threads, visits, prefs, team] = await Promise.all([api("/me/notifications"), api("/me/searches"), api("/me/threads"), api("/me/visits"), api("/me/alert-prefs").catch(() => ({ mode: "INSTANT" })), api("/me/team-requests").catch(() => ({ received: [] }))]);
  const unreadNotes = () => notes.filter((n) => !n.read).length;
  const reload = async () => { await refreshUnread(); inboxPage(); };
  const catOf = (n) => (n.kind === "TEAM_REQUEST" ? "equipe" : "annonces");
  // Jour local entier : « du » commence à 00:00, « au » finit à 23:59:59 (le jour choisi est inclus).
  const inRange = (iso) => {
    if (!from && !to) return true;
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return false;
    if (from && t < new Date(`${from}T00:00:00`).getTime()) return false;
    if (to && t > new Date(`${to}T23:59:59.999`).getTime()) return false;
    return true;
  };
  const markRead = async (n) => {
    if (n.read) return;
    n.read = true; draw();
    try { await api("/me/notifications/read", { method: "POST", body: { id: n.id } }); refreshUnread(); } catch { /* sera resynchronisé au prochain chargement */ }
  };
  const threadIdOf = (link) => { const m = /^#\/boite\/([^/?]+)$/.exec(link || ""); return m ? decodeURIComponent(m[1]) : null; };

  // ---- En-tête commun aux trois onglets (créé une fois : la saisie de recherche garde le focus) ----
  // Ligne du titre : date du jour à droite. Ligne des onglets : onglets à gauche, période (Du / au) puis recherche à droite.
  const pillText = h("span");
  const pill = h("span", { class: "bx-pill" }, h("span", { class: "bx-dot" }), pillText);
  const search = h("input", { type: "text", "aria-label": "Rechercher", placeholder: "Rechercher (ACI 2000, Hamdallaye...)", onInput: (e) => { query = e.target.value.trim().toLowerCase(); drawPanel(); } });
  const tabsNav = h("nav", { class: "bx-tabs", "aria-label": "Onglets de la boîte", role: "tablist" });
  const host = h("div", { id: "inbox-body" });

  // ---- Filtre entre deux dates (créé une fois : les champs gardent le focus) ----
  const fromInput = h("input", { type: "date", "aria-label": "Du (date de début)", onChange: (e) => { from = e.target.value; if (from && to && from > to) { to = from; toInput.value = to; } syncRange(); drawPanel(); } });
  const toInput = h("input", { type: "date", "aria-label": "Au (date de fin)", onChange: (e) => { to = e.target.value; if (from && to && to < from) { from = to; fromInput.value = from; } syncRange(); drawPanel(); } });
  const clearRange = h("button", { type: "button", class: "bx-a is-no", hidden: true, onClick: () => { from = ""; to = ""; fromInput.value = ""; toInput.value = ""; syncRange(); drawPanel(); } }, "Effacer les dates");
  const syncRange = () => { clearRange.hidden = !from && !to; };
  const rangeBar = h("div", { class: "bx-range", role: "group", "aria-label": "Filtrer entre deux dates" },
    icon("calendar"), h("span", null, "Du"), fromInput, h("span", null, "au"), toInput, clearRange);

  const drawHead = () => {
    const n = unreadNotes();
    pill.hidden = n === 0; pillText.textContent = n === 1 ? "1 alerte non lue" : `${n} alertes non lues`;
    const mk = (key, glyph, label, count, cls) => h("button", { type: "button", role: "tab", class: "bx-tab", "aria-selected": String(tab === key), onClick: () => { if (key === "messages") { location.hash = "#/messages"; return; } tab = key; draw(); } },
      icon(glyph), h("span", null, label), count ? h("span", { class: `bx-count ${cls}` }, String(count)) : null);
    mount(tabsNav, mk("alertes", "bell", "Alertes", n, "is-alert"), mk("messages", "message", "Messages", threads.length, ""), mk("visites", "calendar-check", "Visites", visits.filter(isActiveVisit).length, "is-plain"));
  };

  // ---- Alertes ----
  const alertsPanel = () => {
    const matches = (n) => {
      const okF = filter === "all" || (filter === "unread" && !n.read) || filter === catOf(n);
      const okQ = !query || `${n.title ?? ""} ${n.body ?? ""} ${KIND[n.kind] ?? ""}`.toLowerCase().includes(query);
      return okF && okQ && inRange(n.createdAt);
    };
    const rows = notes.filter(matches);
    const fp = (key, label, extra, tail) => h("button", { type: "button", class: "bx-fp", "aria-pressed": String(filter === key), onClick: () => { filter = key; drawPanel(); } }, label, extra ?? null, tail ?? null);
    const card = (n) => {
      const glyph = n.kind === "TEAM_REQUEST" ? "users" : n.kind === "MESSAGE" ? "message" : "info";
      const inv = n.kind === "TEAM_REQUEST" ? (team.received ?? []).find((r) => r.name && String(n.title).startsWith(r.name)) : null;
      const tid = n.kind === "MESSAGE" ? threadIdOf(n.link) : null;
      const target = notificationTarget(n, { staffRole: S.meta?.staffRole ?? null });
      let action = null;
      let go = null; // même effet que le bouton, déclenché par le clic sur toute la ligne
      if (inv) {
        const reply = (ok) => async (e) => { e.stopPropagation(); try { await api(`/me/team-requests/${encodeURIComponent(inv.linkId)}/${ok ? "accept" : "decline"}`, { method: "POST", body: {} }); bxToast(ok ? "Invitation acceptée." : "Invitation déclinée."); reload(); } catch (error) { fail(error); } };
        action = h("div", { class: "bx-acts" }, h("button", { type: "button", class: "bx-a is-go", onClick: reply(true) }, "Accepter"), h("button", { type: "button", class: "bx-a is-no", onClick: reply(false) }, "Refuser"));
      } else if (tid) {
        go = () => { markRead(n); location.hash = `#/boite/${encodeURIComponent(tid)}`; };
        action = h("button", { type: "button", class: "bx-a is-mint", onClick: (e) => { e.stopPropagation(); go(); } }, h("span", null, "Répondre"), icon("arrow-right"));
      } else if (target && target !== "#/boite") {
        const visit = n.kind === "VISIT_REQUEST" || n.kind === "VISIT_ANSWER";
        go = () => { markRead(n); if (visit) { tab = "visites"; draw(); } else if (target.startsWith("/")) location.assign(target); else location.hash = target; };
        action = h("button", { type: "button", class: "bx-a is-line", onClick: (e) => { e.stopPropagation(); go(); } }, icon("sparkles"), h("span", null, n.kind === "TEAM_REQUEST" ? "Voir l'équipe" : visit ? "Voir la visite" : n.kind === "SEARCH_MATCH" || n.kind === "SEARCH_DIGEST" || n.kind.startsWith("LISTING") ? "Voir l'annonce" : target.startsWith("/owner") ? "Traiter la demande" : n.kind.startsWith("CAMPAIGN_") ? "Suivre ma campagne" : "Ouvrir"));
      }
      return h("li", null, h("article", { class: `bx-card ${n.read ? "" : "is-new"}${go ? " is-click" : ""}`, onClick: () => { if (go) go(); else markRead(n); } },
        h("div", { class: "bx-bar-l" }),
        h("div", { class: "bx-row" },
          h("div", { class: "bx-main" },
            h("div", { class: "bx-badges" }, h("span", { class: "bx-kind" }, icon(glyph), h("span", null, KIND[n.kind] ?? "Info")),
              n.read ? null : h("span", { class: "bx-new" }, h("i"), "Nouveau"), h("span", { class: "bx-d-s" }, frShort(n.createdAt))),
            h("h3", { class: "bx-ct" }, n.title), n.body ? h("p", { class: "bx-cd" }, n.body) : null),
          h("div", { class: "bx-side" }, h("span", { class: "bx-d-l" }, frShort(n.createdAt)),
            h("div", { class: "bx-acts" }, action, h("button", { type: "button", class: `bx-rd ${n.read ? "" : "is-unread"}`, title: n.read ? "Lue" : "Marquer comme lue", "aria-label": n.read ? "Alerte lue" : "Marquer comme lue", disabled: n.read, onClick: (e) => { e.stopPropagation(); markRead(n); } }, icon(n.read ? "check-circle" : "circle-dot")))))));
    };
    const empty = (title, text) => h("div", { class: "bx-empty" }, h("div", { class: "bx-eic" }, icon("bell-off")), h("h3", null, title), h("p", null, text));
    return [
      h("div", { class: "bx-tools" },
        h("div", { class: "bx-filters", role: "group", "aria-label": "Filtrer les alertes" }, fp("all", "Toutes (", h("span", null, String(notes.length)), ")"), fp("unread", "Non lues (", h("span", null, String(unreadNotes())), ")"), fp("equipe", "Équipe"), fp("annonces", "Annonces & Messages")),
        h("button", { type: "button", class: `bx-btn ${unreadNotes() ? "" : "is-off"}`, onClick: async () => { try { await api("/me/notifications/read", { method: "POST", body: {} }); notes.forEach((n) => { n.read = true; }); bxToast("Toutes les alertes ont été marquées comme lues"); refreshUnread(); draw(); } catch (error) { fail(error); } } }, icon("check-check"), h("span", null, "Tout marquer lu"))),
      rows.length ? h("ul", { class: "bx-list" }, rows.map(card)) : (notes.length ? empty("Aucune alerte trouvée", "Essayez de modifier vos filtres, vos dates ou votre recherche.") : empty("Aucune alerte pour le moment", "Les nouvelles alertes apparaîtront ici.")),
      h("section", { class: "bx-sec" },
        h("h2", { "data-ic": "x" }, "Mes recherches enregistrées"),
        h("p", null, "Depuis l'accueil, utilisez « Enregistrer cette recherche »."),
        h("label", null, "Fréquence des alertes",
          h("select", { onChange: async (e) => { try { await api("/me/alert-prefs", { method: "PUT", body: { mode: e.target.value } }); bxToast(e.target.value === "DAILY" ? "Vous recevrez un résumé par jour." : "Vous serez prévenu dès la publication."); } catch (error) { fail(error); } } },
            h("option", { value: "INSTANT", selected: prefs.mode !== "DAILY" }, "Dès qu'une annonce correspond"),
            h("option", { value: "DAILY", selected: prefs.mode === "DAILY" }, "Un résumé par jour"))),
        searches.length ? h("ul", { class: "bx-list" }, searches.map((s) => h("li", { class: "bx-saved" },
          h("span", null, h("b", null, s.label), h("small", null, Object.entries(s.filters).map(([k, v]) => `${FILTER[k] ?? k} : ${v}`).join(" · "))),
          h("button", { type: "button", class: "bx-a is-no", "aria-label": `Supprimer la recherche ${s.label}`, onClick: async () => { try { await api(`/me/searches/${encodeURIComponent(s.id)}/delete`, { method: "POST", body: {} }); reload(); } catch (error) { fail(error); } } }, "Supprimer"))))
          : h("p", { class: "bx-note", style: "margin-top:.875rem" }, "Aucune recherche enregistrée.")),
    ];
  };

  // ---- Visites : filtres de statut, vues Mosaïque / Liste, report, archivage, agenda (components/visit-planner.js) ----
  const refreshVisits = async () => {
    const fresh = await api("/me/visits");
    visits.splice(0, visits.length, ...fresh);
    await refreshUnread();
    draw();
  };
  const planner = createVisitPlanner({ visits, getQuery: () => query, inRange, toast: bxToast, refresh: refreshVisits, redraw: () => drawPanel() });
  const visitsPanel = () => planner.panel();

  const panels = { alertes: alertsPanel, visites: visitsPanel };
  const drawPanel = () => mount(host, h("div", { class: "bx-panel" }, panels[tab]()));
  const draw = () => { drawHead(); drawPanel(); };
  mount(app, h("div", { class: "bx" },
    h("header", { class: "bx-head" },
      h("div", { class: "bx-top" },
        h("div", { class: "bx-title" }, h("div", { class: "bx-logo" }, icon("inbox", "bx-lg")),
          h("div", null, h("div", { class: "bx-h1row" }, h("h1", { class: "bx-h1" }, "Boîte"), pill),
            h("p", { class: "bx-sub" }, "Gérez vos alertes d'annonces et vos visites immobilières. Vos conversations sont dans « Messages »."))),
        h("div", { class: "bx-date" }, icon("calendar"), h("span", null, `${frDay(new Date().toISOString())} • Bamako`))),
      h("div", { class: "bx-bar" }, tabsNav,
        h("div", { class: "bx-filterbar" }, rangeBar, h("div", { class: "bx-search" }, icon("search"), search)))),
    host));
  draw();
}
