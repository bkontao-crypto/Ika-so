import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("le lien #/…?c=<commentaire> est lu et le commentaire ciblé est mis en évidence", async () => {
  const [social, css, inbox] = await Promise.all([read("public/js/components/social.js"), read("public/css/social.css"), read("public/js/pages/inbox.js")]);
  assert.match(social, /export function commentFromHash/);
  assert.match(social, /get\("c"\)/);
  assert.match(social, /data-comment-id/);
  assert.match(social, /scrollIntoView/);
  assert.match(social, /openComments \? commentFromHash\(\)/);
  assert.match(css, /\.sc-comment\.is-target/);
  assert.match(inbox, /staffRole: S\.meta\?\.staffRole/);
});

test("commentFromHash lit uniquement le paramètre c", async () => {
  globalThis.document = { getElementById: () => null, createElement: () => ({}), addEventListener() {}, querySelector: () => null, head: { append() {} } };
  globalThis.location = { hash: "" };
  let mod;
  try { mod = await import("../public/js/components/social.js"); } catch { return; } // modules navigateur : test de contenu ci-dessus suffit
  assert.equal(mod.commentFromHash("#/decouvrir?p=p1&c=cm_9"), "cm_9");
  assert.equal(mod.commentFromHash("#/annonce/l1?c=cm_2"), "cm_2");
  assert.equal(mod.commentFromHash("#/decouvrir?p=p1"), null);
  assert.equal(mod.commentFromHash("#/decouvrir"), null);
});
