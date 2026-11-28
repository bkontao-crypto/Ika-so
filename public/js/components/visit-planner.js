// Onglet « Visites » de la Boîte : filtres de statut (confirmé / reporter / archivé), vues Mosaïque et Liste, report d'un créneau,
// archivage et export vers l'agenda. Chargé par pages/inbox.js ; styles dans /css/boite-visites.css.
import { api, fail, h } from "/js/dom.js";
import { icon } from "/js/icons.js";

const DAY = 24 * 3600 * 1000;
const VIEW_KEY = "ika.boite.visites.vue";
const NS = "http://www.w3.org/2000/svg";
const GRID = "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z";
const ARCHIVE = "M3 4h18v4H3zM5 8v12h14V8M10 12h4";
const UNDO = "M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3";

const LABEL = { actives: "Actives", confirme: "Confirmé", reporter: "Reporter", archive: "Archivé" };
const TIPS = { actives: "Visites confirmées et à traiter", confirme: "Visites confirmées", reporter: "En attente de réponse ou créneau reporté", archive: "Refusées, annulées ou archivées" };
const GLYPH = { confirme: "check-circle", reporter: "clock", archive: "x" };

/** Feuille de style de la Boîte (en-tête commun aux trois onglets + Visites), chargée une seule fois après boite.css. */
export function loadBoiteCss() {
  if (document.querySelector("link[data-boite-visites]")) return;
  document.head.append(h("link", { rel: "stylesheet", href: "/css/boite-visites.css", "data-boite-visites": "" }));
}

/** Statut affiché : confirmé (vert), reporter (jaune : en attente ou créneau reporté), archivé (rouge : refusée, annulée ou archivée par la personne). */
export const stateOf = (v) => (v.archived || v.status === "DECLINED" || v.status === "CANCELLED" ? "archive" : v.status === "ACCEPTED" ? "confirme" : "reporter");
export const isActiveVisit = (v) => stateOf(v) !== "archive";

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const frDay = (iso) => cap(new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", year: "numeric" }));
const frTime = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const refOf = (v) => `#VIS-${String(v.id).replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase()}`;
const pad = (n) => String(n).padStart(2, "0");
const localInput = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const enc = encodeURIComponent;
const needsMe = (v) => !v.archived && ((v.status === "PENDING" && v.asOwner) || (v.status === "RESCHEDULED" && !v.asOwner));
const isFuture = (v) => new Date(v.proposedAt).getTime() > Date.now();

function glyph(d) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "ic"); svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); svg.append(p);
  return svg;
}

function relative(iso) {
  const d = new Date(iso); const t = new Date();
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / DAY);
  if (days < 0) return { text: "Passée", soon: false };
  if (days === 0) return { text: "Aujourd'hui", soon: true };
  if (days === 1) return { text: "Demain", soon: true };
  return { text: `Dans ${days} jours`, soon: false };
}

function statusLabel(v) {
  if (v.archived) return "Archivée";
  switch (v.status) {
    case "PENDING": return v.asOwner ? "À confirmer" : "En attente de confirmation";
    case "RESCHEDULED": return v.asOwner ? "Nouveau créneau proposé" : "Nouveau créneau à confirmer";
    case "ACCEPTED": return "Visite confirmée";
    case "DECLINED": return "Visite refusée";
    default: return "Visite annulée";
  }
}

/** Fichier .ics d'une visite confirmée : s'ouvre dans l'agenda du téléphone ou de l'ordinateur (une heure de durée). */
function downloadIcs(v) {
  const stamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  const start = new Date(v.proposedAt);
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ika So//Visites//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${v.id}@ika-so`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + 3600 * 1000))}`,
    `SUMMARY:${esc(`Visite : ${v.title}`)}`, `DESCRIPTION:${esc(`${v.asOwner ? "Visiteur" : "Annonceur"} : ${v.otherName || "Utilisateur"} — réf. ${refOf(v)}`)}`, "END:VEVENT", "END:VCALENDAR"];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
  const a = h("a", { href: url, download: `visite-${refOf(v).slice(1).toLowerCase()}.ics` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Petite boîte de dialogue (remplace window.prompt) : message facultatif ou obligatoire, nouveau créneau. Résout `{ note, date }` ou `null`. */
function ask({ title, text = "", noteLabel = "", noteRequired = false, dateFrom = null, confirm }) {
  return new Promise((resolve) => {
    const note = noteLabel ? h("textarea", { class: "input", id: "bx-dlg-note", rows: "3", maxlength: "300" }) : null;
    const date = dateFrom == null ? null : h("input", { class: "input", id: "bx-dlg-date", type: "datetime-local", min: localInput(Date.now() + 3600 * 1000), max: localInput(Date.now() + 60 * DAY), value: localInput(Math.max(dateFrom, Date.now() + 3600 * 1000) + DAY) });
    const error = h("p", { class: "bx-dlg-err", role: "alert" });
    let result = null;
    const dialog = h("dialog", { class: "bx-dlg", "aria-labelledby": "bx-dlg-title" });
    const cancel = h("button", { type: "button", class: "bx-a is-no", onClick: () => dialog.close() }, "Annuler");
    const form = h("form", { class: "bx-dlg-form", method: "dialog" },
      h("h2", { id: "bx-dlg-title", "data-ic": "x" }, title), text ? h("p", { class: "bx-dlg-text" }, text) : null,
      date ? h("label", { for: "bx-dlg-date" }, "Nouveau créneau", date) : null,
      note ? h("label", { for: "bx-dlg-note" }, noteLabel, note) : null,
      error, h("div", { class: "bx-dlg-btns" }, cancel, h("button", { type: "submit", class: "bx-a is-go" }, confirm)));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text2 = note ? note.value.trim() : "";
      if (noteRequired && text2.length < 3) { error.textContent = "Indiquez un motif (3 caractères au moins)."; return; }
      let iso = "";
      if (date) {
        const when = new Date(date.value);
        if (!date.value || Number.isNaN(when.getTime())) { error.textContent = "Choisissez une date et une heure."; return; }
        if (when.getTime() < Date.now() + 3600 * 1000) { error.textContent = "Choisissez un créneau dans le futur (au moins une heure)."; return; }
        if (when.getTime() > Date.now() + 60 * DAY) { error.textContent = "Choisissez une date dans les 60 prochains jours."; return; }
        iso = when.toISOString();
      }
      result = { note: text2, date: iso };
      dialog.close();
    });
    dialog.append(form);
    dialog.addEventListener("close", () => { dialog.remove(); resolve(result); });
    (document.querySelector(".bx") ?? document.body).append(dialog);
    dialog.showModal();
  });
}

/**
 * `visits` : tableau de la page (modifié sur place) ; `getQuery()` : recherche du haut ; `inRange(iso)` : filtre de dates du haut ;
 * `toast(message)` ; `refresh()` : recharge les visites et redessine ; `redraw()` : redessine l'onglet.
 */
export function createVisitPlanner({ visits, getQuery, inRange, toast, refresh, redraw }) {
  let status = "actives";
  let view = (() => { try { return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "mosaic"; } catch { return "mosaic"; } })();
  const setView = (v) => { view = v; try { localStorage.setItem(VIEW_KEY, v); } catch { /* stockage indisponible : la vue vaut pour cette page seulement */ } redraw(); };

  async function call(path, body, okMessage) {
    try { await api(path, { method: "POST", body }); toast(okMessage); await refresh(); } catch (error) { fail(error); }
  }
  const slot = (v) => `${v.title} — ${frDay(v.proposedAt)} à ${frTime(v.proposedAt)}`;
  async function confirmVisit(v) {
    const r = await ask({ title: "Confirmer ce créneau", text: slot(v), noteLabel: "Message pour le visiteur (facultatif)", confirm: "Confirmer le créneau" });
    if (r) await call(`/me/visits/${enc(v.id)}/answer`, { accept: true, note: r.note }, "Créneau de visite confirmé avec succès !");
  }
  async function declineVisit(v) {
    const r = await ask({ title: "Refuser la demande", text: slot(v), noteLabel: "Motif du refus (obligatoire)", noteRequired: true, confirm: "Refuser la demande" });
    if (r) await call(`/me/visits/${enc(v.id)}/answer`, { accept: false, note: r.note }, "Réponse envoyée au visiteur.");
  }
  async function rescheduleVisit(v) {
    const r = await ask({ title: "Reporter la visite", text: `Créneau actuel : ${slot(v)}`, dateFrom: new Date(v.proposedAt).getTime(), noteLabel: "Message pour le visiteur (facultatif)", confirm: "Proposer ce créneau" });
    if (r) await call(`/me/visits/${enc(v.id)}/reschedule`, { proposedAt: r.date, note: r.note }, "Nouveau créneau proposé au visiteur.");
  }
  async function respond(v, accept) {
    if (!accept && !(await ask({ title: "Refuser le nouveau créneau", text: "La demande de visite sera annulée.", confirm: "Refuser" }))) return;
    await call(`/me/visits/${enc(v.id)}/respond`, { accept }, accept ? "Visite confirmée sur le nouveau créneau." : "Demande de visite annulée.");
  }
  async function cancelVisit(v) {
    if (!(await ask({ title: "Annuler la demande", text: slot(v), confirm: "Annuler la demande" }))) return;
    await call(`/me/visits/${enc(v.id)}/cancel`, {}, "Demande de visite annulée.");
  }
  const archive = (v, on) => call(`/me/visits/${enc(v.id)}/archive`, { on }, on ? "Visite archivée." : "Visite restaurée.");

  const btn = (cls, ico, text, onClick) => h("button", { type: "button", class: `bx-a ${cls}`, onClick }, ico, h("span", null, text));
  function actionsFor(v) {
    if (v.archived) return [btn("is-no", glyph(UNDO), "Restaurer", () => archive(v, true === false))];
    const out = [];
    if (v.status === "PENDING") {
      if (v.asOwner) out.push(btn("is-go", icon("check"), "Confirmer", () => confirmVisit(v)), btn("is-no", icon("calendar-clock"), "Reporter", () => rescheduleVisit(v)), btn("is-no", icon("x"), "Refuser", () => declineVisit(v)));
      else out.push(btn("is-no", icon("x"), "Annuler la demande", () => cancelVisit(v)));
    } else if (v.status === "RESCHEDULED") {
      if (v.asOwner) out.push(btn("is-no", icon("calendar-clock"), "Modifier le créneau", () => rescheduleVisit(v)));
      else out.push(btn("is-go", icon("check"), "Accepter le créneau", () => respond(v, true)), btn("is-no", icon("x"), "Refuser", () => respond(v, false)));
    } else if (v.status === "ACCEPTED") {
      if (isFuture(v)) out.push(btn("is-mint", icon("calendar-plus"), "Agenda", () => downloadIcs(v)));
      if (v.asOwner && isFuture(v)) out.push(btn("is-no", icon("calendar-clock"), "Reporter", () => rescheduleVisit(v)));
      out.push(btn("is-no", glyph(ARCHIVE), "Archiver", () => archive(v, true)));
    }
    return out;
  }

  const matches = (v, q) => !q || `${v.title} ${v.otherName ?? ""} ${v.note ?? ""} ${v.answerNote ?? ""} ${refOf(v)} ${statusLabel(v)}`.toLowerCase().includes(q);
  const rank = (v) => (needsMe(v) ? 0 : stateOf(v) === "archive" ? 4 : isFuture(v) ? 1 : 3);
  const order = (a, b) => rank(a) - rank(b) || (rank(a) >= 3 ? new Date(b.proposedAt) - new Date(a.proposedAt) : new Date(a.proposedAt) - new Date(b.proposedAt));

  const statusChip = (v) => {
    const s = stateOf(v);
    return h("span", { class: "bx-vs" }, icon(v.status === "RESCHEDULED" && !v.archived ? "calendar-clock" : GLYPH[s]), h("span", null, statusLabel(v)));
  };
  const relChip = (v) => {
    if (stateOf(v) === "archive") return null;
    const r = relative(v.proposedAt);
    return h("span", { class: `bx-rel${r.soon ? " is-soon" : ""}` }, r.text);
  };
  const oldSlot = (v) => (v.status === "RESCHEDULED" && v.previousProposedAt ? h("p", { class: "bx-vold" }, "Ancien créneau : ", h("s", null, `${frDay(v.previousProposedAt)} à ${frTime(v.previousProposedAt)}`)) : null);

  const mosaicCard = (v) => {
    const acts = actionsFor(v);
    return h("li", { class: `bx-v is-s-${stateOf(v)}${needsMe(v) ? " is-attn" : ""}` }, h("i"),
      h("div", null,
        h("div", { class: "bx-vt" }, statusChip(v), h("span", { class: "bx-ref" }, `Réf. ${refOf(v)}`)),
        h("h3", null, v.title),
        h("div", { class: "bx-vbox" },
          h("div", null, h("span", { class: "bx-vl" }, "Date & Heure"), h("span", { class: "bx-vv" }, frDay(v.proposedAt)), h("span", { class: "bx-vh2" }, frTime(v.proposedAt), " ", relChip(v))),
          h("div", null, h("span", { class: "bx-vl" }, v.asOwner ? "Visiteur" : "Annonceur"), h("span", { class: "bx-vv" }, v.otherName || "Utilisateur"))),
        oldSlot(v),
        v.note ? h("p", { class: "bx-vnote" }, `« ${v.note} »`) : null,
        v.answerNote ? h("p", { class: "bx-vnote" }, `Réponse : ${v.answerNote}`) : null),
      acts.length ? h("div", { class: "bx-vf" }, acts) : (v.status === "ACCEPTED" ? h("div", { class: "bx-vf" }, h("span", { class: "is-ok" }, icon("check-check"), "Visite confirmée")) : null));
  };

  const listRow = (v) => h("li", { class: `bx-vrow is-s-${stateOf(v)}${needsMe(v) ? " is-attn" : ""}` }, h("i"),
    h("div", { class: "bx-vr-main" }, h("div", { class: "bx-vt" }, statusChip(v), h("span", { class: "bx-ref" }, refOf(v))), h("h3", null, v.title), oldSlot(v)),
    h("div", { class: "bx-vr-when" }, h("span", { class: "bx-vv" }, frDay(v.proposedAt)), h("span", { class: "bx-vh2" }, frTime(v.proposedAt), " ", relChip(v))),
    h("div", { class: "bx-vr-who" }, h("span", { class: "bx-vl" }, v.asOwner ? "Visiteur" : "Annonceur"), h("span", { class: "bx-vv" }, v.otherName || "Utilisateur")),
    h("div", { class: "bx-vr-acts" }, actionsFor(v)));

  const empty = (title, text) => h("div", { class: "bx-empty" }, h("div", { class: "bx-eic" }, icon("calendar-check")), h("h3", null, title), h("p", null, text));

  function panel() {
    loadBoiteCss();
    const q = getQuery();
    const base = visits.filter((v) => inRange(v.proposedAt) && matches(v, q)); // mêmes filtres du haut que pour les alertes et les messages
    const counts = { actives: 0, confirme: 0, reporter: 0, archive: 0 };
    for (const v of base) { const s = stateOf(v); counts[s] += 1; if (s !== "archive") counts.actives += 1; }
    const shown = base.filter((v) => (status === "actives" ? stateOf(v) !== "archive" : stateOf(v) === status)).sort(order);
    const waiting = base.filter(needsMe).length;

    const chip = (key) => h("button", { type: "button", class: `bx-vc is-${key}`, "aria-pressed": String(status === key), title: TIPS[key], onClick: () => { status = key; redraw(); } }, h("i"), h("span", null, LABEL[key]), h("b", null, String(counts[key])));
    const toggle = (key, ico, text) => h("button", { type: "button", class: "bx-vvb", "aria-pressed": String(view === key), onClick: () => { if (view !== key) setView(key); } }, ico, h("span", null, text));

    let body;
    if (!visits.length) body = empty("Aucune visite", "Demandez-en une depuis une fiche d'annonce.");
    else if (!shown.length) body = empty(status === "archive" ? "Aucune visite archivée" : "Aucune visite trouvée", "Changez de statut, modifiez les dates ou la recherche.");
    else body = view === "list" ? h("ul", { class: "bx-vlist" }, shown.map(listRow)) : h("ul", { class: "bx-grid" }, shown.map(mosaicCard));

    return [
      h("div", { class: "bx-vh" },
        h("div", { class: "bx-vh-t" }, h("h2", { "data-ic": "x" }, "Demandes et planning de visites"), h("p", null, "Confirmez ou reprogrammez les créneaux demandés par vos prospects."),
          waiting ? h("p", { class: "bx-vattn" }, h("i"), waiting === 1 ? "1 visite attend votre réponse" : `${waiting} visites attendent votre réponse`) : null),
        h("div", { class: "bx-vfilters", role: "group", "aria-label": "Filtrer les visites par statut" }, ["actives", "confirme", "reporter", "archive"].map(chip)),
        h("div", { class: "bx-vview", role: "group", "aria-label": "Affichage des visites" }, toggle("mosaic", glyph(GRID), "Mosaïque"), toggle("list", icon("list"), "Liste"))),
      body,
    ];
  }

  return { panel };
}
