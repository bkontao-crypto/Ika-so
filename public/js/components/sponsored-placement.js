import { api, h } from "/js/dom.js";

/** Public slot for SPONSORED campaigns. Selection, rotation and impression counting stay server-side. */
export async function sponsoredPlacement({ placement = "RECOMMENDATIONS", context = "", country = "", city = "", commune = "", neighborhood = "", category = "", title = "Publicités", excludeListing = "" } = {}) {
  if (!document.querySelector('link[href="/css/campaigns.css"]')) { const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "/css/campaigns.css"; document.head.append(link); }
  const query = new URLSearchParams(Object.entries({ placement, context, country, city, commune, neighborhood, category }).filter(([, value]) => value));
  let rows; try { rows = await api("/campaigns/sponsored?" + query.toString()); } catch { return null; }
  const campaigns = Array.isArray(rows) ? rows.filter((row) => row && typeof row.linkUrl === "string" && row.linkUrl
    // Sur une fiche, une publicité vers cette même fiche donnerait un bouton sans effet.
    && !(excludeListing && (row.listing?.id === excludeListing || row.destinationUrl === `#/annonce/${encodeURIComponent(excludeListing)}`))) : [];
  if (!campaigns.length) return null;
  return h("section", { class: "cmp-placement", "aria-label": "Publicités sponsorisées" },
    h("div", { class: "cmp-placement-head" }, h("div", null, h("p", { class: "cmp-eyebrow" }, "PUBLICITÉ SPONSORISÉE"), h("h2", null, title))),
    h("div", { class: "cmp-placement-grid" }, campaigns.map((campaign) => {
      const external = /^https:\/\//i.test(campaign.destinationUrl);
      const linkAttrs = external ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {};
      return h("article", { class: "cmp-placement-card" },
        campaign.videoUrl ? h("div", { class: "cmp-placement-media" }, h("video", {
          src: campaign.videoUrl, poster: campaign.imageUrl || undefined, controls: true, playsinline: true,
          preload: "metadata", "aria-label": campaign.name || "Vidéo publicitaire",
        })) : campaign.imageUrl ? h("a", { class: "cmp-placement-media", href: campaign.linkUrl, ...linkAttrs, "aria-label": campaign.name || "Publicité" }, h("img", { src: campaign.imageUrl, alt: campaign.name || "Visuel publicitaire", loading: "lazy" })) : null,
        h("div", { class: "cmp-placement-copy" }, h("strong", null, campaign.name || "Annonce sponsorisée"), campaign.text ? h("p", null, campaign.text) : null,
          h("a", { class: "cmp-placement-link", href: campaign.linkUrl, ...linkAttrs }, campaign.ctaLabel || "Découvrir")));
    })));
}
