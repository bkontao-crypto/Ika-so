// Sauvegarde guidée des fichiers Supabase Storage sur ce PC (lecture seule), puis contrôle des copies.
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const PROJECT_URL = "https://hdfqfggiufsfuyxiyrcz.supabase.co";
const piped = process.stdin.isTTY ? null : readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();

async function ask(question) {
  if (piped) { process.stdout.write(question); return String((await piped.next()).value ?? "").trim(); }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    let muted = false;
    const write = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (text) => { if (!muted) write(text); };
    rl.question(question, (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer.trim()); });
    muted = true; // saisie masquée
  });
}

const env = { ...process.env, SUPABASE_URL: process.env.SUPABASE_URL || PROJECT_URL };
console.log("Les deux valeurs se copient depuis Render, rubrique Environment. La saisie est invisible.\n");
env.DATABASE_URL ||= await ask("DATABASE_URL : ");
env.SUPABASE_SERVICE_ROLE_KEY ||= await ask("SUPABASE_SERVICE_ROLE_KEY : ");
if (!env.DATABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) { console.error("Les deux valeurs sont obligatoires."); process.exit(2); }

const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
const directory = path.join(process.env.IKA_BACKUP_ROOT || path.join(os.homedir(), "ika-so-sauvegardes"), stamp);
const script = fileURLToPath(new URL("./storage-backup.mjs", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, directory, ...args], { env, stdio: ["ignore", "inherit", "inherit"] }).status;

console.log("\n=== SAUVEGARDE ===");
const saved = run();
console.log("\n=== CONTRÔLE DES COPIES (rien n'est envoyé) ===");
const checked = saved === 2 ? 2 : run("--restore");
console.log(`\nDossier : ${directory}`);
console.log(saved === 0 && checked === 0
  ? "Sauvegarde complète et contrôlée."
  : "Sauvegarde INCOMPLÈTE : voyez les fichiers listés dans « failed » ci-dessus.");
console.log("Ce dossier contient des pièces privées : gardez-en une copie chiffrée, et ne l'envoyez à personne.");
process.exitCode = saved === 0 && checked === 0 ? 0 : 1;
