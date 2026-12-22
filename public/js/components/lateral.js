import { h } from "/js/dom.js";

/** Contenu + colonne de publicités à droite (repliée tant qu'aucune publicité n'est affichée). */
// apres : sur petit écran, les publicités passent après le contenu au lieu de le précéder.
export function withRail(main, ads, { apres = false } = {}) {
  return h("div", { class: apres ? "lateral-layout lateral-apres" : "lateral-layout" },
    h("div", { class: "lateral-main" }, main),
    h("div", { class: "lateral-rail" }, ads));
}
