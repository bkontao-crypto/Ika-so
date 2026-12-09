// Vérification réelle du bilingue dans un navigateur Chromium.
// Parcours : accueil FR -> bascule EN -> rechargement -> navigation -> retour FR.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.argv[2] ?? "http://localhost:4173";
const OUT = "/workspace/work/shots";
mkdirSync(OUT, { recursive: true });

const ROUTES = [
  ["/", "accueil"],
  ["/annonceurs", "annonceurs"],
  ["/connexion", "connexion"],
  ["/inscription", "inscription"],
  ["/compte", "compte"],
  ["/centre", "centre"],
  ["/alertes", "alertes"],
  ["/messages", "messages"],
  ["/favoris", "favoris"],
  ["/devenir-premium", "premium"],
  ["/admin", "admin"],
];

// Mots français qui ne doivent jamais apparaître dans une interface anglaise.
const FRENCH_MARKERS = [
  "Annonces", "Rechercher", "Connexion", "Inscription", "Tableau de bord",
  "Propriétaire", "Agence immobilière", "Mes annonces", "Déconnexion",
  "Mot de passe", "Publier", "Favoris", "Paramètres", "Aide", "Chargement",
  "Aucun", "Enregistrer", "Supprimer", "Modifier", "Envoyer", "Retour",
  "Accueil", "Acheter", "Louer", "Vendre", "Terrain", "Maison", "Appartement",
];

const report = { steps: [], errors: [], frenchLeft: {}, shots: [] };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });

const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(String(e.message)));
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

async function shot(name) {
  const file = `${OUT}/${name}.png`;
  await page.screenshot({ path: file, fullPage: false });
  report.shots.push(file);
}

async function visibleText() {
  return page.evaluate(() => document.body.innerText);
}

async function scanFrench(label) {
  const text = await visibleText();
  const found = FRENCH_MARKERS.filter((w) => new RegExp(`\\b${w}\\b`).test(text));
  if (found.length) report.frenchLeft[label] = found;
  return found;
}

async function setLang(code) {
  // Le sélecteur est un bouton qui ouvre un menu ; on clique l'option demandée.
  const trigger = page.locator("[data-lang-trigger], .ika-lang-btn, [aria-label*='langue' i], [aria-label*='language' i]").first();
  if (await trigger.count()) {
    await trigger.click();
    const option = page.locator(`[data-lang-option="${code}"], [data-lang="${code}"]`).first();
    if (await option.count()) { await option.click(); return true; }
  }
  // Repli : appel direct du moteur, comme le ferait le menu.
  await page.evaluate((c) => window.IKA_I18N?.setLang(c), code);
  return false;
}

try {
  // 1. Accueil en français (langue par défaut).
  await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const frHome = await visibleText();
  report.steps.push({ step: "accueil FR", ok: /Accueil|Annonces|Rechercher/.test(frHome) });
  await shot("01-accueil-fr");

  // 2. Bascule en anglais.
  const clicked = await setLang("en");
  await page.waitForTimeout(700);
  const enHome = await visibleText();
  report.steps.push({ step: "bascule EN", ok: enHome !== frHome, viaMenu: clicked });
  await shot("02-accueil-en");
  await scanFrench("accueil EN");

  // 3. Persistance après rechargement.
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const afterReload = await visibleText();
  report.steps.push({ step: "persistance après rechargement", ok: afterReload === enHome });
  await shot("03-accueil-en-reload");

  // 4. Navigation dans plusieurs écrans en anglais.
  for (const [route, name] of ROUTES) {
    await page.goto(`${BASE}/#${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await scanFrench(`${name} EN`);
    await shot(`en-${name}`);
  }

  // 5. Retour au français.
  await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await setLang("fr");
  await page.waitForTimeout(600);
  const backFr = await visibleText();
  report.steps.push({ step: "retour FR", ok: /Accueil|Annonces|Rechercher/.test(backFr) });
  await shot("04-retour-fr");

  // 6. Mobile.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/#/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await setLang("en");
  await page.waitForTimeout(600);
  await shot("05-mobile-en");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  report.steps.push({ step: "mobile EN sans débordement", ok: !overflow });

  report.errors = consoleErrors;
} catch (error) {
  report.errors.push(`fatal: ${error.message}`);
} finally {
  await browser.close();
}

writeFileSync("/workspace/work/i18n-browser-report.json", JSON.stringify(report, null, 1));
console.log(JSON.stringify({
  steps: report.steps,
  frenchLeft: report.frenchLeft,
  errors: report.errors.slice(0, 10),
  shots: report.shots.length,
}, null, 1));
