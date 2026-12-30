// Transfert guidé des anciens fichiers et vocaux vers Supabase Storage : simulation d'abord, puis confirmation.
// Les secrets sont saisis à l'écran (masqués) et ne sont écrits nulle part.
import { spawnSync } from "node:child_process";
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

const env = { ...process.env, SUPABASE_URL: process.env.SUPABASE_URL || PROJECT_URL };
const run = (script, ...args) => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], { env, stdio: ["ignore", "inherit", "inherit"] });
  if (result.status !== 0) { console.error("\nArrêt : une étape a échoué. Copiez le message ci-dessus (sans vos clés)."); process.exit(1); }
};

console.log(`Projet Supabase : ${env.SUPABASE_URL}`);
console.log("Les deux valeurs se copient depuis Render, rubrique Environment. La saisie est invisible.\n");
env.DATABASE_URL ||= await ask("DATABASE_URL : ", { hidden: true });
env.SUPABASE_SERVICE_ROLE_KEY ||= await ask("SUPABASE_SERVICE_ROLE_KEY : ", { hidden: true });
if (!env.DATABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) { console.error("Les deux valeurs sont obligatoires."); process.exit(2); }

console.log("\n=== SIMULATION (rien n'est modifié) ===");
run("./storage-simulation.mjs");
run("./storage-transfer.mjs");
run("./storage-transfer.mjs", "--voices");

const answer = await ask("\nPour transférer réellement, tapez TRANSFERER (sinon Entrée) : ");
if (answer !== "TRANSFERER") { console.log("Aucun transfert effectué."); process.exit(0); }

console.log("\n=== TRANSFERT ===");
run("./storage-transfer.mjs", "--apply", "--confirm=TRANSFERER", "--limit=500");
run("./storage-transfer.mjs", "--voices", "--apply", "--confirm=TRANSFERER", "--limit=500");
console.log("\nTerminé. Conservez les fichiers manifeste-transfert-*.jsonl : ils permettent le retour arrière.");
console.log("Le contenu reste aussi en base. Envoyez le résumé affiché (sans vos clés).");
