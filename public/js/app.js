// Point d'entrée : routeur à chargement différé (chaque page n'est téléchargée qu'à sa première visite).
import { api, h, loadPlaces, loadTaxonomy, mount, replaceTextIn } from "/js/dom.js";
import { S, app, onSession, refreshSession, refreshUnread } from "/js/core/state.js";
import { currentRoute } from "/js/core/router.js";
import { renderChrome, loadHeader, loadFooter } from "/js/components/chrome.js";
import { startDecorating } from "/js/decorate.js";
import { openConsentPanel } from "/js/components/consent-panel.js";
import { trackPageView } from "/js/core/analytics.js";
import { loadConsentServices } from "/js/core/services.js";
import { showExpiryAlert } from "/js/components/expiry-alert.js";
import "/js/bootstrap-settings.js";
import { brand, brandUpper, setBrand } from "./core/brand.js";
import { captureReferral } from "./core/referral-link.js";
import { createSessionReturn } from "/js/core/session-return.js";
import { onLocaleChange, translateDocument } from "/js/i18n/index.js";

captureReferral(); // lien « /?ref=CODE » d'un apporteur : code gardé jusqu'à l'inscription

document.getElementById("consent-open")?.addEventListener("click", openConsentPanel);
// Lien « Gérer mes choix » des pages rendues par le serveur : /?choix=1 ouvre le panneau puis retire le paramètre de l'adresse.
if (new URLSearchParams(location.search).get("choix") === "1") {
  history.replaceState(null, "", location.pathname + location.hash);
  openConsentPanel();
}

// Chaque route : fichier de la page, fonction à lancer, et façon de lire l'identifiant dans l'adresse.
const dec = (m) => decodeURIComponent(m[1]);
const routes = [
  [/^\/reclamations$/, "complaints", "complaintsPage"],
  [/^\/$/, "home", "homePage"],
  [/^\/annonces$/, "home", "annoncesPage"],
  [/^\/partenaires$/, "partners", "partnersPage"],
  [/^\/annonceurs$/, "annonceurs", "annonceursPage"],
  [/^\/decouvrir$/, "decouvrir", "decouvrirPage"],
  [/^\/alertes$/, "alertes", "alertesPage"],
  [/^\/centre$/, "centre", "centrePage"],
  [/^\/devenir-annonceur$/, "advertiser-apply", "advertiserApplyPage"],
  [/^\/mes-campagnes-publicitaires$/, "campaigns", "campaignsPage"],
  [/^\/premium$/, "premium", "premiumPage"],
  [/^\/visibilite$/, "visibilite", "visibilitePage"],
  [/^\/devenir-premium$/, "devenir-premium", "devenirPremiumPage"],
  [/^\/annonce\/([^/]+)$/, "listing", "listingPage", dec],
  [/^\/comparer$/, "comparer", "comparerPage"],
  [/^\/visite-terrain\/([^/]+)$/, "visite-terrain", "visiteTerrainPage", dec],
  [/^\/publier$/, "publish", "publishPage"],
  [/^\/modifier\/([^/]+)$/, "publish", "editPage", dec],
  [/^\/mes-annonces$/, "account", "minePage"],
  [/^\/transactions$/, "transactions", "transactionsPage"],
  [/^\/localiser\/([^/]+)$/, "localisation", "localisationPage", dec],
  [/^\/carte$/, "localisation", "cartePage"],
  [/^\/favoris$/, "account", "favoritesPage"],
  [/^\/profil$/, "mon-profil", "profilePage"],
  [/^\/connexion$/, "login", "loginPage"],
  [/^\/verification$/, "mfa-login", "mfaLoginPage"],
  [/^\/mot-de-passe-oublie$/, "password-reset", "passwordResetPage"],
  [/^\/annonceur\/([^/]+)$/, "advertiser", "advertiserPage", dec],
  [/^\/mon-profil-public$/, "profile-edit", "profileEditPage"],
  [/^\/confiance$/, "trust", "trustPage"],
  [/^\/agence$/, "agency", "agencyPage"],
  [/^\/paiements$/, "payments", "paymentsPage"],
  [/^\/formules$/, "formules", "formulesPage"],
  [/^\/apporteur$/, "apporteur", "apporteurPage"],
  [/^\/whatsapp$/, "whatsapp", "whatsappPage"],
  [/^\/boite$/, "inbox", "inboxPage"],
  [/^\/messages$/, "messagerie", "messagesPage"],
  [/^\/boite\/([^/]+)$/, "messagerie", "threadPage", dec],
];

let mfaChecked = false; // une seule vérification par chargement : connexion Google ou ticket d'application = page rechargée
let sequence = 0; // numéro de la navigation en cours : une page arrivée trop tard ne doit pas écraser la bonne
let lastRenderedHash = null; // évite de traiter deux fois le même hash pendant le démarrage

// Application Android / PWA : le navigateur ne doit pas restaurer une ancienne position de défilement (l'accueil s'ouvre toujours en haut).
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

async function render(force = false) {
  // Pendant le bootstrap, les données nécessaires au chrome et aux pages sont encore en cours de chargement.
  // Ignorer les hashchange précoces : le rendu unique sera lancé après Promise.all, avec la route la plus récente.
  if (bootstrapping) return;
  const renderedHash = location.hash;
  // Certains navigateurs émettent hashchange au démarrage après le rendu du bootstrap.
  // Le même hash ne doit pas remonter le chrome et la page une seconde fois.
  if (!force && renderedHash === lastRenderedHash) return;
  lastRenderedHash = renderedHash;
  const { path } = currentRoute();
  // Ancienne URL de compte : redirection sans entrée d’historique vers le profil canonique.
  if (path === "/profil-legacy") {
    const suffix = location.hash.slice("#/profil-legacy".length);
    history.replaceState(history.state, "", `${location.pathname}${location.search}#/profil${suffix}`);
    return render();
  }
  if (!bootstrapping) renderChrome();
  trackPageView(path, (pagePath) => api("/e", { method: "POST", body: { pagePath } })); // seulement avec l'accord « Statistiques »
  // La messagerie couvre tout l'écran dès le clic, et reste affichée d'une discussion à l'autre : l'en-tête ne réapparaît pas entre deux.
  const messaging = !!S.user && (path === "/messages" || /^\/boite\/./.test(path));
  document.body.classList.toggle("wa-open", messaging);
  document.body.classList.remove("in-listing");
  const mine = ++sequence;
  if (!S.user && !mfaChecked && path !== "/verification") { // session « en attente » du code MFA : on le demande avant tout
    mfaChecked = true;
    const state = await api("/mfa/pending").catch(() => ({ pending: false }));
    if (mine !== sequence) return;
    if (state.pending) { location.hash = `#/verification?next=${encodeURIComponent(path)}`; return; }
  }
  const hit = routes.map(([re, file, name, arg]) => [re.exec(path), file, name, arg]).find(([m]) => m);
  document.body.classList.add("page-loading"); // pied de page masqué pendant le chargement (sinon il apparaît sous un écran vide)
  if (!messaging) mount(app, h("div", { class: "skeleton" }));
  else if (!app.querySelector(":scope > .wa")) mount(app, h("div", { class: "wa" }, h("div", { class: "skeleton" })));
  window.scrollTo(0, 0); // dès le chargement : sinon l'écran reste en bas jusqu'à la fin du rendu de la page
  try {
    if (hit) {
      const mod = await import(`/js/pages/${hit[1]}.js`);
      if (mine !== sequence) return; // l'utilisateur est déjà ailleurs
      await mod[hit[2]](hit[3] ? hit[3](hit[0]) : undefined);
    }
    else mount(app, h("div", { class: "card empty" }, h("h1", { class: "title" }, "Page introuvable"), h("p", null, h("a", { href: "#/" }, "Retour à l'accueil"))));
  } catch (error) {
    if (error?.stale || mine !== sequence) return; // l'utilisateur a changé de page entre-temps
    // Fichier de la page absent de l'appareil et réseau coupé : message clair au lieu de l'erreur technique du navigateur.
    const offline = !navigator.onLine || /dynamically imported module|importing a module script/i.test(error?.message ?? "");
    const message = offline ? "Pas de connexion. Réessayez dans un instant." : error instanceof Error ? error.message : "Erreur.";
    document.body.classList.remove("wa-open"); // le message d'erreur remplace la messagerie : la page doit pouvoir défiler
    mount(app, h("div", { class: "card pad" }, h("p", null, message), h("p", null, h("a", { href: "#/" }, "Retour à l'accueil"))));
  }
  document.body.classList.remove("page-loading");
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  refreshUnread(); // le compteur de la boîte se met à jour à chaque page
}

// Suivi d'erreurs côté navigateur : message et lieu seulement (ni adresse IP, ni contenu de page, ni données du compte).
let reported = 0;
function report(message, source) {
  if (reported++ >= 5) return; // au plus 5 par page vue
  api("/client-error", { method: "POST", body: { message: String(message).slice(0, 300), source: String(source ?? "").slice(0, 200), page: location.hash.slice(0, 80) } }).catch(() => undefined);
}
window.addEventListener("error", (e) => report(e.message, `${e.filename}:${e.lineno}`));
window.addEventListener("unhandledrejection", (e) => report(e.reason?.message ?? e.reason, "promesse"));

// Hors connexion léger : le site garde ses fichiers et les dernières annonces vues (voir /sw.js).
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
loadFooter(); // le pied de page conserve son cache local pendant le chargement
window.addEventListener("online", () => { if (!bootstrapping) renderChrome(); refreshUnread(); });
window.addEventListener("offline", () => { if (!bootstrapping) renderChrome(); });

document.getElementById("year").textContent = String(new Date().getFullYear());

// Nom de la plateforme défini dans Owner Control : déjà écrit par le serveur dans la page ; on rattrape ici une page gardée hors ligne.
api("/platform-settings").then((s) => {
  if (!s?.platformName) return;
  const before = brand();
  setBrand(s.platformName);
  if (before === s.platformName) return;
  document.title = document.title.split(before).join(s.platformName);
  const logo = document.querySelector(".brand-logo");
  if (logo) logo.alt = s.platformName;
  const word = document.querySelector(".logo-word");
  if (word) { // logo du pied de page : nom en majuscules, dernier mot en doré
    const words = brandUpper().split(" "), last = words.length > 1 ? words.pop() : "";
    const gold = Object.assign(document.createElement("span"), { className: "logo-gold", textContent: last });
    const small = word.querySelector("small");
    word.replaceChildren(words.join(" ") + (last ? " " : ""), ...(last ? [gold] : []), ...(small ? [small] : []));
  }
  const foot = document.querySelector(".foot-copy");
  if (foot) replaceTextIn(foot, before, s.platformName); // texte seulement : le nom vient d'un réglage modifiable
}).catch(() => undefined);

startDecorating();
translateDocument(document.body); // textes statiques de index.html (pied de page, etc.) dans la langue mémorisée

// Changement de langue : traduction sur place. Ne pas appeler render() ici :
// cela remonte l'en-tête, remplace le sélecteur et relance le chargement de la page.
onLocaleChange(() => {
  translateDocument(document.body);
});

// Recherche rapide du header modernisé
document.getElementById("quickSearch")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = document.getElementById("quickSearchInput")?.value.trim();
  if (q) location.hash = "#/annonces?q=" + encodeURIComponent(q);
});
 // icônes devant les libellés (voir decorate.js)
// Fenêtre « Gestion de vos annonces » : à chaque connexion (et au chargement d'une session déjà ouverte), tant que des annonces sont à traiter.
let bootstrapping = true;
onSession(() => { if (!bootstrapping) renderChrome(); showExpiryAlert(); });
window.addEventListener("hashchange", render);
window.addEventListener("ika:route-replaced", () => { lastRenderedHash = location.hash; }); // adresse corrigée par la page déjà affichée
// Mémoire de 30 secondes : si l'utilisateur quitte le site plus de 30 s, il retrouve l'accueil en haut ; sinon il reprend où il était.
const checkSessionOnReturn = createSessionReturn({ S, api, refreshSession, currentRoute, rerender: () => render(true), go: (to) => { location.hash = `#${to}`; } });
window.addEventListener("focus", checkSessionOnReturn);
window.addEventListener("pageshow", (e) => { if (e.persisted) checkSessionOnReturn(); }); // retour arrière : page gardée en mémoire
const MEMORY_MS = 30_000;
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  checkSessionOnReturn();
  const away = hiddenAt ? Date.now() - hiddenAt : 0;
  hiddenAt = 0;
  if (away <= MEMORY_MS) return;
  if (currentRoute().path !== "/") location.hash = "#/"; else window.scrollTo(0, 0);
});
// Les listes de quartiers, de pays, de langues et de catégories sont lues avant le premier affichage
// (les formulaires et filtres en dépendent).
Promise.all([loadHeader(), loadPlaces(), loadTaxonomy(), refreshSession().then(refreshUnread).catch(() => undefined), loadConsentServices()])
  .finally(() => { bootstrapping = false; render(); })
  .then(() => showExpiryAlert()).catch(() => undefined);
