// Bloc « Visité sur place » de la fiche d'annonce, et bouton de demande pour l'annonceur.
import { api, fail, h, mount, toast } from "/js/dom.js";
import { openFullscreen } from "/js/components/social.js";

const day = (iso) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export function inspectionBlock(listingId) {
  const box = h("section", { class: "stack", hidden: true });
  const holder = h("div", { "data-module": "visits" }, box);
  const load = async () => {
    const { visit, canRequest, pending } = await api(`/listings/${encodeURIComponent(listingId)}/inspection`);
    const known = [["Eau", visit?.water], ["Électricité", visit?.electricity]].filter(([, v]) => v != null);
    box.hidden = !visit && !canRequest && !pending;
    mount(box,
      visit ? [
        h("h2", null, "Visité sur place"),
        h("p", null, h("span", { class: "pill pill-green" }, `Visité le ${day(visit.visitedAt)}`)),
        h("p", { class: "small muted" }, "Un agent a vu le bien et pris ces photos. La visite ne prouve ni la propriété ni l'absence de litige. Valable jusqu'au ", day(visit.expiresAt), "."),
        known.length ? h("p", { class: "small" }, known.map(([k, v]) => `${k} : ${v ? "oui" : "non"}`).join(" · ")) : null,
        visit.comment ? h("p", { class: "small" }, visit.comment) : null,
        h("div", { class: "ld-gallery" }, visit.photos.map((url, i) => h("button", { class: "ld-gimg", type: "button", "aria-label": `Agrandir la photo de visite ${i + 1}`, onClick: () => openFullscreen(visit.photos, i, () => {}) }, h("img", { src: url, alt: "", loading: "lazy" })))),
      ] : null,
      pending ? h("p", { class: "notice" }, pending === "REQUESTED" ? "Visite sur place demandée : l'équipe va vous contacter." : "Rapport de visite en cours de validation.") : null,
      canRequest ? h("div", null, h("button", { class: "btn btn-small btn-outline", type: "button", onClick: async (e) => {
        const button = e.currentTarget; button.disabled = true;
        try { await api(`/listings/${encodeURIComponent(listingId)}/inspection`, { method: "POST", body: {} }); toast("Demande envoyée."); await load(); } catch (error) { fail(error); button.disabled = false; }
      } }, visit ? "Demander une nouvelle visite" : "Demander la visite d'un agent"),
        h("p", { class: "small muted" }, "Gratuite pendant le pilote. Le badge n'est donné que si le bien correspond à l'annonce.")) : null);
  };
  load().catch(() => undefined);
  return holder;
}
