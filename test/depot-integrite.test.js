// Garde-fou du dépôt. Il vise les pannes déjà vues : conflit mal résolu dans l'éditeur GitHub (il reste les noms de branches dans le code,
// parfois sans erreur de syntaxe : « feature/x » se lit comme une division et le serveur tombe au démarrage), et deux branches
// qui prennent le même numéro de migration.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const SKIP = new Set(["node_modules", ".git", "downloads", "vendor", "backups", "build", ".gradle"]);
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
  SKIP.has(f.name) ? [] : f.isDirectory() ? walk(path.join(dir, f.name)) : f.isFile() ? [path.join(dir, f.name)] : []);
const files = walk(root).filter((f) => /\.(m?js|json|sql|css|html|ya?ml|md|sh)$/.test(f));
const rel = (f) => path.relative(root, f);

// Marqueurs Git, et lignes réduites à un nom de branche (« main », « feature/… », « fix/… »).
const LEFTOVER = /^(<{7}( .*)?|>{7}( .*)?|\|{7}( .*)?|={7}| ?(main|(feature|fix|securite|hotfix|integration)\/[A-Za-z0-9._-]+))\s*$/;
const MARKDOWN = /^(<{7}( .*)?|>{7}( .*)?| ?(main|(feature|fix|securite|hotfix|integration)\/[A-Za-z0-9._-]+))\s*$/; // « ======= » souligne un titre

test("aucun reste de conflit de fusion dans le dépôt", () => {
  const found = [];
  for (const f of files) {
    const pattern = f.endsWith(".md") ? MARKDOWN : LEFTOVER;
    readFileSync(f, "utf8").split(/\r?\n/).forEach((line, i) => { if (pattern.test(line)) found.push(`${rel(f)}:${i + 1} « ${line.trim()} »`); });
  }
  assert.deepEqual(found, [], "résolvez le conflit : ces lignes ne doivent pas rester");
});

test("chaque fichier JavaScript du serveur, du site et des scripts se lit sans erreur de syntaxe", () => {
  const broken = [];
  for (const f of files.filter((x) => /\.(m?js)$/.test(x) && /^(server|public|scripts)[\\/]/.test(rel(x)))) {
    try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
    catch (error) { broken.push(`${rel(f)} : ${String(error.stderr).split("\n").find((l) => /Error/.test(l)) ?? "erreur"}`); }
  }
  assert.deepEqual(broken, []);
});

test("chaque numéro de migration n'est utilisé qu'une fois", () => {
  const byNumber = new Map();
  for (const name of readdirSync(path.join(root, "migrations")).filter((n) => n.endsWith(".sql"))) {
    const n = name.split("_")[0];
    byNumber.set(n, [...(byNumber.get(n) ?? []), name]);
  }
  // Exception historique : deux branches ont pris le 147, et les deux sont appliquées en production (ne jamais renommer).
  const historique = "147_campaign_events.sql,147_vocal_visite_cout_entree.sql";
  assert.deepEqual([...byNumber.values()].filter((v) => v.length > 1 && [...v].sort().join() !== historique), [], "renumérotez la migration la plus récente");
});
