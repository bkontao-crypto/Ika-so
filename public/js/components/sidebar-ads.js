import { api, h, mount } from "/js/dom.js";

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

export const sidebarEmpty = () => h("div", { class: "sidebar-empty" }, "Espace publicitaire disponible. Contactez-nous pour promouvoir votre produit.");

/** Colonne des pages sans filtre d'annonces : réunit les publicités « accueil » et « annonces ».
 *  L'élément est rendu tout de suite (la colonne est réservée), puis rempli. */
export function sidebarAds({ column = "left", placement = "home" } = {}) {
  const host = h("aside", { class: "sidebar-ads", "aria-label": "Publicités" });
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
    mount(host, ads.size ? [...ads.values()].map(sidebarAdCard) : sidebarEmpty());
  });
  return host;
}
