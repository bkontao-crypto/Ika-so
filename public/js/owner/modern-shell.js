// Habillage commun de l'Owner Center : puces d'icônes sur les cartes, icônes d'onglets, décor du bandeau de page,
// graphiques de synthèse sur la page Utilisateurs.
// Chargé comme script séparé (owner.html) : n'altère aucun module existant, observe le DOM et complète ce qui apparaît.
import { h, ico } from "./ui.js";

const PANEL_ICONS = [
  [/pr[ée]sentation|texte|r[ée]dact/i, "file"], [/lien|colonne/i, "route"], [/activit|trafic|fr[ée]quent|graph|statist|entonnoir/i, "pulse"],
  [/sant[ée]|syst[èe]me|serveur|sauvegarde/i, "database"], [/alerte|signal|r[ée]clam|incident/i, "flag"], [/paiement|financ|abonnement|premium|tarif|formule/i, "wallet"],
  [/utilisateur|compte|agence|membre|client|personnel|d[ée]l[ée]gation/i, "users"], [/annonce|mod[ée]ration|op[ée]ration|demande/i, "list"],
  [/s[ée]curit|authentif|connexion|audit|permission|confiance/i, "shield"], [/mail|message|contact|newsletter|whatsapp/i, "mail"],
  [/r[ée]f[ée]rencement|recherche|google/i, "search"], [/couleur|apparence|logo|aper[çc]u|th[èe]me/i, "eye"], [/marketing|campagne/i, "megaphone"],
  [/r[ée]gion|quartier|pays|carte/i, "pin"], [/param[èe]tre|r[èe]gle|condition|r[ée]glage|configuration|identit/i, "gear"], [/langue|traduction|redirection|cat[ée]gorie/i, "swap"],
];
const TAB_ICONS = { identity: "users", appearance: "grid", services: "shield", homepage: "home", header: "menu", layout: "list", footer: "file", seo: "search", logo: "sparkles", legal: "scroll", security: "lock" };

// Décor du bandeau : une petite maison dessinée (toit, cheminée, porte, deux fenêtres), discrète, dans le coin.
// Elle ne recouvre ni les boutons ni les menus (place réservée par owner-hero.css) et ne reprend plus l'icône « maison »
// du bouton « Retour au site ». Les couleurs viennent des classes h-* (thème clair et sombre dans owner-hero.css).
const SVG_NS = "http://www.w3.org/2000/svg";
function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, String(v));
  el.append(...kids);
  return el;
}
function heroArt() {
  const picture = svg("svg", { viewBox: "0 0 64 64", focusable: "false", "aria-hidden": "true" },
    svg("rect", { class: "h-chim", x: 43, y: 13, width: 7, height: 13, rx: 1.6 }),
    svg("path", { class: "h-wall", d: "M14 31h36v21a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z" }),
    svg("path", { class: "h-roof", d: "M7 33 32 10l25 23z" }),
    svg("path", { class: "h-door", d: "M27 56V45a5 5 0 0 1 10 0v11z" }),
    svg("circle", { class: "h-knob", cx: 34.6, cy: 48.5, r: 1 }),
    svg("rect", { class: "h-win", x: 17.5, y: 38, width: 6.5, height: 6.5, rx: 1.6 }),
    svg("rect", { class: "h-win", x: 40, y: 38, width: 6.5, height: 6.5, rx: 1.6 }));
  return h("div", { class: "hero-art", "aria-hidden": "true" }, picture);
}

const currentRoute = () => location.hash.replace(/^#\/?/, "").split("?")[0];

function decorate(scope) {
  scope.querySelectorAll(".card.panel > .panelhead:not([data-m])").forEach((head) => {
    head.dataset.m = "1";
    const title = head.querySelector("h2")?.textContent ?? "";
    const name = (PANEL_ICONS.find(([re]) => re.test(title)) ?? [null, "grid"])[1];
    head.prepend(h("span", { class: "ph-ico", "aria-hidden": "true" }, ico(name)));
  });
  scope.querySelectorAll(".ps-tab:not([data-m])").forEach((b) => {
    b.dataset.m = "1";
    const name = TAB_ICONS[b.dataset.tab];
    if (name) b.prepend(ico(name));
  });
  scope.querySelectorAll(".welcome:not([data-m])").forEach((w) => {
    w.dataset.m = "1";
    // Les Mouvements du site garde un en-tête compact, sans illustration décorative.
    // Jamais deux maisons dans un même bandeau (le décor n'est ajouté que s'il n'y en a pas déjà un).
    if (currentRoute() !== "activity" && !w.querySelector(".hero-art")) w.append(heroArt());
    // Page Utilisateurs : anneaux de synthèse juste sous les indicateurs.
    if (currentRoute() === "users" && w.querySelector("h1")?.textContent === "Utilisateurs & comptes") {
      const slot = w.nextElementSibling;
      import("./v-users-insights.js").then((m) => slot?.after(m.usersInsights())).catch(() => { /* synthèse facultative */ });
    }
  });
}

function start() {
  const root = document.getElementById("root");
  if (!root) return;
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; try { decorate(root); } catch { /* décor facultatif */ } });
  }).observe(root, { childList: true, subtree: true });
  decorate(root);
}
start();
