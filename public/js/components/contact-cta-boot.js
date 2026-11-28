// Ajoute le bloc « Proposer un bien » + formulaire de contact en bas de l'Accueil, des Annonces, de la Carte et des Annonceurs.
// Branché ici plutôt que dans app.js : app.js fait partie du cache hors connexion, dont la version est une empreinte de ses fichiers
// (« npm run stamp-sw:check » du CI échoue si on les change sans relancer « npm run stamp-sw »).
// Même principe que bootstrap-settings.js : on observe le rendu du routeur au lieu de le modifier.
import { currentRoute } from "/js/core/router.js";
import { contactCta } from "/js/components/contact-cta.js";

const PATHS = new Set(["/", "/annonces", "/carte", "/annonceurs"]);

function ensure() {
  const root = document.getElementById("app");
  if (!root || document.body.classList.contains("page-loading")) return; // page encore en chargement : on attend la fin
  if (!PATHS.has(currentRoute().path)) return;
  if (!root.children.length || root.querySelector(":scope > .cta-wrap")) return;
  root.append(contactCta());
}

function start() {
  new MutationObserver(ensure).observe(document.body, { attributes: true, attributeFilter: ["class"] }); // fin du chargement d'une page
  const root = document.getElementById("app");
  if (root) new MutationObserver(ensure).observe(root, { childList: true }); // page redéssinée sans nouveau chargement
  ensure();
}

if (typeof window !== "undefined" && typeof MutationObserver !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
}
