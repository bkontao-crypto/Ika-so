import { h } from "/js/dom.js";

/** Contenu + colonne de publicités à droite (repliée tant qu'aucune publicité n'est affichée). */
export function withRail(main, ads) {
  return h("div", { class: "lateral-layout" },
    h("div", { class: "lateral-main" }, main),
    h("div", { class: "lateral-rail" }, ads));
}
