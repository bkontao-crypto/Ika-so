// Installe le hook pre-commit du dépôt (core.hooksPath = .githooks).
//
// Installation volontaire du hook local via « npm run hooks:install ».
// Le cycle npm install/npm ci et les images Docker restent indépendants de Git.
// Ne fait rien hors d'un dépôt git (archive, image Docker, CI sans .git).
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const hook = join(root, ".githooks", "pre-commit");

function git(args) {
  return spawnSync("git", args, { cwd: root, encoding: "utf8" });
}

const inside = git(["rev-parse", "--is-inside-work-tree"]);
if (inside.status !== 0 || inside.stdout.trim() !== "true") {
  console.log("[hooks] pas un dépôt git : hook pre-commit non installé (sans effet).");
  process.exit(0);
}

if (!existsSync(hook)) {
  console.log("[hooks] .githooks/pre-commit absent : rien à installer.");
  process.exit(0);
}

// Le bit exécutable ne survit pas toujours à un checkout Windows : on le repose.
try {
  chmodSync(hook, 0o755);
} catch {
  // Système de fichiers sans permissions POSIX : git exécute le hook via sh.
}

const set = git(["config", "core.hooksPath", ".githooks"]);
if (set.status !== 0) {
  console.error(`[hooks] échec de core.hooksPath : ${set.stderr.trim()}`);
  process.exit(0); // ne casse jamais npm install
}

console.log("[hooks] hook pre-commit actif (core.hooksPath = .githooks).");
