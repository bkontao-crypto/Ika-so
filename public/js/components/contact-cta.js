// Bas de page commun à l'Accueil, aux Annonces, à la Carte et aux Annonceurs :
// invitation à proposer un bien, puis formulaire de contact.
// Prototype : le formulaire ouvre l'application e-mail de la personne (aucune donnée n'est envoyée au serveur).
import { h } from "/js/dom.js";
import { icon } from "/js/icons.js";
import { brand } from "../core/brand.js";

// Coordonnées affichées : à remplacer par les vraies quand elles seront définitives.
const CONTACT = { phone: "+223 XX XX XX XX", email: "contact@ikaso.ml", place: "Bamako, Mali" };
const NEEDS = ["Je cherche un bien", "Je veux vendre un bien", "Je veux louer un bien", "Je suis une agence ou un démarcheur", "Autre demande"];
const POINTS = [
  "Présentation claire des caractéristiques du bien",
  "Photos, prix et localisation",
  "Mise en relation avec les personnes intéressées",
  "Accompagnement pour organiser une visite",
];

/** Feuille de style du bloc, chargée une seule fois à la première apparition. */
function loadCss() {
  if (document.querySelector("link[data-contact-cta]")) return;
  document.head.append(h("link", { rel: "stylesheet", href: "/css/contact-cta.css", "data-contact-cta": "" }));
}

function contactForm() {
  const name = h("input", { class: "input", id: "cta-name", name: "name", maxlength: "80", autocomplete: "name", placeholder: "Nom et prénom" });
  const phone = h("input", { class: "input", id: "cta-phone", name: "phone", type: "tel", inputmode: "tel", maxlength: "30", autocomplete: "tel", placeholder: "+223 …" });
  const need = h("select", { class: "input", id: "cta-need", name: "need" }, NEEDS.map((n) => h("option", { value: n }, n)));
  const message = h("textarea", { class: "input", id: "cta-message", name: "message", rows: "4", maxlength: "1000", placeholder: "Décrivez votre projet…" });
  const status = h("p", { class: "cta-status", role: "status", "aria-live": "polite" });
  const label = (text, id, control) => h("div", { class: "cta-field" }, h("label", { for: id }, text), control);

  const form = h("form", { class: "cta-form", novalidate: true },
    h("div", { class: "cta-row" }, label("Votre nom", "cta-name", name), label("Téléphone", "cta-phone", phone)),
    label("Votre besoin", "cta-need", need),
    label("Votre message", "cta-message", message),
    h("button", { class: "cta-submit", type: "submit" }, "Préparer mon message ↗"),
    status,
    h("p", { class: "cta-note" }, "Prototype : le formulaire ouvre votre application e-mail. Pour recevoir les demandes automatiquement, il faudra le connecter à un service ou à un serveur."));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const who = name.value.trim();
    const text = message.value.trim();
    if (!who || !text) { status.textContent = "Indiquez votre nom et votre message."; return; }
    const subject = `${brand()} : ${need.value}`;
    const body = [`Nom : ${who}`, `Téléphone : ${phone.value.trim() || "non renseigné"}`, `Besoin : ${need.value}`, "", text].join("\n");
    status.textContent = "Ouverture de votre application e-mail…";
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  return form;
}

/** Les deux blocs : « Votre bien mérite la bonne visibilité » puis « Une question ? ». */
export function contactCta() {
  loadCss();
  const offer = h("section", { class: "cta-offer", id: "proposer-un-bien", "aria-labelledby": "cta-offer-title" },
    h("div", { class: "container cta-grid" },
      h("div", { class: "cta-copy" },
        h("span", { class: "cta-kicker cta-kicker-lime" }, "Vous avez un bien ?"),
        h("h2", { id: "cta-offer-title" }, "Votre bien mérite", h("br"), "la bonne visibilité."),
        h("p", null, "Propriétaire, agence ou promoteur immobilier : présentez votre bien aux personnes qui recherchent un logement, un terrain ou un local au Mali."),
        h("a", { class: "cta-pill", href: "#/publier" }, "Proposer un bien ↗")),
      h("div", { class: "cta-panel" },
        h("span", { class: "cta-spark", "aria-hidden": "true" }, "✦"),
        h("h3", null, "Un accompagnement clair"),
        h("ul", null, POINTS.map((t) => h("li", null, icon("check"), t))))));

  const contact = h("section", { class: "cta-contact", id: "contact", "aria-labelledby": "cta-contact-title" },
    h("div", { class: "container cta-grid" },
      h("div", { class: "cta-copy" },
        h("span", { class: "cta-kicker" }, "Parlons de votre projet"),
        h("h2", { id: "cta-contact-title" }, "Une question ?", h("br"), "Nous sommes à votre écoute."),
        h("p", null, `Contactez l'équipe ${brand()} pour une recherche immobilière, une demande de visite ou la publication d'une annonce.`),
        h("ul", { class: "cta-infos" },
          h("li", null, icon("phone"), h("a", { href: `tel:${CONTACT.phone.replace(/[^+\d]/g, "")}` }, CONTACT.phone)),
          h("li", null, h("span", { class: "cta-glyph", "aria-hidden": "true" }, "✉"), h("a", { href: `mailto:${CONTACT.email}` }, CONTACT.email)),
          h("li", null, icon("pin"), h("span", null, CONTACT.place)))),
      h("div", { class: "cta-card" },
        h("h3", null, "Envoyer un message"),
        h("p", { class: "cta-card-sub" }, "Remplissez ce formulaire pour préparer votre demande."),
        contactForm())));

  return h("div", { class: "cta-wrap" }, offer, contact);
}
