import { h } from "/js/dom.js";

/** Contenu + colonne de publicités à droite (repliée tant qu'aucune publicité n'est affichée). */
// apres : sur petit écran, les publicités passent après le contenu au lieu de le précéder.
export function withRail(main, ads, { apres = false } = {}) {
  return h("div", { class: apres ? "lateral-layout lateral-apres" : "lateral-layout" },
    h("div", { class: "lateral-main" }, main),
    h("div", { class: "lateral-rail" }, ads));
}


/** Mise en page Accueil/Découvrir : publicités à gauche, contenu central, professionnels boostés à droite. */
export function withColumns(main, left, right) {
  return h("div", { class: "three-column-layout" },
    h("aside", { class: "three-column-left", "aria-label": "Publicités sponsorisées" }, left),
    h("main", { class: "three-column-main" }, main),
    h("aside", { class: "three-column-right", "aria-label": "Partenaires boostés" }, right));
}
