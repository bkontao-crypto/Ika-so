// Onglet « Alerte » (#/alertes) : programmer une recherche surveillée sur une période, la suspendre, la prolonger, voir l'historique.
// Habillage « Statistiques & Suivi » (css/alertes.css) : la logique et les appels serveur sont inchangés.
import { CATEGORIES, TRANSACTIONS, ZONES, api, fail, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";
import { icon } from "/js/icons.js";

const STATUS = { ACTIVE: "Active", SCHEDULED: "Programmée", PAUSED: "En pause", SUSPENDED: "Suspendue par l'équipe", EXPIRED: "Expirée" };
const ACTIONS = { CREATED: "Création", UPDATED: "Modification", PAUSED: "Mise en pause", RESUMED: "Reprise", EXTENDED: "Prolongation", SUSPENDED_BY_STAFF: "Suspendue par l'équipe", UNSUSPENDED_BY_STAFF: "Rétablie par l'équipe" };
const FILTERS = { all: "Toutes", active: "Actives", paused: "En pause", expired: "Expirées" };
const fmt = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString("fr-FR") : "—");
const money = (n) => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;
const todayIso = () => new Date().toISOString().slice(0, 10);
const groupOf = (s) => (s === "ACTIVE" || s === "SCHEDULED" ? "active" : s === "EXPIRED" ? "expired" : "paused");

// Icônes absentes de icons.js (même trait que les autres : 24 × 24, currentColor).
const EXTRA = { filter: "M3 5h18l-7 8v6l-4 2v-8z", pause: "M9 5v14M15 5v14", external: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" };
function glyph(name) {
  if (!EXTRA[name]) return icon(name);
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("class", "ic"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
  const path = document.createElementNS(NS, "path"); path.setAttribute("d", EXTRA[name]); svg.append(path);
  return svg;
}
// Illustration de l'état vide (SVG statique, sans donnée).
function radar() {
  const t = document.createElement("template");
  t.innerHTML = '<svg class="al-radar" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><circle cx="44" cy="50" r="38"/><circle cx="44" cy="50" r="26"/><circle cx="44" cy="50" r="14"/><path class="al-sweep" d="M44 50L70 22"/><circle class="al-dot" cx="36" cy="58" r="3"/><path class="al-bell" d="M70 68v-5a7 7 0 0 1 14 0v5l2 2H68zM74 74h6"/></svg>';
  return t.content.firstElementChild;
}
if (!document.querySelector('link[href="/css/alertes.css"]')) {
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/alertes.css"; document.head.append(l);
}

function summary(a) {
  const f = a.filters ?? {};
  const price = f.minPrice || f.maxPrice ? `${f.minPrice ? `de ${money(f.minPrice)} ` : ""}${f.maxPrice ? `jusqu'à ${money(f.maxPrice)}` : ""}`.trim() : "tous les prix";
  return [f.transaction, f.category || "tous les biens", f.zone || "tous les quartiers", price].filter(Boolean).join(" · ");
}

function form(existing, maxDays, onDone) {
  const f = existing?.filters ?? {};
  const field = (label, control) => h("label", { class: "field" }, label, control);
  const sel = (label, name, opts, value) => field(label, h("select", { class: "input", name }, h("option", { value: "" }, "Tous"), opts.map((o) => h("option", { value: o, selected: o === value }, o))));
  const num = (label, name, value, hint) => field(label, h("input", { class: "input", name, type: "number", min: "0", inputmode: "numeric", placeholder: hint, value: value ?? "" }));
  const start = h("input", { class: "input", name: "startsOn", type: "date", required: true, min: existing ? undefined : todayIso(), value: existing?.startsOn ?? todayIso() });
  const end = h("input", { class: "input", name: "endsOn", type: "date", required: true, min: todayIso(), value: existing?.endsOn ?? "" });
  const preview = h("p", { class: "al-preview", "aria-live": "polite" });
  // Durées rapides : bornes incluses, comme le contrôle du serveur.
  const quick = [7, 30, 90].filter((n) => !maxDays || n <= maxDays).map((n) => h("button", { class: "al-filter", type: "button", "data-days": String(n), onClick: () => {
    start.value ||= todayIso();
    const d = new Date(`${start.value}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n - 1);
    end.value = d.toISOString().slice(0, 10); refresh();
  } }, `${n} jours`));
  const read = () => {
    const d = Object.fromEntries(new FormData(el));
    return { label: d.label, startsOn: d.startsOn, endsOn: d.endsOn, filters: { transaction: d.transaction, category: d.category, zone: d.zone, minPrice: d.minPrice, maxPrice: d.maxPrice } };
  };
  const refresh = () => {
    const b = read();
    preview.textContent = `Vous serez prévenu pour : ${summary(b)}${b.startsOn && b.endsOn ? `, du ${fmt(b.startsOn)} au ${fmt(b.endsOn)}` : ""}.`;
    const length = (Date.parse(b.endsOn) - Date.parse(b.startsOn)) / 864e5 + 1;
    for (const q of quick) q.setAttribute("aria-pressed", String(Number(q.dataset.days) === length));
  };
  const section = (title, hint, cols, ...fields) => h("section", { class: "al-sec" },
    h("div", { class: "al-sec-head" }, h("h3", null, title), h("p", null, hint)),
    h("div", { class: `al-grid ${cols}` }, ...fields));
  const el = h("form", { class: "card al-form", novalidate: true, onInput: () => refresh(), onSubmit: async (e) => {
    e.preventDefault();
    const body = read();
    const { minPrice, maxPrice } = body.filters;
    if (!body.startsOn || !body.endsOn) return fail(new Error("Indiquez la date de début et la date de fin."));
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) return fail(new Error("Le prix minimum dépasse le prix maximum."));
    try {
      await api(existing ? `/me/alerts/${encodeURIComponent(existing.id)}` : "/me/alerts", { method: existing ? "PUT" : "POST", body });
      toast(existing ? "Alerte modifiée." : "Alerte programmée."); onDone();
    } catch (error) { fail(error); }
  } },
  h("div", { class: "al-form-head" },
    h("h2", null, existing ? "Modifier l'alerte" : "Programmer une alerte"),
    h("p", null, `Gratuit. Vous êtes prévenu uniquement des annonces publiées pendant la période${maxDays ? ` (${maxDays} jours au maximum)` : ""}. Un champ vide ou sur « Tous » ne limite pas la recherche.`)),
  section("Votre alerte", "Donnez-lui un nom pour la retrouver.", "one",
    field("Nom (facultatif)", h("input", { class: "input", name: "label", maxlength: "80", placeholder: "Ex. : villa à louer", value: existing?.label ?? "" }))),
  section("Période", "Quand surveiller les nouvelles annonces.", "two",
    field("Date de début", start), field("Date de fin", end), h("div", { class: "al-quick" }, h("span", null, "Durée rapide"), ...quick)),
  section("Bien recherché", "Affinez selon vos besoins.", "three",
    sel("Transaction", "transaction", TRANSACTIONS, f.transaction), sel("Type de bien", "category", CATEGORIES, f.category), sel("Quartier", "zone", ZONES.map((z) => z.name), f.zone)),
  section("Budget", "Montants en FCFA.", "two",
    num("Prix minimum (FCFA)", "minPrice", f.minPrice, "Sans minimum"), num("Prix maximum (FCFA)", "maxPrice", f.maxPrice, "Sans maximum")),
  h("div", { class: "al-foot" }, preview, h("div", { class: "al-actions" },
    h("button", { class: "btn", type: "button", onClick: onDone }, "Annuler"),
    h("button", { class: "btn btn-primary", type: "submit" }, existing ? "Enregistrer" : "Programmer"))));
  refresh();
  return el;
}

async function historyDialog(a) {
  let rows = [];
  try { rows = await api(`/me/alerts/${encodeURIComponent(a.id)}/history`); } catch (error) { return fail(error); }
  const d = h("dialog", { "aria-label": "Historique de l'alerte" }, h("div", { class: "pad stack" }, h("h2", null, "Historique"),
    rows.length ? h("ul", { class: "stack" }, rows.map((r) => h("li", null, h("strong", null, ACTIONS[r.action] ?? r.action), " — ", new Date(r.at).toLocaleString("fr-FR")))) : h("p", { class: "muted" }, "Rien pour le moment."),
    h("button", { class: "btn", type: "button", onClick: () => d.close() }, "Fermer")));
  d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal();
}

export async function alertesPage() {
  if (needLogin()) return;
  let editing; // undefined = liste, null = création, objet = modification
  let last = null; // dernières données reçues : filtrer ou trier ne rappelle pas le serveur
  let statusFilter = "all", sortBy = "recent", showFilters = false;
  const root = h("div", { class: "stack al-root" });
  mount(app, h("div", { class: "al-head" }, h("span", { class: "al-badge" }, icon("bell")),
    h("div", { class: "al-head-text" }, h("p", { class: "rx-kicker" }, "Surveillance"), h("h1", { class: "title", "data-ic": "1" }, "Alerte")),
    h("span", { class: "al-chip" }, "Statistiques & Suivi")), root);

  async function draw() {
    let data;
    try { data = await api("/me/alerts"); } catch (error) { return fail(error); }
    last = data;
    render();
  }

  function render() {
    const data = last;
    if (editing !== undefined) { root.replaceChildren(form(editing, data.maxDays, () => { editing = undefined; draw(); })); return; }
    const act = (path, body, msg) => async () => { try { await api(path, { method: "POST", body: body ?? {} }); if (msg) toast(msg); draw(); } catch (error) { fail(error); } };
    const stat = (n, label, ico) => h("div", { class: "al-stat" }, h("div", { class: "al-stat-top" }, h("strong", null, String(n)), h("span", { class: "al-stat-ico" }, glyph(ico))), h("div", { class: "al-stat-label" }, label));
    let shown = data.alerts.filter((a) => statusFilter === "all" || groupOf(a.status) === statusFilter);
    if (sortBy === "end") shown = [...shown].sort((a, b) => String(a.endsOn ?? "9999").localeCompare(String(b.endsOn ?? "9999")));
    const card = (a) => h("article", { class: "card pad stack" },
      h("div", { class: "row" }, h("strong", null, a.label), h("span", { class: `pa-badge${a.status === "ACTIVE" ? "" : " off"}` }, STATUS[a.status] ?? a.status)),
      h("p", { class: "small" }, summary(a)),
      h("p", { class: "small muted" }, `Du ${fmt(a.startsOn)} au ${fmt(a.endsOn)} · ${a.notified} notification${a.notified > 1 ? "s" : ""}`),
      a.reason ? h("p", { class: "small" }, `Motif : ${a.reason}`) : null,
      h("div", { class: "row" },
        a.status !== "SUSPENDED" ? h("button", { class: "btn btn-quiet", type: "button", onClick: () => { editing = a; draw(); } }, "Modifier") : null,
        a.status === "ACTIVE" || a.status === "SCHEDULED" ? h("button", { class: "btn btn-quiet", type: "button", onClick: act(`/me/alerts/${encodeURIComponent(a.id)}/pause`, { paused: true }, "Alerte mise en pause.") }, "Suspendre") : null,
        a.status === "PAUSED" ? h("button", { class: "btn btn-quiet", type: "button", onClick: act(`/me/alerts/${encodeURIComponent(a.id)}/pause`, { paused: false }, "Alerte réactivée.") }, "Réactiver") : null,
        a.status !== "SUSPENDED" ? h("button", { class: "btn btn-quiet", type: "button", onClick: () => {
          const v = prompt("Nouvelle date de fin (AAAA-MM-JJ) :", a.endsOn ?? ""); if (v) act(`/me/alerts/${encodeURIComponent(a.id)}/extend`, { endsOn: v.trim() }, "Alerte prolongée.")();
        } }, "Prolonger") : null,
        h("button", { class: "btn btn-quiet", type: "button", onClick: () => historyDialog(a) }, "Historique"),
        h("button", { class: "btn btn-quiet", type: "button", onClick: () => { if (confirm("Supprimer cette alerte ? L'historique est conservé.")) act(`/me/alerts/${encodeURIComponent(a.id)}/delete`, {}, "Alerte supprimée.")(); } }, "Supprimer")));
    const empty = h("div", { class: "al-empty" }, radar(), h("div", null, h("h2", null, "Aucune alerte active."), h("p", null, "Programmez une alerte pour être prévenu dès qu'une annonce correspond à vos critères.")));
    root.replaceChildren(...[
      !data.enabled ? h("p", { class: "card pad" }, "Les alertes sont temporairement indisponibles.") : null,
      h("div", { class: "al-stats" }, stat(data.stats.total, "Alertes créées", "circle-dot"), stat(data.stats.active, "Actives", "bell"), stat(data.stats.paused, "En pause", "pause"), stat(data.stats.expired, "Expirées", "clock"), stat(data.stats.notified, "Notifications reçues", "bell-ring")),
      h("div", { class: "al-toolbar" },
        h("button", { class: "al-create", type: "button", disabled: !data.enabled || data.stats.total >= data.maxAlerts, onClick: () => { editing = null; draw(); } }, icon("plus"), "Programmer une nouvelle alerte"),
        h("div", { class: "al-tools" },
          h("button", { class: "al-tool", type: "button", title: "Filtrer par statut", "aria-label": "Filtrer par statut", "aria-pressed": String(showFilters), onClick: () => { showFilters = !showFilters; render(); } }, glyph("filter")),
          h("button", { class: "al-tool", type: "button", title: sortBy === "end" ? "Tri : date de fin (cliquer pour les plus récentes)" : "Trier par date de fin", "aria-label": "Trier par date de fin", "aria-pressed": String(sortBy === "end"), onClick: () => { sortBy = sortBy === "end" ? "recent" : "end"; render(); } }, icon("sliders")))),
      showFilters ? h("div", { class: "al-filters", role: "group", "aria-label": "Filtrer par statut" }, Object.entries(FILTERS).map(([k, label]) => h("button", { class: "al-filter", type: "button", "aria-pressed": String(statusFilter === k), onClick: () => { statusFilter = k; render(); } }, label))) : null,
      !data.alerts.length ? empty : shown.length ? shown.map(card) : h("p", { class: "muted" }, "Aucune alerte ne correspond à ce filtre."),
      h("section", { class: "al-boost" },
        h("div", null, h("h2", null, "Booster ma demande", h("span", { class: "al-pro" }, "PRO")),
          h("p", null, "Bientôt disponible : une priorité de notification supérieure, en option payante. Vos alertes gratuites continueront de fonctionner normalement."),
          data.boost.plans.length ? h("ul", null, data.boost.plans.map((p) => h("li", null, `${p.label} — ${money(p.priceXof)} · ${p.days} jours`))) : null),
        h("a", { class: "al-more", href: "#/premium" }, glyph("external"), "En savoir plus")),
      h("p", { class: "small muted" }, "Vos notifications arrivent dans la boîte Alertes (#/boite).")].flat().filter(Boolean));
  }
  draw();
}
