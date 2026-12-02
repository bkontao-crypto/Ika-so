// Logo des écrans de connexion, d'inscription et de récupération : même source que l'en-tête du site.
// Le logo vient du réglage Superadmin (« En-tête » → logo, route /site-header) ; le nom, de brand() (réglage « nom de la plateforme »).
// Dernière version connue gardée dans le cache `ika_header` partagé avec chrome.js : pas de clignotement, et repli sur le logo d'origine
// si l'API est lente, en panne, ou si l'image personnalisée ne se charge pas.
import { api, h } from "/js/dom.js";
import { brand } from "/js/core/brand.js";

export const DEFAULT_LOGO = "/media/logo-ika-so.webp";
const CACHE_KEY = "ika_header";

// Même contrôle que le serveur (STATIC_LOGO / STORED_LOGO / SAFE_LOGO) : une valeur inattendue ne devient jamais l'adresse d'une image.
const SAFE_LOGO = /^(\/(?!\/)[^\s"'<>\\]*|https:\/\/[^\s"'<>\\]+)$/;
const safe = (value) => (typeof value === "string" && SAFE_LOGO.test(value.trim()) ? value.trim() : "");

export function siteLogoUrl() {
  try { return safe(JSON.parse(localStorage.getItem(CACHE_KEY) || "null")?.logoUrl) || DEFAULT_LOGO; } catch { return DEFAULT_LOGO; }
}

/** Logo du site (image) branché sur le réglage Superadmin. Le texte alternatif est le nom de la plateforme. */
export function authLogo() {
  const img = h("img", { class: "ika-auth-logo", src: siteLogoUrl(), alt: brand(), width: "30", height: "30", decoding: "async" });
  img.addEventListener("error", () => { if (!img.src.endsWith(DEFAULT_LOGO)) img.src = DEFAULT_LOGO; });
  return img;
}

/** Pastille du logo (utilisée dans la barre du haut et en tête de la carte d'inscription). */
export const authLogoTile = () => h("span", { class: "ika-auth-logo-tile" }, authLogo());

/**
 * Rafraîchit le logo auprès du serveur puis le met à jour sur place dans `root` (aucune redessinée : les saisies en cours restent intactes).
 * Silencieux en cas d'échec : le logo déjà affiché reste en place.
 */
export async function syncAuthLogo(root) {
  try {
    const config = await api("/site-header");
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(config)); } catch { /* stockage indisponible */ }
    const want = safe(config?.logoUrl) || DEFAULT_LOGO;
    for (const img of root.querySelectorAll(".ika-auth-logo")) {
      if (img.getAttribute("src") !== want) img.setAttribute("src", want);
      img.alt = brand();
    }
  } catch { /* on garde le logo déjà affiché */ }
}
