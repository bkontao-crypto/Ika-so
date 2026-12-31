// La boîte « Alertes et invitations » (#/boite) doit toujours avoir un accès visible dans l'en-tête et dans le menu.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const chrome = readFileSync(new URL("../public/js/components/chrome.js", import.meta.url), "utf8");

test("l'en-tête affiche la cloche vers #/boite", () => {
  assert.match(chrome, /href: "#\/boite", class: "icon-btn header-alerts"/);
  assert.match(chrome, /mount\(actions, publish, bell,/);
});

test("le menu distingue Messages et Alertes et invitations", () => {
  assert.match(chrome, /href: "#\/messages", label: "Messages"/);
  assert.match(chrome, /href: "#\/boite", label: "Alertes et invitations"/);
});
