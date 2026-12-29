import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("les pages publiques et Owner conservent un viewport mobile et un accès direct au contenu", async () => {
  const [index, owner, refonte, ownerMain] = await Promise.all([
    read("../public/index.html"),
    read("../public/owner.html"),
    read("../public/css/refonte.css"),
    read("../public/js/owner/main.js"),
  ]);
  assert.match(index, /<html lang="fr"/);
  assert.match(index, /name="viewport" content="width=device-width, initial-scale=1/);
  assert.match(index, /<a class="sr-only" href="#app">/);
  assert.match(refonte, /a\.sr-only:focus\s*\{/);
  assert.match(owner, /name="viewport" content="width=device-width, initial-scale=1/);
  assert.match(owner, /<a class="skip-link" href="#content">Aller au contenu principal<\/a>/);
  assert.match(ownerMain, /id: "content", tabindex: "-1"/);
});

test("le centre Owner expose un lien d'évitement visible au clavier et des styles de focus", async () => {
  const [html, css, main] = await Promise.all([
    read("../public/owner.html"),
    read("../public/css/owner.css"),
    read("../public/js/owner/main.js"),
  ]);
  assert.match(html, /class="skip-link" href="#content"/);
  assert.match(css, /\.skip-link:focus-visible\s*\{/);
  assert.match(css, /:focus-visible\s*\{/);
  assert.match(css, /prefers-reduced-motion\s*:\s*reduce/);
  assert.match(main, /h\("main", null, top, content\)/);
});

test("le menu Owner mobile est annoncé, masqué quand fermé et utilisable au clavier", async () => {
  const [main, css] = await Promise.all([
    read("../public/js/owner/main.js"),
    read("../public/css/owner.css"),
  ]);
  assert.match(main, /id: "owner-navigation"/);
  assert.match(main, /"aria-controls": "owner-navigation"/);
  assert.match(main, /"aria-expanded": "false"/);
  assert.match(main, /side\.inert = true/);
  assert.match(main, /side\.setAttribute\("aria-hidden", "true"\)/);
  assert.match(main, /side\.setAttribute\("role", "dialog"\)/);
  assert.match(main, /side\.setAttribute\("aria-modal", "true"\)/);
  assert.match(main, /mainArea\.inert = true/);
  assert.match(main, /mainArea\.inert = false/);
  assert.match(main, /event\.key === "Escape"/);
  assert.match(main, /event\.key !== "Tab"/);
  assert.match(main, /first\.focus\(\)/);
  assert.match(main, /last\.focus\(\)/);
  assert.match(css, /@media\(max-width:900px\)/);
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /@media\s*\(max-width:520px\)/);
});

test("les commandes iconographiques publiques ont des noms accessibles", async () => {
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(chrome, /id: "themeToggle", "aria-label": "Mode clair \/ sombre"/);
  assert.match(chrome, /class: "profile", "aria-label": "Mon compte"/);
  assert.match(chrome, /"aria-label": n \? `Messages,/); // bouton flottant, seule icône de messagerie
});

test("les onglets et menus du profil conservent les rôles ARIA et le clavier", async () => {
  const [tabs, css] = await Promise.all([
    read("../public/js/components/profile-tabs.js"),
    read("../public/css/profil-onglets.css"),
  ]);
  assert.match(tabs, /role: "tablist", "aria-label": "Sections du profil"/);
  assert.match(tabs, /role: "tab",[\s\S]*"aria-selected"/);
  assert.match(tabs, /role: "menu"/);
  assert.match(tabs, /e\.key === "Escape"/);
  assert.match(tabs, /e\.key !== "ArrowDown" && e\.key !== "ArrowUp"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media \(max-width: 640px\)/);
});

test("les destinations sensibles ajoutées dans les lots 1 à 6 restent canoniques", async () => {
  const [ownerMain, app, profile, account] = await Promise.all([
    read("../public/js/owner/main.js"),
    read("../public/js/app.js"),
    read("../public/js/pages/mon-profil.js"),
    read("../public/js/pages/account.js"),
  ]);
  const nav = /const NAV = \[([\s\S]*?)\n\];/.exec(ownerMain)?.[1] ?? "";
  assert.match(nav, /\["activity", "pulse", "Activité & audit"/);
  assert.doesNotMatch(nav, /\["audit",/);
  assert.match(ownerMain, /audit: \(c\) => activityView\(c, \{ preset: "audit" \}\)/);
  assert.match(app, /"mon-profil", "profilePage"/);
  assert.match(profile, /accountSettings\(reload, \{ embedded: true \}\)/);
  assert.match(account, /api\("\/me\/notify-prefs"\)/);
});
