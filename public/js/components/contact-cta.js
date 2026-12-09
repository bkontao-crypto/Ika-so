// Bas de page commun à l'Accueil, aux Annonces, à la Carte et aux Annonceurs :
// invitation à proposer un bien, puis formulaire de contact.
// Le message est envoyé au serveur (POST /api/contact) : enregistré pour l'équipe, avec e-mail d'alerte si configuré.
import { api, h } from "/js/dom.js";
import { icon } from "/js/icons.js";
import { brand } from "../core/brand.js";

// Coordonnées affichées : le téléphone et l'e-mail sont lus dans Owner Center > Personnalisation du site > « Identité & contact »
// (GET /api/platform-settings). Une coordonnée non renseignée n'est pas affichée : jamais de numéro ou d'adresse factice.
// La localisation n'a pas encore de réglage dans l'administration : texte fixe.
const PLACE = "Bamako, Mali";
const NEEDS = ["Je cherche un bien", "Je veux vendre un bien", "Je veux louer un bien", "Je suis une agence ou un démarcheur", "Autre demande"];
const POINTS = [
  "Présentation claire des caractéristiques du bien",
  "Photos, prix et localisation",
  "Mise en relation avec les personnes intéressées",
  "Accompagnement pour organiser une visite",
];
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

let platformPromise = null;
/** Réglages publics, lus une seule fois par chargement du site ; un échec n'est pas gardé (nouvel essai à l'affichage suivant). */
const loadPlatform = () => (platformPromise ??= api("/platform-settings").catch(() => { platformPromise = null; return null; }));

/** Numéro malien à 8 chiffres écrit par paires (+223 70 76 84 94) ; tout autre format est affiché tel que saisi. */
const prettyPhone = (value) => {
  const m = /^\+223(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value.replace(/[\s.-]/g, ""));
  return m ? `+223 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : value;
};

/** Liste des coordonnées : se remplit dès que les réglages publics sont arrivés ; sans réponse, seule la localisation reste. */
function contactInfos() {
  const list = h("ul", { class: "cta-infos" });
  const draw = (platform) => {
    const phone = String(platform?.contactPhone ?? "").trim();
    const email = String(platform?.contactEmail ?? "").trim();
    const dial = phone.replace(/[^+\d]/g, "");
    list.replaceChildren(...[
      phone && dial ? h("li", null, icon("phone"), h("a", { href: `tel:${dial}` }, prettyPhone(phone))) : null,
      email ? h("li", null, h("span", { class: "cta-glyph", "aria-hidden": "true" }, "✉"), EMAIL.test(email) ? h("a", { href: `mailto:${email}` }, email) : h("span", null, email)) : null,
      h("li", null, icon("pin"), h("span", null, PLACE)),
    ].filter(Boolean));
  };
  loadPlatform().then(draw);
  return list;
}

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
  // Champ piège invisible : un robot le remplit, une personne ne le voit pas.
  const trap = h("input", { name: "website", tabindex: "-1", autocomplete: "off", "aria-hidden": "true", style: { position: "absolute", left: "-9999px", height: "0", opacity: "0" } });
  const status = h("p", { class: "cta-status", role: "status", "aria-live": "polite" });
  const send = h("button", { class: "cta-submit", type: "submit" }, "Envoyer mon message ↗");
  const label = (text, id, control) => h("div", { class: "cta-field" }, h("label", { for: id }, text), control);

  const form = h("form", { class: "cta-form", novalidate: true },
    h("div", { class: "cta-row" }, label("Votre nom", "cta-name", name), label("Téléphone", "cta-phone", phone)),
    label("Votre besoin", "cta-need", need),
    label("Votre message", "cta-message", message),
    trap, send, status);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!name.value.trim() || !phone.value.trim() || !message.value.trim()) { status.textContent = "Indiquez votre nom, votre téléphone et votre message."; return; }
    send.disabled = true; status.textContent = "Envoi…";
    try {
      await api("/contact", { method: "POST", body: { name: name.value, phone: phone.value, need: need.value, message: message.value, website: trap.value } });
      form.replaceChildren(h("p", { class: "cta-status", role: "status" }, `Merci, votre message a bien été envoyé. L'équipe ${brand()} vous répondra rapidement.`));
    } catch (error) {
      status.textContent = error.message || "Envoi impossible. Réessayez.";
      send.disabled = false;
    }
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
        contactInfos()),
      h("div", { class: "cta-card" },
        h("h3", null, "Envoyer un message"),
        h("p", { class: "cta-card-sub" }, "Remplissez ce formulaire pour préparer votre demande."),
        contactForm())));

  return h("div", { class: "cta-wrap" }, offer, contact);
}
