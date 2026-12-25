// « À faire aujourd'hui » : ce qui attend une action, en tête de la vue générale.
import { api, h, nf, errorBox, skeletons } from "./ui.js";

export function todayPanel(ctx) {
  const root = h("section", { class: "td", "aria-label": "À faire aujourd’hui" });
  async function load() {
    root.replaceChildren(skeletons(1, 90));
    try { draw(await api("/staff/owner/today")); }
    catch (e) { if (!e.stale) root.replaceChildren(errorBox(e.message, load)); }
  }
  function draw(d) {
    const total = d.blocks.reduce((n, b) => n + b.total, 0);
    root.replaceChildren(h("h2", null, "À faire aujourd’hui", h("span", { class: `pill ${total ? "red" : "green"}` }, total ? nf(total) : "À jour")),
      h("div", { class: "td-grid" }, d.blocks.map((b) => h("button", { class: `card td-card${b.total ? " on" : ""}`, type: "button", onClick: () => ctx.go(`#/${b.screen}`) },
        h("strong", null, nf(b.total)), h("small", null, b.label),
        b.items.length ? h("ul", null, b.items.slice(0, 3).map((i) => h("li", null, h("span", null, i.title), h("em", null, i.detail)))) : null))));
  }
  load();
  return root;
}
