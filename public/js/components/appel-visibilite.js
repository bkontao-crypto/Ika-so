import { h } from "/js/dom.js";

// Classes « vis-* » : les bloqueurs de publicité masquent « .sidebar-ads », pas ce message du site.
export const appelVisibilite = () => h("div", { class: "vis-appel" },
  h("strong", null, "Cette place peut être la vôtre"),
  h("p", null, "Aucun partenaire n'est mis en avant ici pour le moment. Faites connaître vos biens et vos services."),
  h("a", { class: "btn btn-small btn-primary", href: "#/visibilite" }, "Voir le but et les conditions"));
