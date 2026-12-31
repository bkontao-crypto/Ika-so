import { h, mount } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { brand } from "/js/core/brand.js";

const bloc = (titre, points, lien, libelle) => h("article", { class: "card pad stack" }, h("h2", null, titre),
  h("ul", null, points.map((t) => h("li", null, t))), h("a", { class: "btn btn-primary", href: lien }, libelle));

export function visibilitePage() {
  mount(app, h("section", { class: "section container stack" },
    h("h1", { class: "title" }, "Gagnez en visibilité sur " + brand()),
    h("p", null, "Notre but : réunir sur une même plateforme des professionnels identifiables et des biens bien présentés, pour que chacun cherche, vende ou loue en confiance."),
    h("p", null, "Notre objectif : vous donner une place visible auprès des personnes qui cherchent un bien, et encourager les profils contrôlés."),
    bloc("Devenir partenaire boosté", [
      "Avoir un profil certifié : agence vérifiée ou titre foncier contrôlé.",
      "Activer une offre « partenaire boosté », payante et limitée dans le temps.",
      "Le tarif et la durée sont affichés avant le paiement.",
    ], "#/mes-annonces", "Voir mon espace annonceur"),
    bloc("Lancer une campagne publicitaire", [
      "Soumettre votre campagne à la modération.",
      "Après approbation, choisir la durée et consulter le tarif du catalogue.",
      "Régler la campagne pour l'activer. Elle est affichée avec la mention « Sponsorisé ».",
    ], "#/mes-campagnes-publicitaires", "Préparer ma campagne")));
}
