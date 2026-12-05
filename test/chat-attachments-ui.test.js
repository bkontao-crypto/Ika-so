import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const page = fileURLToPath(new URL("../public/js/pages/inbox.js", import.meta.url));

test("TASK-031 : le module navigateur de la boîte conserve une syntaxe JavaScript valide", () => {
  execFileSync(process.execPath, ["--check", page], { stdio: "pipe" });
});

test("TASK-031 : l'interface propose l'envoi, le téléchargement et le signalement des pièces jointes", () => {
  const source = readFileSync(page, "utf8");
  assert.match(source, /CHAT_FILE_MAX_BYTES = 2 \* 1024 \* 1024/);
  assert.match(source, /\/me\/threads\/\$\{encodeURIComponent\(threadId\)\}\/attachments/);
  assert.match(source, /\/api\/me\/threads\/\$\{encodeURIComponent\(threadId\)\}\/attachments/);
  assert.match(source, /attachments\/\$\{encodeURIComponent\(a\.id\)\}\/report/);
  assert.match(source, /Joindre un fichier/);
});
