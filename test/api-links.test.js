// Garde-fou : chaque appel api("/…") écrit dans le front (public/js) doit correspondre à une route réelle du serveur (méthode + chemin).
// Détecte un écran branché sur une route supprimée ou mal orthographiée ; ne contrôle pas le contenu des réponses.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const routes = [...fs.readFileSync(path.join(root, "server/routes/index.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), m[2]]);
// Routes MFA : fichier à part, monté sous /api/mfa (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/mfa.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `/mfa${m[2]}`]));
// Routes de la boîte WhatsApp : fichier à part, monté sous /api/whatsapp (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/whatsapp-inbox.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `/whatsapp${m[2]}`]));
// Routes du formulaire de contact du bas de page : fichier à part, monté sous /api/contact (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/contact.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `/contact${m[2] === "/" ? "" : m[2]}`]));
// Routes du planning des visites : fichier à part, monté sous /api/me/visits (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/visits.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `/me/visits${m[2] === "/" ? "" : m[2]}`]));
// Routes des expirations d'annonces : fichier à part, monté sous /api (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/expirations.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), m[2]]));
// Routes du journal financier (lecture seule) : fichier à part, monté sous /api/staff/economy/journal (server/app.js).
routes.push(...[...fs.readFileSync(path.join(root, "server/routes/economy-journal.js"), "utf8").matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `/staff/economy/journal${m[2] === "/" ? "" : m[2]}`]));
// Routes des portefeuilles (lecture seule, TASK-012) : fichier à part, deux routeurs montés dans server/app.js sous /api/me/wallet
// et /api/staff/economy/wallets. Le fichier est lu pour vérifier qu'il existe encore et ne contient que des routes de lecture.
const walletRoutes = fs.readFileSync(path.join(root, "server/routes/economy-wallets.js"), "utf8");
assert.doesNotMatch(walletRoutes, /router\.(post|put|delete|patch)\(/, "les routes des portefeuilles restent en lecture seule");
routes.push(["GET", "/me/wallet"], ["GET", "/staff/economy/wallets"], ["GET", "/staff/economy/wallets/:partnerId"]);
// Routes des retraits (TASK-014) : un seul fichier, deux routeurs montés dans server/app.js sous /api/me/payouts (apporteur) et
// /api/staff/economy/payouts (équipe). Le fichier est découpé au second routeur pour ne pas mélanger les deux préfixes.
const payoutSource = fs.readFileSync(path.join(root, "server/routes/economy-payouts.js"), "utf8");
const [payoutMe, payoutStaff] = payoutSource.split("export function buildStaffPayoutRoutes");
const payoutRoutes = (source, prefix) => [...source.matchAll(/router\.(get|post|put|delete|patch)\(\s*"([^"]+)"/g)].map((m) => [m[1].toUpperCase(), `${prefix}${m[2] === "/" ? "" : m[2]}`]);
routes.push(...payoutRoutes(payoutMe, "/me/payouts"), ...payoutRoutes(payoutStaff, "/staff/economy/payouts"));
// Routes des dossiers de transactions (TASK-015) : routeur participant et routeur staff montés sous /api/me/transactions
// et /api/staff/transactions. Les deux espaces gardent des préfixes et permissions distincts.
const transactionSource = fs.readFileSync(path.join(root, "server/routes/transactions.js"), "utf8");
const [transactionMe, transactionStaff] = transactionSource.split("export function buildStaffTransactionRoutes");
routes.push(...payoutRoutes(transactionMe, "/me/transactions"), ...payoutRoutes(transactionStaff, "/staff/transactions"));
// Contacts centralisés : fichier à part, monté sous /api/contact-central (server/app.js).
routes.push(...payoutRoutes(fs.readFileSync(path.join(root, "server/routes/contact-central.js"), "utf8"), "/contact-central"));
// Visites de vérification sur place : fichier à part, monté sous /api (server/app.js).
routes.push(...payoutRoutes(fs.readFileSync(path.join(root, "server/routes/inspections.js"), "utf8"), ""));
const seg = (p) => p.split("/").filter(Boolean);
const exists = (method, p) => routes.some(([rm, rp]) => rm === method && seg(rp).length === seg(p).length && seg(rp).every((s, i) => s.startsWith(":") || seg(p)[i].startsWith(":") || s === seg(p)[i]));

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) return /vendor|downloads/.test(p) ? [] : files(p);
    return p.endsWith(".js") ? [p] : [];
  });
}

test("tous les appels api() du front ont une route serveur", () => {
  const missing = [];
  let checked = 0;
  for (const f of files(path.join(root, "public/js"))) {
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/\bapi\(\s*([`"'])([^`"']+?)\1\s*(,\s*\{[^)]{0,300})?/g)) {
      let p = m[2];
      const open = p.indexOf("${");
      if (open !== -1 && !p.slice(open).includes("}")) p = p.slice(0, open);
      p = p.replace(/\$\{[^}]*\}/g, ":p").split("?")[0];
      if (!p.startsWith("/")) continue;
      const method = (/method:\s*"(\w+)"/.exec(m[3] ?? "")?.[1] ?? "GET").toUpperCase();
      checked++;
      if (!exists(method, p)) missing.push(`${method} ${p} (${path.relative(root, f)})`);
    }
  }
  assert.ok(checked > 200, `trop peu d'appels analysés (${checked})`);
  assert.deepEqual([...new Set(missing)], []);
});
