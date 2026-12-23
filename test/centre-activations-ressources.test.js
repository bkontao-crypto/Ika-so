// Le site ne renvoie jamais vers le dépôt de code : aucune adresse GitHub dans le code servi au navigateur.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

const root = new URL("../public/", import.meta.url);

test("aucune page ni aucun script du site ne pointe vers GitHub", async () => {
  const files = (await readdir(root, { recursive: true }))
    // Bibliothèques tierces embarquées : leurs mentions de licence ne sont pas des liens affichés.
    .filter((f) => /\.(js|mjs|html|css|json|webmanifest|svg|txt|xml)$/.test(f) && !f.startsWith("vendor"));
  assert.ok(files.length > 50);
  for (const file of files) {
    const text = await readFile(new URL(file.replaceAll("\\", "/"), root), "utf8");
    assert.doesNotMatch(text, /github\.(com|io)|githubusercontent/i, `${file} contient un lien GitHub`);
  }
});
