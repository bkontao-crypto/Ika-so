// Le lien partagé d'une annonce doit être une page que WhatsApp peut lire (pas une adresse « #/… »).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("partage d'une annonce : adresse /a/:id, sur la fiche comme dans la barre sociale", () => {
  const social = readFileSync(new URL("../public/js/components/social.js", import.meta.url), "utf8");
  const listing = readFileSync(new URL("../public/js/pages/listing.js", import.meta.url), "utf8");
  assert.match(social, /`\$\{location\.origin\}\/a\/\$\{encodeURIComponent\(id\)\}`/);
  assert.match(listing, /const url = shareUrl\("LISTING", id\);/);
});
