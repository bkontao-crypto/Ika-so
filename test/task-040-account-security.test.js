import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("le compte possède un seul profil actif et redirige l'ancienne URL", async () => {
  const [app, profile, account] = await Promise.all([
    source("../public/js/app.js"),
    source("../public/js/pages/mon-profil.js"),
    source("../public/js/pages/account.js"),
  ]);
  assert.match(app, /"mon-profil", "profilePage"/);
  assert.doesNotMatch(app, /"compte-unifie"/);
  assert.match(app, /path === "\/profil-legacy"/);
  assert.match(app, /history\.replaceState\(history\.state,[\s\S]*#\/profil/);
  assert.match(profile, /accountSettings\(reload, \{ embedded: true \}\)/);
  assert.equal((profile.match(/setting\("Consentement analytique"/g) ?? []).length, 1);
  assert.match(account, /const stats = embedded \? null : await api\("\/me\/analytics-consent"\)/);
});

test("les réglages du profil canonique gardent notifications et MFA personnelle", async () => {
  const [profile, account, app] = await Promise.all([
    source("../public/js/pages/mon-profil.js"),
    source("../public/js/pages/account.js"),
    source("../public/js/app.js"),
  ]);
  assert.match(profile, /accountSettings\(reload, \{ embedded: true \}\)/);
  assert.match(account, /api\("\/me\/notify-prefs"\)/);
  assert.match(account, /mfaSecurityCard\(\)/);
  assert.match(app, /"mfa-login", "mfaLoginPage"/);
});

test("les liens d'aide pointent vers la vraie page Guides, jamais vers une route SPA absente", async () => {
  const [centre, standard, routes] = await Promise.all([
    source("../public/js/pages/centre.js"),
    source("../public/js/pages/centre-standard.js"),
    source("../server/routes/seo.js"),
  ]);
  assert.doesNotMatch(centre, /#\/aide/);
  assert.doesNotMatch(standard, /#\/aide/);
  assert.match(centre, /href: "\/guides"/);
  assert.match(standard, /href: "\/guides"/);
  assert.match(routes, /router\.get\("\/guides"/);
});

test("le module de compte historique reste orphelin et n'est pas monté par le routeur", async () => {
  const app = await source("../public/js/app.js");
  assert.doesNotMatch(app, /compte-unifie/);
  assert.match(app, /path === "\/profil-legacy"/);
});


test("le résumé du compte sépare état, équipe et formule et met Owner Center en bouton principal", async () => {
  const [account, styles] = await Promise.all([
    source("../public/js/pages/account.js"),
    source("../public/css/profil-onglets.css"),
  ]);
  assert.match(account, /class: "btn btn-primary acc-owner-cta", href: "\/owner"/);
  assert.match(account, /class: "acc-detail-label"\s*\}, "État"/);
  assert.match(account, /class: "acc-detail-label"\s*\}, "Équipe"/);
  assert.match(account, /class: "acc-detail-label"\s*\}, "Compte"/);
  assert.match(account, /SUPERADMIN: "Superadmin"/);
  assert.match(account, /Premium actif/);
  assert.doesNotMatch(account, /Équipe : \\?\$\\?\{m\.staffRole\}/);
  assert.match(styles, /\.acc-state-active[^{]*\{/);
  assert.match(styles, /\.acc-owner-cta[^{]*\{/);
});
