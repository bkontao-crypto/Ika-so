import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

// Garde-fous de l'en-tête du site.
// Deux régressions vécues : le bouton « Connexion » restait affiché sur l'écran de
// connexion (où il ne mène nulle part), et l'en-tête débordait parce que trop
// d'onglets y étaient empilés avec un logo de largeur fixe.

test("l'écran de connexion n'affiche plus de bouton « Connexion » dans sa barre", async () => {
  const js = await read("../public/js/pages/login.js");
  assert.doesNotMatch(js, /ika-auth-login-link/, "le lien de connexion doit être retiré de la barre");
  // Le passage connexion / inscription reste possible par les onglets de la carte.
  assert.match(js, /tab\("login", "Connexion"/);
  assert.match(js, /tab\("register", "Inscription"/);
});

test("le menu de l'écran de connexion ne renvoie plus vers la page où l'on est", async () => {
  const js = await read("../public/js/pages/login.js");
  const menu = js.slice(js.indexOf("ika-auth-main-menu"), js.indexOf("const hero ="));
  assert.ok(menu.length > 0, "menu principal introuvable");
  assert.doesNotMatch(menu, /href: "#\/connexion"/, "« Connexion / Inscription » n'a pas sa place dans le menu de connexion");
  // Les onglets secondaires du site y sont, eux.
  for (const href of ["#/decouvrir", "#/annonceurs", "#/partenaires", "#/carte"]) {
    assert.ok(menu.includes(`href: "${href}"`), `entrée de menu manquante : ${href}`);
  }
});

test("les onglets adaptatifs restent dans la barre tant qu'ils tiennent, puis passent dans le menu", async () => {
  const js = await read("../public/js/components/chrome.js");
  assert.match(js, /SECONDARY_HREFS\s*=\s*new Set\(\[[^\]]*"#\/decouvrir"[^\]]*"#\/annonceurs"[^\]]*"#\/partenaires"/);
  // La barre monte TOUS les onglets, puis fitHeaderNav() retire ceux qui ne tiennent pas.
  assert.match(js, /getElementById\("nav-desktop"\),\s*navItems\(\)\.map/);
  assert.doesNotMatch(js, /primaryNav/);
  assert.match(js, /function fitHeaderNav\(\)/);
  assert.match(js, /classList\.add\("is-overflow"\)/);
  // Le dernier onglet part le premier.
  assert.match(js, /\[\.\.\.adaptive\]\.reverse\(\)/);
  // Le tiroir ne répète pas un onglet encore visible dans la barre.
  assert.match(js, /const nav = navItems\(\)\.filter\(\(item\) => !isSecondary\(item\) \|\| overflowHrefs\.has\(item\.href\)\);/);
  // Le recalcul suit le redimensionnement de la fenêtre sans observer le nœud qu'il modifie.
  assert.match(js, /addEventListener\("resize", scheduleNavFit, \{ passive: true \}\)/);
  assert.doesNotMatch(js, /new ResizeObserver\(scheduleNavFit\)/);
  assert.doesNotMatch(js, /navObserver\.observe\(navEl\)/);
  const css = await read("../public/css/header-responsive.css");
  assert.match(css, /\.nav-link\.is-overflow\s*\{\s*display:\s*none\s*!important/);
  assert.match(css, /\.site-header \.main-nav \.nav-link\s*\{[^}]*flex:\s*none/);
  // Avant de retirer un onglet, on essaie la version compacte (sans icônes).
  assert.match(js, /classList\.add\("is-compact"\)/);
  assert.match(css, /\.main-nav\.is-compact \.nav-link svg\.ic\s*\{\s*display:\s*none/);
});

test("le menu à 3 barres reste accessible sur grand écran", async () => {
  const css = await read("../public/css/refonte.css");
  assert.match(css, /\.site-header \.rx-menu-btn\s*\{\s*display:\s*grid;\s*\}/);
});

test("le logo de l'en-tête n'a plus de largeur fixe et ne pousse plus les actions hors écran", async () => {
  const css = await read("../public/css/header-responsive.css");
  assert.match(css, /\.site-header \.brand-logo\s*\{[^}]*width:\s*auto/);
  assert.match(css, /\.site-header \.brand-logo\s*\{[^}]*height:\s*44px/);
  assert.match(css, /\.site-header \.header-actions\s*\{[^}]*flex:\s*0 0 auto/);
  // Paliers de réduction du logo.
  assert.match(css, /@media \(max-width: 720px\)[\s\S]*?\.site-header \.brand-logo\s*\{\s*height:\s*34px/);
  assert.match(css, /@media \(max-width: 400px\)[\s\S]*?\.site-header \.brand-logo\s*\{\s*height:\s*30px/);
});

test("header-responsive.css est chargé en dernier, après components.css", async () => {
  const html = await read("../public/index.html");
  const links = [...html.matchAll(/<link rel="stylesheet" href="\/css\/([^"]+)">/g)].map((m) => m[1]);
  assert.equal(links.at(-1), "header-responsive.css");
  assert.ok(links.indexOf("header-responsive.css") > links.indexOf("components.css"));
});

test("la marque de l'écran de connexion ne chevauche plus les actions", async () => {
  const css = await read("../public/css/ika-auth.css");
  assert.match(css, /\.ika-auth-top-left\s*\{[^}]*flex:\s*1 1 auto[^}]*overflow:\s*hidden/);
  assert.match(css, /\.ika-auth-top-actions\s*\{[^}]*flex:\s*0 0 auto/);
  assert.match(css, /\.ika-auth-brand-text strong\s*\{[^}]*text-overflow:\s*ellipsis/);
  // Sous 400 px le slogan disparaît au lieu de déborder.
  assert.match(css, /@media \(max-width: 400px\)[\s\S]*?\.ika-auth-brand-text small\s*\{\s*display:\s*none/);
  // Le menu long reste défilable.
  assert.match(css, /\.ika-auth-main-menu\s*\{[^}]*overflow-y:\s*auto/);
});

test("le rendu initial de l'en-tête est regroupé pour éviter les clignotements", async () => {
  const app = await read("../public/js/app.js");
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(app, /let bootstrapping = true;/);
  assert.match(app, /if \(!bootstrapping\) renderChrome\(\);/);
  assert.match(app, /online", \(\) => \{ if \(!bootstrapping\) renderChrome\(\); refreshUnread\(\); \}\)/);
  assert.match(app, /offline", \(\) => \{ if \(!bootstrapping\) renderChrome\(\); \}\)/);
  assert.match(app, /onSession\(\(\) => \{ if \(!bootstrapping\) renderChrome\(\); showExpiryAlert\(\); \}\);/);
  assert.match(app, /Promise\.all\(\[loadHeader\(\), loadPlaces\(\),/);
  assert.match(app, /\.finally\(\(\) => \{ bootstrapping = false; render\(\); \}\)/);
  const loadHeader = chrome.slice(chrome.indexOf("export async function loadHeader()"), chrome.indexOf("// Icônes absentes"));
  assert.ok(loadHeader.length > 0, "fonction loadHeader introuvable");
  assert.doesNotMatch(loadHeader, /renderChrome\(\)/, "loadHeader ne doit pas reconstruire l'en-tête en parallèle du rendu initial");
});
