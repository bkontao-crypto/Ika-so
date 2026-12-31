import { api, h, mount } from "/js/dom.js";
import { appelVisibilite } from "/js/components/appel-visibilite.js";

/** Carte d'une publicité latérale (campagne SIDEBAR). */
export function sidebarAdCard(ad) {
  const linkAttrs = /^https:/i.test(ad.linkUrl) ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {};
  return h("article", { class: "sidebar-ad" },
    ad.imageUrl ? h("a", { href: ad.linkUrl, ...linkAttrs }, h("img", { src: ad.imageUrl, alt: ad.name, loading: "lazy" })) : null,
    h("div", { class: "sidebar-ad-body" },
      h("div", { class: "sponsored" }, "Sponsorisé"),
      h("strong", null, ad.name),
      ad.text ? h("p", null, ad.text) : null,
      h("a", { class: "btn btn-small btn-primary", href: ad.linkUrl, ...linkAttrs }, ad.ctaLabel)));
}

export const sidebarEmpty = appelVisibilite;

/** Les cartes payantes restent dans « .sidebar-ads » ; le message du site reste hors de ce bloc. */
export const sidebarContent = (ads) => (ads.length ? h("div", { class: "sidebar-ads" }, ads.map(sidebarAdCard)) : sidebarEmpty());

/** Colonne publicitaire : le placement et le côté sont fournis par la page appelante. */
export function sidebarAds({ column = "left", placement = "home" } = {}) {
  const host = h("div", { class: "vis-colonne" });
  const [path, query] = String(location.hash || "#/").slice(1).split("?");
  const params = new URLSearchParams(query || "");
  const transaction = params.get("transaction");
  const category = String(params.get("category") || "").toLowerCase();
  const surface = path.startsWith("/annonce/") ? "LISTING_DETAIL"
    : path === "/partenaires" ? "PARTNERS"
      : path === "/annonceurs" ? "ADVERTISERS"
        : path === "/decouvrir" ? "DISCOVER"
          : path === "/carte" || path.startsWith("/localiser/") ? "MAP"
            : path === "/annonces" && category.includes("terrain") ? "LAND"
              : path === "/annonces" && transaction === "Location" ? "RENT"
                : path === "/annonces" && transaction === "Vente" ? "BUY" : "HOMEPAGE";
  Promise.all([placement].map((p) => api(`/campaigns/sidebar?placement=${p}&context=${surface}&column=${encodeURIComponent(column)}`).catch(() => []))).then((lists) => {
    const ads = new Map(lists.flatMap((l) => (Array.isArray(l) ? l : [])).map((ad) => [ad.id, ad]));
    mount(host, sidebarContent([...ads.values()]));
  });
  return host;
}
