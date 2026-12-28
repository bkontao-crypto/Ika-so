// Sélection des annonces à comparer (3 au plus), gardée sur l'appareil, et barre flottante.
import { h, toast } from "/js/dom.js";

const KEY = "ika-compare";
export const MAX_COMPARE = 3;

export function compareIds() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]").filter((x) => typeof x === "string").slice(0, MAX_COMPARE); } catch { return []; }
}
const save = (ids) => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* stockage refusé : la sélection ne tient pas */ } };

let bar = null;
export function refreshCompareBar() {
  const ids = compareIds();
  document.querySelectorAll("[data-compare]").forEach((b) => b.setAttribute("aria-pressed", String(ids.includes(b.dataset.compare))));
  if (!ids.length || location.hash.startsWith("#/comparer")) { bar?.remove(); bar = null; return; }
  const next = h("div", { class: "compare-bar", "data-module": "compare", role: "region", "aria-label": "Comparateur" },
    h("span", null, `${ids.length} annonce${ids.length > 1 ? "s" : ""} à comparer`),
    ids.length > 1 ? h("a", { class: "btn btn-small btn-primary", href: `#/comparer?ids=${ids.map(encodeURIComponent).join(",")}` }, "Comparer") : h("small", null, "Choisissez-en une autre"),
    h("button", { class: "btn btn-small", type: "button", onClick: () => { save([]); refreshCompareBar(); } }, "Vider"));
  if (bar) bar.replaceWith(next); else document.body.append(next);
  bar = next;
}

export function removeCompare(id) { save(compareIds().filter((x) => x !== id)); refreshCompareBar(); }

export function compareButton(id, cls = "btn btn-small") {
  return h("button", { class: cls, type: "button", "data-compare": id, "data-module": "compare", "aria-pressed": String(compareIds().includes(id)), onClick: () => {
    const ids = compareIds();
    if (ids.includes(id)) return removeCompare(id);
    if (ids.length >= MAX_COMPARE) return toast(`${MAX_COMPARE} annonces au maximum.`, true);
    save([...ids, id]);
    refreshCompareBar();
  } }, "⇄ Comparer");
}

window.addEventListener("hashchange", refreshCompareBar);
