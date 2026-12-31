import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("le menu mobile public est annoncé comme dialogue et son état est exposé", async () => {
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(chrome, /"aria-haspopup": "dialog"/);
  assert.match(chrome, /"aria-controls": "site-mobile-navigation"/);
  assert.match(chrome, /"aria-expanded": "false"/);
  assert.match(chrome, /opener\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(chrome, /opener\.setAttribute\("aria-expanded", "false"\)/);
  assert.match(chrome, /role: "dialog", "aria-modal": "true", "aria-labelledby": "site-mobile-navigation-title"/);
});

test("le menu mobile confine le focus, ferme avec Échap et restaure le focus", async () => {
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(chrome, /const focusable = \(\) => \[\.\.\.panel\.querySelectorAll/);
  assert.match(chrome, /event\.key === "Escape"/);
  assert.match(chrome, /event\.key !== "Tab"/);
  assert.match(chrome, /event\.shiftKey/);
  assert.match(chrome, /first\.focus\(\)/);
  assert.match(chrome, /last\.focus\(\)/);
  assert.match(chrome, /if \(opener\.isConnected\) opener\.focus\(\)/);
  assert.match(chrome, /document\.removeEventListener\("keydown", onKey\)/);
});

test("le dialogue rend le fond inerte puis restaure son état ARIA et inert", async () => {
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(chrome, /document\.body\.style\.overflow = "hidden"/);
  assert.match(chrome, /document\.body\.style\.overflow = previousBodyOverflow/);
  assert.match(chrome, /node\.inert = true/);
  assert.match(chrome, /node\.setAttribute\("aria-hidden", "true"\)/);
  assert.match(chrome, /node\.inert = inert/);
  assert.match(chrome, /if \(ariaHidden === null\) node\.removeAttribute\("aria-hidden"\)/);
  assert.match(chrome, /else node\.setAttribute\("aria-hidden", ariaHidden\)/);
});

test("le menu mobile et la navigation basse respectent les zones de sécurité et les cibles tactiles", async () => {
  const css = await read("../public/css/refonte.css");
  assert.match(css, /padding: calc\(20px \+ env\(safe-area-inset-top/);
  assert.match(css, /env\(safe-area-inset-right/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /env\(safe-area-inset-left/);
  assert.match(css, /\.site-header \.rx-menu-btn \{ min-width: 44px; min-height: 44px; \}/);
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /\.header-actions \{ gap: 4px; \}/);
  assert.match(css, /\.site-header \.icon-btn, \.site-header \.profile \{ width: 44px; height: 44px; min-width: 44px; min-height: 44px; \}/);
  assert.match(css, /\.bottom-nav a, \.bottom-nav \.mobile-nav-link \{ min-height: 50px/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test("les liens du menu mobile ferment le dialogue sans retirer les destinations", async () => {
  const chrome = await read("../public/js/components/chrome.js");
  assert.match(chrome, /items\.map\(\(it\) => h\("a", \{ href: it\.href,[\s\S]*?onClick: close \}/);
  assert.match(chrome, /href: "#\/favoris", label: "Mes favoris"/);
  assert.match(chrome, /href: "#\/messages", label: "Messages"/);
  assert.match(chrome, /href: "#\/confiance", label: "Centre de confiance"/);
});
