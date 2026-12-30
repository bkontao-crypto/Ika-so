// Restauration guidée : contrôle d'abord, puis renvoi des seuls fichiers manquants après confirmation.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const PROJECT_URL = "https://hdfqfggiufsfuyxiyrcz.supabase.co";
const piped = process.stdin.isTTY ? null : readline.createInterface({ input: process.stdin })[Symbol.asyncIterator]();

async function ask(question, { hidden = false } = {}) {
  if (piped) { process.stdout.write(question); return String((await piped.next()).value ?? "").trim(); }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  return new Promise((resolve) => {
    let muted = false;
    const write = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (text) => { if (!muted) write(text); };
    rl.question(question, (answer) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(answer.trim()); });
    muted = hidden;
  });
}

const root = process.env.IKA_BACKUP_ROOT || path.join(os.homedir(), "ika-so-sauvegardes");
const backups = existsSync(root) ? readdirSync(root).filter((name) => existsSync(path.join(root, name, "manifeste.json"))).sort() : [];
if (!backups.length) { console.error(`Aucune sauvegarde trouvée dans ${root}.`); process.exit(2); }
console.log("Sauvegardes disponibles :");
backups.forEach((name, i) => console.log(`  ${i + 1}. ${name}`));
const choice = await ask(`Numéro (Entrée = la plus récente, ${backups.length}) : `);
const name = choice ? backups[Number(choice) - 1] : backups.at(-1);
if (!name) { console.error("Numéro inconnu."); process.exit(2); }

const env = { ...process.env, SUPABASE_URL: process.env.SUPABASE_URL || PROJECT_URL };
env.SUPABASE_SERVICE_ROLE_KEY ||= await ask("SUPABASE_SERVICE_ROLE_KEY (saisie invisible) : ", { hidden: true });
if (!env.SUPABASE_SERVICE_ROLE_KEY) { console.error("La clé est obligatoire."); process.exit(2); }

const script = fileURLToPath(new URL("./storage-backup.mjs", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, path.join(root, name), "--restore", ...args], { env, stdio: ["ignore", "inherit", "inherit"] }).status;

console.log(`\n=== CONTRÔLE de ${name} (rien n'est envoyé) ===`);
if (run() !== 0) { console.error("\nContrôle en échec : rien n'a été envoyé. Copiez ce message (sans la clé)."); process.exit(1); }
console.log("« missing » indique le nombre de fichiers absents de Supabase. À 0, il n'y a rien à faire.");
console.log("Attention : un fichier supprimé volontairement depuis la sauvegarde sera aussi remis.");
if ((await ask("\nPour renvoyer les fichiers manquants, tapez RESTAURER (sinon Entrée) : ")) !== "RESTAURER") {
  console.log("Rien n'a été envoyé.");
  process.exit(0);
}
process.exitCode = run("--apply", "--confirm=RESTAURER") ?? 1;
