// TASK-015 — traitement administratif des dossiers. Le serveur vérifie trust.proof_review à chaque appel.
import { api, h, panel, empty, pill, statusPill, nf, dateTime, formDialog, act } from "./ui.js";
import { page } from "./v-modules.js";

const LABEL = {
  DECLARED: "Déclarée", UNDER_REVIEW: "En vérification", AWAITING_DOCUMENT: "Justificatif attendu",
  VALIDATED: "Validée", DISPUTED: "Contestée", CANCELLED: "Annulée",
};
const NEXT = {
  DECLARED: ["UNDER_REVIEW", "AWAITING_DOCUMENT", "CANCELLED"],
  UNDER_REVIEW: ["AWAITING_DOCUMENT", "VALIDATED", "DISPUTED", "CANCELLED"],
  AWAITING_DOCUMENT: ["UNDER_REVIEW", "DISPUTED", "CANCELLED"],
  VALIDATED: ["DISPUTED", "CANCELLED"],
  DISPUTED: ["UNDER_REVIEW", "CANCELLED"],
  CANCELLED: [],
};
const money = (n, currency) => `${nf(n)} ${currency || "XOF"}`;

async function decide(item, reload) {
  const options = (NEXT[item.status] ?? []).filter((status) =>
    status !== "VALIDATED" || (item.ownerConfirmed && item.counterpartyConfirmed && item.proofs?.length));
  if (!options.length) return;
  const selected = await formDialog("Traiter le dossier", [
    { name: "status", label: "Nouvel état", type: "select", required: true,
      options: options.map((value) => ({ value, label: LABEL[value] ?? value })), value: options[0] },
    { name: "contractReference", label: "Référence contractuelle (obligatoire pour valider)", max: 120,
      hint: "La référence est enregistrée uniquement si le statut choisi est « Validée »." },
    { name: "note", label: "Motif / note d'historique", type: "textarea", max: 500 },
  ], { submit: "Enregistrer la décision", intro: `Dossier ${item.id} · ${LABEL[item.status] ?? item.status}. Le serveur contrôle les transitions et les justificatifs.` });
  if (!selected) return;
  if (selected.status === "VALIDATED" && String(selected.contractReference ?? "").trim().length < 3) {
    const reference = await formDialog("Référence contractuelle obligatoire", [
      { name: "contractReference", label: "Référence contractuelle", required: true, min: 3, max: 120 },
    ], { submit: "Confirmer la référence", intro: "La validation exige une référence contractuelle de 3 à 120 caractères." });
    if (!reference) return;
    selected.contractReference = reference.contractReference;
  }
  act(() => api(`/staff/transactions/${encodeURIComponent(item.id)}/status`, { method: "POST", body: selected }),
    `Dossier mis à jour : ${LABEL[selected.status] ?? selected.status}.`, reload);
}

export const transactionsView = (ctx) => {
  let filter = "";
  return page(ctx, {
    eyebrow: "CONFIANCE & DOSSIERS", title: "Dossiers de transactions immobilières",
    desc: "Examinez les déclarations de vente et de location, les confirmations et les justificatifs. Les décisions sont historisées. Aucun calcul ni paiement de commission n'est disponible.",
    load: () => api("/staff/transactions"),
    build(rows, reload) {
      const filtered = rows.filter((r) => !filter || r.status === filter);
      const filters = h("select", { class: "input", "aria-label": "Filtrer par statut", value: filter,
        onChange: (event) => { filter = event.target.value; reload(); } },
        h("option", { value: "" }, "Tous les statuts"),
        Object.entries(LABEL).map(([value, label]) => h("option", { value }, label)));
      const cards = filtered.length ? filtered.map((item) => {
        const canValidate = item.ownerConfirmed && item.counterpartyConfirmed && item.proofs?.length;
        const proofLinks = item.proofs?.length ? h("div", { class: "row" }, item.proofs.map((p) =>
          h("a", { class: "btn sm", href: `/api/me/transactions/${encodeURIComponent(item.id)}/proofs/${encodeURIComponent(p.id)}` },
            `${p.kind} · ${p.original_name || p.originalName || "Justificatif"}`))) : h("span", { class: "muted small" }, "Aucun justificatif");
        const history = item.history?.length ? h("ol", { class: "stack small" }, item.history.map((e) =>
          h("li", null, `${LABEL[e.to_status ?? e.toStatus] ?? e.to_status ?? e.toStatus} · ${dateTime(e.created_at ?? e.createdAt)}${e.note ? ` — ${e.note}` : ""}`))) : empty("Aucun événement.");
        const next = NEXT[item.status] ?? [];
        return h("article", { class: "card panel stack" },
          h("div", { class: "row" }, h("div", { class: "grow" }, h("b", null, `${item.type} · ${money(item.declaredAmount, item.currency)}`),
            h("small", { class: "muted" }, `Dossier ${item.id} · annonce ${item.listingId}`)), statusPill(item.status)),
          h("div", { class: "muted small" }, `Date de conclusion : ${item.concludedAt || "Non renseignée"} · Référence contractuelle : ${item.contractReference || "—"}`),
          h("div", { class: "cols2" },
            panel("Parties", null, h("div", { class: "stack small" },
              h("div", null, h("b", null, "Propriétaire / vendeur"), h("div", null, item.ownerId)),
              h("div", null, h("b", null, "Locataire / acheteur"), h("div", null, item.counterpartyId)))),
            panel("Confirmations", null, h("div", { class: "stack small" },
              h("div", null, item.ownerConfirmed ? pill("ok", "Propriétaire confirmé") : pill("warn", "Propriétaire en attente")),
              h("div", null, item.counterpartyConfirmed ? pill("ok", "Contrepartie confirmée") : pill("warn", "Contrepartie en attente"))))),
          h("div", { class: "stack" }, h("b", null, "Justificatifs privés"), proofLinks),
          h("div", { class: "stack" }, h("b", null, "Historique"), history),
          h("div", { class: "row" },
            h("span", { class: "muted small" }, `Commission ${item.commission?.status ?? "PENDING"} · taux et montant non définis · non exigible`),
            next.length ? h("button", { class: "btn primary", type: "button", onClick: () => decide(item, reload) }, "Traiter le dossier") : null,
            item.status === "UNDER_REVIEW" && !canValidate ? h("span", { class: "muted small" }, "Validation indisponible : deux confirmations et un justificatif sont requis.") : null));
      }) : [empty(filter ? "Aucun dossier pour ce statut." : "Aucun dossier à traiter.", "file")];
      return [
        h("div", { class: "toolbar" }, filters, h("span", { class: "muted small" }, `${filtered.length} dossier(s)`)),
        h("div", { class: "stack" }, cards),
      ];
    },
  });
};
