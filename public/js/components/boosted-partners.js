import { api, h, mount } from "/js/dom.js";

/** Professionnels boostés : seuls les profils certifiés et ayant une mise à la une active sont affichés. */
export function boostedPartners({ inline = false } = {}) {
  const host = h("section", { class: `boosted-partners${inline ? " boosted-partners-inline" : ""}`, "aria-label": "Partenaires boostés" },
    h("div", { class: "boosted-partners-head" }, h("p", { class: "rx-kicker" }, "VISIBILITÉ PROFESSIONNELLE"), h("h2", null, "Partenaires boostés")));
  api("/advertisers/boosted-partners").then((result) => {
    const items = Array.isArray(result?.items) ? result.items : [];
    if (!items.length) {
      mount(host, h("p", { class: "boosted-partners-empty" }, "Les professionnels vérifiés mis en avant apparaîtront ici."));
      return;
    }
    mount(host, h("div", { class: "boosted-partners-list" }, items.map((item) =>
      h("a", { class: "boosted-partner-card", href: `#/annonceur/${encodeURIComponent(item.id)}` },
        item.photoUrl ? h("img", { src: item.photoUrl, alt: "", loading: "lazy", width: 44, height: 44 }) : h("span", { class: "boosted-partner-avatar", "aria-hidden": "true" }, String(item.name || "P").trim().slice(0, 1).toUpperCase()),
        h("span", { class: "boosted-partner-copy" }, h("strong", null, item.name), h("small", null, item.agencyVerified ? "Agence vérifiée" : "Professionnel certifié"), h("small", null, item.neighborhood || "Mali")),
        h("span", { class: "boosted-partner-badge" }, "Boosté")))));
  }).catch(() => mount(host, h("p", { class: "boosted-partners-empty" }, "Les partenaires sont momentanément indisponibles.")));
  return host;
}
