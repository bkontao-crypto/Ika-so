import { api, fail, h, mount, toast } from "/js/dom.js";
import { icon } from "/js/icons.js";
import { S, clearSession } from "/js/core/state.js";
import { currentRoute, go } from "/js/core/router.js";
import { savedTheme, saveTheme } from "/js/core/prefs.js";
import { languageSwitcher } from "/js/components/language-selector.js";

// Navigation de la refonte : Accueil, Acheter, Louer, Terrains, Carte, Annonceurs, Partenaires.
// Toutes les routes d'origine restent accessibles (Favoris : icône d'en-tête et menu du profil ; Messages : bouton flottant et menu du profil ;
// Publier : bouton d'en-tête et bouton central du mobile ; Confiance : pied de page et accueil).
const onListings = (p) => p === "/annonces" || p.startsWith("/annonce/") || p === "/mes-annonces";
const NAV = [
  { href: "#/", label: "Accueil", icon: "home", match: (p) => p === "/" },
  { href: "#/annonces?t=Vente", label: "Acheter", icon: "tag", match: (p, q) => onListings(p) && q?.get("t") === "Vente" },
  { href: "#/annonces?t=Location", label: "Louer", icon: "key", match: (p, q) => onListings(p) && q?.get("t") === "Location" },
  { href: "#/annonces?category=Terrain", label: "Terrains", icon: "ruler", match: (p, q) => onListings(p) && q?.get("category") === "Terrain" },
  { href: "#/carte", label: "Carte", icon: "pin", match: (p) => p === "/carte" || p.startsWith("/localiser") },
  { href: "#/decouvrir", label: "Découvrir", icon: "sparkles", match: (p) => p === "/decouvrir" },
  { href: "#/annonceurs", label: "Annonceurs", icon: "users", match: (p) => p === "/annonceurs" || p.startsWith("/annonceur/") },
  { href: "#/partenaires", label: "Partenaires", icon: "building", match: (p) => p === "/partenaires" },
];
// Onglets adaptatifs : Découvrir, Annonceurs et Partenaires restent dans l'en-tête tant qu'il
// y a de la place. Quand l'écran se rétrécit, ils partent un à un (le dernier d'abord) dans le
// menu à 3 barres. Un onglet n'est jamais affiché aux deux endroits à la fois.
// Repérés par leur route (et non par leur libellé) : un onglet renommé par le
// superadmin reste correctement classé.
const SECONDARY_HREFS = new Set(["#/decouvrir", "#/annonceurs", "#/partenaires"]);
const isSecondary = (item) => SECONDARY_HREFS.has(item.href);
// Onglets actuellement hors de l'en-tête (donc à afficher dans le menu). Au départ : tous, par sécurité.
let overflowHrefs = new Set(SECONDARY_HREFS);
let navFitFrame = 0;
// Le sélecteur de langue est remplacé lors des rendus normaux de l'en-tête.
// On désabonne ses écouteurs avant de le remonter pour éviter les abonnements orphelins.
let activeLanguageSwitcher = null;

// Mesure la place réelle de la barre : d'abord on masque les icônes, puis on retire les onglets adaptatifs qui ne tiennent pas.
// Barre masquée (écran ≤ 1100 px) : largeur nulle, donc tous les onglets vont dans le menu.
function fitHeaderNav() {
  const nav = document.getElementById("nav-desktop");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a")];
  const adaptive = links.filter((a) => SECONDARY_HREFS.has(a.getAttribute("href")));
  adaptive.forEach((a) => a.classList.remove("is-overflow"));
  nav.classList.remove("is-compact");
  const available = nav.clientWidth;
  const gap = parseFloat(getComputedStyle(nav).columnGap) || 0;
  const needed = () => {
    const shown = links.filter((a) => !a.classList.contains("is-overflow"));
    return shown.reduce((sum, a) => sum + a.getBoundingClientRect().width, 0) + gap * Math.max(0, shown.length - 1);
  };
  // Étape 1 : si tout ne tient pas avec les icônes, on les masque (onglets plus étroits).
  if (available > 0 && needed() > available + 0.5) nav.classList.add("is-compact");
  // Étape 2 : si cela ne suffit pas, les onglets adaptatifs partent dans le menu, le dernier d'abord.
  const hidden = new Set();
  for (const a of [...adaptive].reverse()) {
    if (available > 0 && needed() <= available + 0.5) break;
    a.classList.add("is-overflow");
    hidden.add(a.getAttribute("href"));
  }
  overflowHrefs = hidden;
}
function scheduleNavFit() {
  if (navFitFrame) return;
  navFitFrame = requestAnimationFrame(() => { navFitFrame = 0; fitHeaderNav(); });
}
// Ne pas observer nav-desktop : fitHeaderNav() modifie ses enfants (display:none),
// ce qui redimensionne précisément l'élément observé et peut relancer le calcul en boucle.
// La largeur utile change avec la fenêtre ; renderChrome() et fonts.ready couvrent les autres cas.
if (typeof window !== "undefined") window.addEventListener("resize", scheduleNavFit, { passive: true });
// Barre du bas (mobile, accessible au pouce) : 3 à 5 accès choisis par le superadmin (Accueil, Découvrir, Publier au centre, Carte, Compte par défaut).
const MOBILE_CATALOG = {
  home: { href: "#/", label: "Accueil", icon: "home", match: (p) => p === "/" },
  discover: { href: "#/decouvrir", label: "Découvrir", icon: "sparkles", match: (p) => p === "/decouvrir" },
  publish: { href: "#/publier", label: "Publier", icon: "plus", match: (p) => p === "/publier" || p.startsWith("/modifier/"), publish: true },
  map: { href: "#/carte", label: "Carte", icon: "pin", match: (p) => p === "/carte" || p.startsWith("/localiser") },
  account: { href: "#/profil", label: "Compte", icon: "user", match: (p) => ["/profil", "/centre", "/favoris", "/connexion", "/paiements", "/agence", "/transactions"].includes(p) || p.startsWith("/boite"), loginHref: "#/connexion" },
  buy: { href: "#/annonces?t=Vente", label: "Acheter", icon: "tag", match: (p, q) => onListings(p) && q?.get("t") === "Vente" },
  rent: { href: "#/annonces?t=Location", label: "Louer", icon: "key", match: (p, q) => onListings(p) && q?.get("t") === "Location" },
  land: { href: "#/annonces?category=Terrain", label: "Terrains", icon: "ruler", match: (p, q) => onListings(p) && q?.get("category") === "Terrain" },
  advertisers: { href: "#/annonceurs", label: "Annonceurs", icon: "users", match: (p) => p === "/annonceurs" || p.startsWith("/annonceur/") },
  partners: { href: "#/partenaires", label: "Partenaires", icon: "building", match: (p) => p === "/partenaires" },
  alerts: { href: "#/alertes", label: "Alertes", icon: "bell-ring", match: (p) => p === "/alertes", loginHref: "#/connexion" },
  inbox: { href: "#/messages", label: "Messages", icon: "message", match: (p) => p.startsWith("/boite") || p === "/messages", loginHref: "#/connexion", count: true },
};
const MOBILE_DEFAULT = ["home", "discover", "publish", "map", "account"];
const navMobileItems = () => {
  const ids = Array.isArray(HEADER?.mobile) && HEADER.mobile.length ? HEADER.mobile : MOBILE_DEFAULT;
  // « Messages » et « Compte » couvrent tous deux /boite : si les deux sont choisis, seul « Messages » s'allume sur cette page.
  const items = ids.map((id) => (id === "account" && ids.includes("inbox") ? { ...MOBILE_CATALOG.account, match: (p, q) => MOBILE_CATALOG.account.match(p, q) && !p.startsWith("/boite") } : MOBILE_CATALOG[id])).filter(Boolean);
  return items.length ? items : MOBILE_DEFAULT.map((id) => MOBILE_CATALOG[id]);
};

// En-tête personnalisable par le superadmin (onglets, logo, couleurs, bouton Publier). Dernière version connue gardée en local :
// le premier affichage ne clignote pas, et le site reste complet si l'API est lente ou en panne.
let HEADER = null;
try { HEADER = JSON.parse(localStorage.getItem("ika_header") || "null"); } catch { HEADER = null; }
const DEFAULT_LOGO = "/media/logo-ika-so.webp";
// Le bouton Publier porte déjà son icône « + » : un « + » saisi au début du texte par le superadmin ferait deux « + ».
const publishText = () => String(HEADER?.publishLabel ?? "").replace(/^[\s+＋➕]+/u, "").trim() || "Publier";
const SYSTEM_MATCH = Object.fromEntries(NAV.map((n, i) => [["home", "buy", "rent", "land", "map", "discover", "advertisers", "partners"][i], n]));
/** Onglets affichés : ceux du superadmin (ordre, noms, visibilité), à défaut les onglets d'origine. */
function navItems() {
  if (!HEADER?.tabs?.length) return NAV;
  const out = [];
  for (const t of HEADER.tabs) {
    if (t.visible === false) continue;
    const base = SYSTEM_MATCH[t.id];
    if (base) { out.push({ ...base, label: t.label || base.label }); continue; }
    const external = /^https:/i.test(t.href);
    const target = external ? null : String(t.href).replace(/^#/, "").split("?")[0];
    out.push({ href: t.href, label: t.label, icon: "list", external, match: (p, q) => !external && p === target && (!String(t.href).includes("?") || [...new URLSearchParams(String(t.href).split("?")[1])].every(([k, v]) => q?.get(k) === v)) });
  }
  return out.length ? out : NAV;
}
/** Logo, couleurs et bouton de l'en-tête (appelé à chaque dessin : tout reste cohérent après un changement de thème). */
function applyHeaderStyle() {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const logo = header.querySelector(".brand-logo");
  const want = HEADER?.logoUrl || DEFAULT_LOGO;
  if (logo && logo.getAttribute("src") !== want) logo.setAttribute("src", want);
  const pair = HEADER?.[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];
  const custom = !!(pair?.bg && pair?.ink);
  header.toggleAttribute("data-custom", custom);
  header.style.setProperty("--header-bg", custom ? pair.bg : "");
  header.style.setProperty("--header-ink", custom ? pair.ink : "");
}
// Pied de page personnalisable : le HTML d'origine (index.html) reste le repli si l'API est lente ou en panne.
let FOOTER = null;
try { FOOTER = JSON.parse(localStorage.getItem("ika_footer") || "null"); } catch { FOOTER = null; }
function applyFooter() {
  const f = FOOTER;
  const grid = document.querySelector(".site-footer .foot-grid");
  if (!f || !grid || !Array.isArray(f.columns)) return;
  const intro = grid.querySelector(".foot-brand p");
  if (intro && typeof f.intro === "string") intro.textContent = f.intro;
  grid.querySelectorAll(".foot-col").forEach((n) => n.remove());
  grid.append(...f.columns.map((c) => h("nav", { class: "foot-col", "aria-label": c.title },
    h("h3", null, c.title),
    h("ul", null, c.links.map((l) => h("li", null, h("a", { href: l.href, target: /^https:/i.test(l.href) ? "_blank" : null, rel: /^https:/i.test(l.href) ? "noopener noreferrer" : null }, l.label)))))));
  const copy = document.querySelector(".site-footer .foot-copy");
  if (copy && typeof f.copyright === "string") {
    const year = copy.querySelector("#year")?.textContent || String(new Date().getFullYear());
    copy.replaceChildren("© ", h("span", { id: "year" }, year), ` ${f.copyright}`);
  }
}
export async function loadFooter() {
  try {
    FOOTER = await api("/site-footer");
    try { localStorage.setItem("ika_footer", JSON.stringify(FOOTER)); } catch { /* stockage indisponible */ }
    applyFooter();
  } catch { /* on garde la dernière version connue */ }
}

/** Charge la configuration publiée puis redessine l'en-tête. Silencieux en cas d'échec. */
export async function loadHeader() {
  try {
    HEADER = await api("/site-header");
    try { localStorage.setItem("ika_header", JSON.stringify(HEADER)); } catch { /* stockage indisponible */ }
    // Le rendu initial est déclenché une seule fois par app.js après le chargement
    // de la configuration et de la session ; éviter de remplacer le DOM une seconde fois.
  } catch { /* on garde la dernière version connue */ }
}

// Icônes absentes de icons.js (thème clair / sombre), dessinées en SVG réel (createElementNS).
const THEME_PATHS = {
  moon: "M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
};
function themeIcon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "ic");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", THEME_PATHS[name]);
  svg.append(path);
  return svg;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

function openMenu(opener) {
  const menuId = "site-mobile-navigation";
  let closed = false;
  let background = [];
  const previousBodyOverflow = document.body.style.overflow;
  const { path, params } = currentRoute();
  const backdrop = h("div", { class: "rx-drawer-backdrop", onClick: () => close() });
  const focusable = () => [...panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.hidden && element.getAttribute("aria-hidden") !== "true" && element.getClientRects().length > 0);
  const close = () => {
    if (closed) return;
    closed = true;
    backdrop.remove();
    panel.remove();
    document.removeEventListener("keydown", onKey);
    document.body.style.overflow = previousBodyOverflow;
    background.forEach(({ node, inert, ariaHidden }) => {
      node.inert = inert;
      if (ariaHidden === null) node.removeAttribute("aria-hidden");
      else node.setAttribute("aria-hidden", ariaHidden);
    });
    opener.setAttribute("aria-expanded", "false");
    if (opener.isConnected) opener.focus();
  };
  const onKey = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const items = focusable();
    if (!items.length) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };
  // Un onglet adaptatif encore visible dans l'en-tête n'est pas répété ici.
  const nav = navItems().filter((item) => !isSecondary(item) || overflowHrefs.has(item.href));
  const items = [...nav.slice(0, 1), { href: "#/annonces", label: "Toutes les annonces", icon: "list", match: (p, q) => onListings(p) && !q?.get("t") && !q?.get("category") }, ...nav.slice(1), { href: "#/favoris", label: "Mes favoris", icon: "heart", match: (p) => p === "/favoris" }, { href: "#/messages", label: "Messages", icon: "message", match: (p) => p === "/messages" || p.startsWith("/boite/") }, { href: "#/boite", label: "Alertes et invitations", icon: "bell", match: (p) => p === "/boite" }, { href: "#/confiance", label: "Centre de confiance", icon: "shield-check", match: (p) => p === "/confiance" }];
  const panel = h("aside", { id: menuId, class: "rx-drawer stack", role: "dialog", "aria-modal": "true", "aria-labelledby": "site-mobile-navigation-title", tabindex: "-1" },
    h("div", { class: "row-between" }, h("strong", { id: "site-mobile-navigation-title", class: "title" }, "Menu"), h("button", { class: "btn btn-small btn-quiet", type: "button", onClick: close, "aria-label": "Fermer le menu" }, icon("x"))),
    h("nav", { class: "rx-menu-list", "aria-label": "Menu principal" }, items.map((it) => h("a", { href: it.href, class: it.match(path, params) ? "active" : "", "aria-current": it.match(path, params) ? "page" : null, onClick: close }, icon(it.icon), it.label))),
    h("a", { class: "btn btn-gold btn-block", href: "#/publier", onClick: close }, icon("plus"), "Publier une annonce"),
    S.user ? h("button", { class: "btn btn-block", type: "button", onClick: async () => {
      try { await api("/auth/logout", { method: "POST", body: {} }); } catch (error) { fail(error); return; }
      clearSession(); close(); toast("Déconnecté."); go("/");
    } }, "Se déconnecter") : null);
  document.body.append(backdrop, panel);
  background = [...document.body.children]
    .filter((node) => node !== backdrop && node !== panel)
    .map((node) => ({ node, inert: node.inert, ariaHidden: node.getAttribute("aria-hidden") }));
  document.body.style.overflow = "hidden";
  background.forEach(({ node }) => {
    node.inert = true;
    node.setAttribute("aria-hidden", "true");
  });
  opener.setAttribute("aria-expanded", "true");
  document.addEventListener("keydown", onKey);
  (focusable()[0] || panel).focus();
}

// Android : certains navigateurs / PWA laissent la barre système (gestes, boutons) recouvrir le bas de la page.
// On mesure l'écart entre la fenêtre et la zone réellement visible, et la barre du bas remonte d'autant.
function fitBottomNav() {
  const vv = window.visualViewport;
  if (!vv) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "");
  const hidden = Math.round(window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty("--bn-extra", `${!typing && hidden > 0 && hidden <= 64 ? hidden : 0}px`);
}
if (typeof window !== "undefined" && window.visualViewport) {
  window.visualViewport.addEventListener("resize", fitBottomNav);
  window.addEventListener("orientationchange", () => setTimeout(fitBottomNav, 250));
  window.addEventListener("load", fitBottomNav);
}

// Bouton « Messages » flottant (en bas à droite) sur toutes les pages du site. L'Owner Center a sa propre page
// (owner.html) et ne l'affiche donc pas ; sur l'écran de messagerie, il n'est pas créé.
function messagesButton(path) {
  const current = document.getElementById("msg-fab");
  if (path === "/messages" || path.startsWith("/boite/")) { current?.remove(); return; }
  const n = S.user ? S.unreadThreads : 0;
  const button = h("a", { id: "msg-fab", class: "msg-fab", href: S.user ? "#/messages" : "#/connexion?next=%2Fmessages",
    "aria-label": n ? `Messages, ${n} non lu${n > 1 ? "s" : ""}` : "Messages", title: "Messages" },
    icon("message"), n ? h("span", { class: "badge-count" }, String(n)) : null);
  if (current) current.replaceWith(button); else document.body.append(button);
}

export function renderChrome() {
  const { path, params } = currentRoute();
  document.body.classList.toggle("is-home", path === "/");
  messagesButton(path);

  const link = (item, cls, badgeCls) => {
    const active = item.match(path, params);
    const href = item.loginHref && !S.user ? item.loginHref : item.href;
    return h("a", { href, class: cls + (active ? " active" : "") + (item.publish ? " publish-btn" : ""), "aria-current": active ? "page" : null, target: item.external ? "_blank" : null, rel: item.external ? "noopener noreferrer" : null },
      item.publish ? h("span", { class: "nav-icon" }, icon(item.icon)) : icon(item.icon), h("span", null, item.label),
      item.count && S.unread ? h("span", { class: badgeCls }, String(S.unread)) : null);
  };
  // Barre d'en-tête : tous les onglets ; fitHeaderNav() retire ceux qui ne tiennent pas (ils passent dans le menu).
  mount(document.getElementById("nav-desktop"), navItems().map((item) => link(item, "nav-link", "notification")));
  mount(document.getElementById("nav-bottom"), navMobileItems().map((item) => link(item, "mobile-nav-link", "badge-count")));

  // Thème appliqué avant le dessin du bouton, pour que l'icône reflète le thème réel.
  const saved = savedTheme();
  applyTheme(saved);

  const actions = document.getElementById("account");
  const themeBtn = h("button", {
    class: "icon-btn", type: "button", id: "themeToggle", "aria-label": "Mode clair / sombre", title: "Mode clair / sombre",
    onClick: () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      saveTheme(next);
      renderChrome();
    },
  }, themeIcon(saved === "dark" ? "sun" : "moon"));

  const publish = HEADER?.publishVisible === false ? null : h("a", { href: "#/publier", class: "btn btn-small header-publish" }, icon("plus"), publishText());
  const account = S.user
    ? h("details", { class: "profile-menu" },
        h("summary", { class: "profile", "aria-label": "Mon compte", title: "Mon compte" }, S.meta?.avatarUrl
          ? h("img", { class: "profile-photo", src: S.meta.avatarUrl, alt: "", width: 43, height: 43, decoding: "async" })
          : (S.user.name || S.user.fullName || "U").slice(0, 1).toUpperCase()),
        h("div", { class: "profile-dropdown" },
          h("a", { href: "#/profil" }, "Mon profil"),
          h("a", { href: "#/centre" }, "Mon espace premium"),
          h("a", { href: "#/favoris" }, "Mes favoris"),
          h("a", { href: "#/mes-annonces" }, "Mes annonces"),
          h("a", { href: "#/transactions" }, "Mes transactions immobilières"),
          h("a", { href: "#/messages" }, "Mes conversations"),
          h("a", { href: "#/boite" }, "Alertes et invitations"),
          h("a", { href: "#/alertes" }, "Mes alertes"),
          h("button", { type: "button", class: "profile-logout", onClick: async () => {
            try { await api("/auth/logout", { method: "POST", body: {} }); } catch (error) { fail(error); return; }
            clearSession(); toast("Déconnecté."); go("/");
          } }, "Se déconnecter")))
    : h("a", { href: "#/connexion", class: "btn btn-small", id: "loginLink" }, "Connexion");
  // Menu complet sur mobile et tablette : toutes les entrées de navigation dans un tiroir latéral.
  const menuBtn = h("button", { class: "icon-btn rx-menu-btn", type: "button", "aria-label": "Ouvrir le menu", "aria-haspopup": "dialog", "aria-controls": "site-mobile-navigation", "aria-expanded": "false", onClick: (e) => openMenu(e.currentTarget) }, icon("list"));
  activeLanguageSwitcher?.dispose?.();
  activeLanguageSwitcher = languageSwitcher();
  // Cloche « Alertes et invitations » : accès visible à la boîte. Le badge ne compte pas les messages (bouton flottant).
  const alertCount = Math.max(0, (S.unread || 0) - (S.unreadThreads || 0));
  const bell = S.user ? h("a", { href: "#/boite", class: "icon-btn header-alerts", title: "Alertes et invitations",
    "aria-label": alertCount ? `Alertes et invitations, ${alertCount} non lue${alertCount > 1 ? "s" : ""}` : "Alertes et invitations" },
    icon("bell"), alertCount ? h("span", { class: "badge-count" }, String(alertCount)) : null) : null;
  mount(actions, publish, bell, HEADER?.themeToggle === false ? null : themeBtn, activeLanguageSwitcher, account, menuBtn);
  applyHeaderStyle();
  applyFooter();
  fitHeaderNav();
  if (document.fonts?.ready) document.fonts.ready.then(scheduleNavFit);
}
