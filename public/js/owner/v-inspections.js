// Visites sur place : demandes à effectuer, rapports à valider, badges affichés. Panneau de « Confiance & vérifications ».
import { api, h, panel, empty, errorBox, pill, dateOnly, formDialog, act } from "./ui.js";

export function inspectionsPanel() {
  const box = h("div", { class: "stack" });
  const decide = (i, action, note, done) => act(() => api(`/staff/inspections/${encodeURIComponent(i.id)}/decision`, { method: "POST", body: { action, note } }), done, fill);
  const refuse = async (i, action, title, done) => {
    const v = await formDialog(title, [{ name: "note", label: "Motif (transmis à l'annonceur)", type: "textarea", required: true, min: 3, max: 300 }], { submit: title });
    if (v) decide(i, action, v.note, done);
  };
  const yes = (v) => (v ? "oui" : "NON");
  const card = (i) => h("article", { class: "card panel stack" },
    h("div", { class: "row" }, pill(i.status === "APPROVED" ? "ok" : "gold", i.status === "REQUESTED" ? "À VISITER" : i.status === "SUBMITTED" ? "À VALIDER" : "BADGE AFFICHÉ"), h("b", null, i.title)),
    h("p", { class: "muted small" }, `${i.neighborhood} · annonceur : ${i.ownerName}${i.inspectorName ? ` · agent : ${i.inspectorName}` : ""} · ${dateOnly(i.visitedAt ?? i.createdAt)}`),
    i.status === "SUBMITTED" ? h("p", { class: "small" }, `Bien vu : ${yes(i.report.exists)} · quartier : ${yes(i.report.addressOk)} · description : ${yes(i.report.descriptionOk)}${i.report.latitude != null ? ` · GPS ${i.report.latitude.toFixed(5)}, ${i.report.longitude.toFixed(5)}` : " · sans GPS"}${i.report.comment ? ` · ${i.report.comment}` : ""}`) : null,
    i.status === "SUBMITTED" ? h("div", { class: "row" }, i.photos.map((src) => h("img", { src, alt: "Photo de visite", style: { width: "120px", height: "90px", "object-fit": "cover" } }))) : null,
    h("div", { class: "row" },
      i.status === "REQUESTED" ? h("a", { class: "btn primary sm", href: `/#/visite-terrain/${encodeURIComponent(i.id)}`, target: "_blank", rel: "noopener" }, "Ouvrir la fiche de visite") : null,
      i.status === "SUBMITTED" ? h("button", { class: "btn primary sm", type: "button", onClick: () => decide(i, "APPROVE", "", "Badge affiché.") }, "Valider") : null,
      i.status === "APPROVED"
        ? h("button", { class: "btn sm", type: "button", onClick: () => refuse(i, "REVOKE", "Retirer le badge", "Badge retiré.") }, "Retirer le badge")
        : h("button", { class: "btn sm", type: "button", onClick: () => refuse(i, "REJECT", "Refuser", "Demande refusée.") }, "Refuser")));
  async function fill() {
    try {
      const list = await api("/staff/inspections");
      box.replaceChildren(...(list.length ? list.map(card) : [empty("Aucune visite demandée.", "check")]));
    } catch (error) { box.replaceChildren(errorBox(error.message || "Chargement impossible.", fill)); }
  }
  fill();
  return panel("Visites sur place", "Demandes des annonceurs. Une autre personne que l'agent valide le rapport.", box);
}
