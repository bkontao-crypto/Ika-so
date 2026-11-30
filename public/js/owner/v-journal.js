// Journal financier (Phase 5, lot 2) : consultation en LECTURE SEULE des écritures et des totaux par devise.
// Aucune action d'écriture, de correction, de suppression ni d'export. Le serveur revérifie la permission « economie.revenus » à chaque appel.
// Jamais de total qui mélange deux devises, ni les écritures d'essai avec les autres (le serveur renvoie un groupe par devise et par nature).
import { api, h, panel, empty, pill, nf, errorBox, table, skeletons, fail } from "./ui.js";
import { TYPE_LABEL, ORIGIN_LABEL, money, signed, whenText, providerRefText, filtersToQuery } from "./journal-format.js";

const PAGE = 50;

export function journalView() {
  const view = h("div", { class: "view stack" });
  view.style.setProperty("grid-template-columns", "minmax(0,1fr)"); // colonne bornée : le tableau défile au lieu d'élargir la page
  const filters = {};
  const inputs = [];
  // « grow » (min-width: 0) : dans la grille « .stack », le bloc du tableau ne s'élargit pas à la taille du tableau ; le tableau défile dans son cadre (« .tablewrap »).
  const totalsBox = h("div"); const listBox = h("div", { class: "grow" }); const moreBox = h("div");
  let rows = []; let cursor = null; let ticket = 0;

  const line = (label, value) => h("div", { class: "row" }, h("span", { class: "muted" }, label), h("b", null, value));

  function totalsCards(groups) {
    if (!groups.length) return empty("Aucune écriture ne correspond à ces filtres.", "wallet");
    return h("div", { class: "grid" }, groups.map((g) => h("div", { class: "card panel stack" },
      h("div", { class: "row" }, h("strong", null, g.currency), g.test ? pill("warn", "Essai") : pill("neutral", "Hors essai")),
      h("small", { class: "tiny muted" }, `${nf(g.count)} écriture${g.count > 1 ? "s" : ""}`),
      line("Entrées", signed(g.inflow, g.currency)), line("Sorties", money(g.outflow, g.currency)), line("Net", signed(g.net, g.currency)),
      h("ul", { class: "stack" }, g.byType.map((t) => h("li", { class: "small" }, `${TYPE_LABEL[t.type] ?? t.type} · ${nf(t.count)} · ${signed(t.net, g.currency)}`))),
      // Ventilation du moteur de répartition (origine « SPLIT ») : hors des entrées, sorties et net, pour ne pas compter deux fois un encaissement.
      g.split?.length ? h("div", { class: "stack" }, h("small", { class: "tiny muted" }, "Ventilation (répartition, hors totaux)"),
        h("ul", { class: "stack" }, g.split.map((t) => h("li", { class: "small" }, `${TYPE_LABEL[t.type] ?? t.type} · ${nf(t.count)} · ${signed(t.net, g.currency)}`)))) : null,
      // Commissions d'apporteurs (origine « REFERRAL », TASK-012 étape 2) : sommes dues aux apporteurs, hors des entrées, sorties et net.
      g.referral?.length ? h("div", { class: "stack" }, h("small", { class: "tiny muted" }, "Commissions d'apporteurs (hors totaux)"),
        h("ul", { class: "stack" }, g.referral.map((t) => h("li", { class: "small" }, `${TYPE_LABEL[t.type] ?? t.type} · ${nf(t.count)} · ${signed(t.net, g.currency)}`)))) : null)));
  }

  function entriesTable() {
    return table([
      { label: "Date de l'événement", render: (e) => whenText(e.occurredAt) },
      { label: "Type", render: (e) => h("span", null, TYPE_LABEL[e.type] ?? e.type, e.test ? " " : null, e.test ? pill("warn", "Essai") : null, e.reversesId ? h("small", { class: "muted" }, ` · annule l'écriture n° ${e.reversesId}`) : null) },
      { label: "Montant", num: true, render: (e) => signed(e.amount, e.currency) },
      { label: "Origine", render: (e) => ORIGIN_LABEL[e.origin] ?? e.origin },
      { label: "Paiement", render: (e) => e.paymentId ?? "—" },
      { label: "Commande", render: (e) => e.orderId ?? "—" },
      { label: "Bénéficiaire", render: (e) => e.beneficiary ?? "—" },
      { label: "Fournisseur", render: (e) => e.provider ?? "—" },
      { label: "Réf. fournisseur", render: (e) => providerRefText(e) },
      { label: "Référence", render: (e) => h("span", null, e.reference, e.justification ? h("small", { class: "muted" }, ` · ${e.justification}`) : null) },
    ], rows, { emptyText: "Aucune écriture ne correspond à ces filtres." });
  }

  function paint() {
    listBox.replaceChildren(entriesTable());
    const more = h("button", { class: "btn", type: "button", onClick: () => load(true) }, "Charger la suite");
    moreBox.replaceChildren(cursor ? more : h("small", { class: "muted" }, rows.length ? "Fin du journal pour ces filtres." : ""));
  }

  async function load(append = false) {
    const mine = ++ticket;
    if (!append) { cursor = null; rows = []; totalsBox.replaceChildren(skeletons(1, 120)); listBox.replaceChildren(skeletons(2, 60)); moreBox.replaceChildren(); }
    try {
      const q = filtersToQuery({ ...filters, limit: PAGE, ...(append && cursor ? { cursor } : {}) });
      const [page, totals] = await Promise.all([
        api(`/staff/economy/journal?${q}`),
        append ? null : api(`/staff/economy/journal/totals?${filtersToQuery(filters)}`),
      ]);
      if (mine !== ticket) return; // une recherche plus récente a pris le relais
      rows = rows.concat(page.entries);
      cursor = page.nextCursor;
      if (totals) totalsBox.replaceChildren(totalsCards(totals.totals));
      paint();
    } catch (e) {
      if (e?.stale || mine !== ticket) return;
      if (!append) { totalsBox.replaceChildren(); listBox.replaceChildren(errorBox(e.message || "Chargement impossible.", () => load(false))); moreBox.replaceChildren(); } else fail(e);
    }
  }

  function bar() {
    const field = (name, input, label) => { input.setAttribute("aria-label", label); input.addEventListener("input", () => { filters[name] = input.value; }); inputs.push(input); return input; };
    const select = (name, label, options) => field(name, h("select", { class: "input" }, options.map(([v, t]) => h("option", { value: v }, t))), label);
    const text = (name, label, extra = {}) => field(name, h("input", { class: "input", type: "text", placeholder: label, ...extra }), label);
    const go = h("button", { class: "btn primary", type: "button", onClick: () => load(false) }, "Filtrer");
    const reset = h("button", { class: "btn", type: "button", onClick: () => { for (const i of inputs) i.value = ""; for (const k of Object.keys(filters)) delete filters[k]; load(false); } }, "Réinitialiser");
    return h("div", { class: "row" },
      select("type", "Type d'écriture", [["", "Tous les types"], ...Object.entries(TYPE_LABEL)]),
      text("currency", "Devise (ex. XOF)", { maxlength: 3 }),
      select("origin", "Origine", [["", "Toutes les origines"], ...Object.entries(ORIGIN_LABEL)]),
      field("from", h("input", { class: "input", type: "date" }), "Du (date de l'événement)"),
      field("to", h("input", { class: "input", type: "date" }), "Jusqu'au (date de l'événement)"),
      text("paymentId", "Identifiant du paiement"), text("orderId", "Identifiant de la commande"), go, reset);
  }

  view.append(
    panel("Totaux par devise", "Un groupe par devise et par nature (essai ou hors essai) : aucun total ne mélange deux devises ni un paiement d'essai avec les autres. Les totaux suivent les filtres ci-dessous.", totalsBox),
    panel("Journal financier", "Écritures en ajout seul, de la plus récente à la plus ancienne. Lecture seule : aucune écriture ne peut être modifiée ni supprimée ici. Une ligne « Reprise de l'historique » garde la date réelle de l'événement.",
      h("div", { class: "stack" }, bar(), listBox, moreBox)));
  load(false);
  return view;
}
