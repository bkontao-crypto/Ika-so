// Portefeuilles de suivi (Phase 5, lot 4, TASK-012 étape 3, cahier d'ordonnance §20) : liste des portefeuilles, détail avec historique,
// et interrupteur « referral_journal » (écriture des commissions d'apporteurs au journal, coupée par défaut).
// Les soldes sont en LECTURE SEULE : aucune route ni aucun bouton ne modifie un solde. Seul l'interrupteur écrit, avec confirmation.
// Le serveur revérifie la permission « economie.commissions » à chaque appel. Jamais de somme entre deux devises ni entre essai et réel.
import { api, h, panel, empty, pill, errorBox, table, skeletons, toast, fail, confirmDialog, openDrawer } from "./ui.js";
import { ORIGIN_LABEL, signed, whenText } from "./journal-format.js";
import { WALLET_LABEL, WALLET_NOTE_STAFF, PARTNER_STATUS_LABEL, amountLines, historyLabel } from "./wallet-format.js";

const WALLETS = "/staff/economy/wallets";
const SWITCH = "/staff/economy/referral/journal";

/** Un montant par devise (et par nature) ; « — » s'il n'y a aucune ligne. */
function lines(rows, field) {
  const list = amountLines(rows, field);
  return list.length ? h("div", { class: "stack" }, list.map((l) => h("span", null, l.text, l.test ? " " : null, l.test ? pill("warn", "Essai") : null))) : "—";
}

function detailBody(w) {
  const row = (label, node) => h("div", { class: "row" }, h("span", { class: "muted" }, label), node);
  return h("div", { class: "stack" },
    h("p", { class: "tiny muted" }, `Identifiant du partenaire : ${w.partner.id} · ${PARTNER_STATUS_LABEL[w.partner.status] ?? w.partner.status}`),
    row(WALLET_LABEL, lines(w.journal, "available")),
    row("Déjà payé", lines(w.journal, "paid")),
    row("Commissions en attente", lines(w.referral, "pending")),
    row("Commissions validées", lines(w.referral, "validated")),
    row("Commissions bloquées", lines(w.referral, "blocked")),
    row("Commissions annulées", lines(w.referral, "cancelled")),
    h("p", { class: "tiny muted" }, WALLET_NOTE_STAFF),
    h("h3", null, "Historique du solde"),
    table([
      { label: "Date de l'événement", render: (e) => whenText(e.occurredAt) },
      { label: "Nature", render: (e) => h("span", null, historyLabel(e), e.test ? " " : null, e.test ? pill("warn", "Essai") : null, e.reversesId ? h("small", { class: "muted" }, ` · reprend l'écriture n° ${e.reversesId}`) : null) },
      { label: "Montant", num: true, render: (e) => signed(e.amount, e.currency) },
      { label: "Origine", render: (e) => ORIGIN_LABEL[e.origin] ?? e.origin },
      { label: "Référence", render: (e) => e.reference },
    ], w.history, { emptyText: "Aucune écriture au journal pour ce portefeuille." }),
    w.historyTruncated ? h("p", { class: "tiny muted" }, "Seules les 50 écritures les plus récentes sont affichées.") : null);
}

export function walletsView() {
  const view = h("div", { class: "view stack" });
  view.style.setProperty("grid-template-columns", "minmax(0,1fr)"); // colonne bornée : le tableau défile au lieu d'élargir la page
  const switchBox = h("div");
  const listBox = h("div", { class: "grow" }); // « grow » (min-width: 0) : le tableau défile dans son cadre

  async function openDetail(id) {
    try {
      const w = await api(`${WALLETS}/${encodeURIComponent(id)}`);
      openDrawer(`Portefeuille de ${w.partner.name}`, detailBody(w));
    } catch (e) { fail(e); }
  }

  function paintSwitch(enabled) {
    const toggle = h("button", { class: enabled ? "btn" : "btn primary", type: "button", onClick: async () => {
      const ok = await confirmDialog(enabled ? "Couper l'écriture au journal" : "Ouvrir l'écriture au journal",
        enabled ? "Plus aucune nouvelle commission validée ne sera inscrite au solde. Les écritures déjà faites restent, et une commission bloquée ou annulée qui a déjà un solde est toujours reprise par une écriture négative."
          : "Chaque commission d'apporteur validée par l'équipe sera inscrite au journal financier et comptée dans le solde disponible à réclamer. Les commissions déjà validées ne sont pas reprises (étape distincte). Une écriture du journal ne se modifie jamais : seule une écriture négative liée peut la reprendre.",
        enabled ? "Couper" : "Ouvrir");
      if (!ok) return;
      try { await api(SWITCH, { method: "PUT", body: { enabled: !enabled, confirm: true } }); toast(enabled ? "Écriture au journal coupée." : "Écriture au journal ouverte."); loadSwitch(); loadList(); } catch (e) { fail(e); }
    } }, enabled ? "Couper l'écriture au journal" : "Ouvrir l'écriture au journal");
    switchBox.replaceChildren(h("div", { class: "row" }, enabled ? pill("ok", "Écriture au journal ouverte") : pill("neutral", "Écriture au journal coupée (par défaut)"), toggle));
  }

  async function loadSwitch() {
    try { paintSwitch((await api(SWITCH)).enabled === true); }
    catch (e) { switchBox.replaceChildren(errorBox(e.message || "Chargement impossible.", loadSwitch)); }
  }

  async function loadList() {
    listBox.replaceChildren(skeletons(2, 60));
    try {
      const data = await api(WALLETS);
      if (!data.wallets.length) { listBox.replaceChildren(empty("Aucun portefeuille : il n'y a pas encore d'apporteur inscrit.", "wallet")); return; }
      listBox.replaceChildren(h("div", { class: "stack" },
        table([
          { label: "Apporteur", render: (w) => h("span", null, h("b", null, w.partner.name), h("small", { class: "muted" }, ` · ${w.partner.id}`)) },
          { label: "Statut", render: (w) => PARTNER_STATUS_LABEL[w.partner.status] ?? w.partner.status },
          { label: WALLET_LABEL, render: (w) => lines(w.journal, "available") },
          { label: "Déjà payé", render: (w) => lines(w.journal, "paid") },
          { label: "En attente", render: (w) => lines(w.referral, "pending") },
          { label: "Validées", render: (w) => lines(w.referral, "validated") },
          { label: "Bloquées", render: (w) => lines(w.referral, "blocked") },
          { label: "Détail", render: (w) => h("button", { class: "btn", type: "button", onClick: () => openDetail(w.partner.id) }, "Voir le détail") },
        ], data.wallets, { emptyText: "Aucun portefeuille." }),
        data.wallets.length >= data.limit ? h("p", { class: "tiny muted" }, `Les ${data.limit} portefeuilles les plus récents sont affichés.`) : null));
    } catch (e) { listBox.replaceChildren(errorBox(e.message || "Chargement impossible.", loadList)); }
  }

  view.append(
    panel("Écriture des commissions au journal", "Coupée par défaut. Ouverte, chaque commission d'apporteur validée par l'équipe est inscrite au journal financier (origine « Commission d'apporteur ») et entre dans le solde disponible. Les commissions validées avant l'ouverture n'y entrent pas tant que la reprise de l'historique n'est pas faite.", switchBox),
    panel("Portefeuilles", `Suivi des commissions par apporteur. ${WALLET_LABEL} = écritures du journal ; en attente, validées et bloquées = commissions d'apporteurs. Lecture seule : aucun solde ne se modifie ici, et un solde n'est ni un compte bancaire ni de la monnaie électronique. Aucun total ne mélange deux devises ni un paiement d'essai avec les autres.`,
      listBox, h("button", { class: "btn", type: "button", onClick: loadList }, "Actualiser")));
  loadSwitch();
  loadList();
  return view;
}
