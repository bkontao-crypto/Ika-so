// Graphiques modernes sans bibliothèque : anneau (donut) avec légende, colonnes, entonnoir. Aucun style en ligne (couleurs posées par le DOM).
import { s, h, nf, niceMax } from "./ui.js";

/** Anneau. items : [{ label, value, color }]. center : texte central (par défaut le total). */
export function donut({ items, center, caption, size = 176, stroke = 24 }) {
  const rows = items.filter((x) => x.value > 0);
  const total = rows.reduce((a, x) => a + x.value, 0);
  if (!total) return h("p", { class: "dn-empty" }, "Rien à afficher pour le moment.");
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r; const mid = size / 2;
  const svg = s("svg", { viewBox: `0 0 ${size} ${size}`, role: "img", "aria-label": rows.map((x) => `${x.label} : ${x.value}`).join(" ; ") });
  svg.append(s("circle", { class: "dn-track", cx: mid, cy: mid, r, fill: "none", "stroke-width": stroke }));
  let off = 0;
  rows.forEach((x) => {
    const len = (x.value / total) * c;
    const gap = rows.length > 1 ? Math.min(4, len / 3) : 0;
    const dash = Math.max(0, len - gap);
    svg.append(s("circle", { cx: mid, cy: mid, r, fill: "none", stroke: x.color, "stroke-width": stroke, "stroke-dasharray": `${dash} ${c - dash}`, "stroke-dashoffset": -off, transform: `rotate(-90 ${mid} ${mid})` }, s("title", {}, `${x.label} : ${nf(x.value)}`)));
    off += len;
  });
  const legend = h("ul", { class: "dn-legend" }, items.map((x) => {
    const dot = h("i", { class: "dot" }); dot.style.setProperty("background", x.color);
    return h("li", null, dot, h("span", null, x.label), h("b", null, nf(x.value)), h("small", null, `${Math.round((x.value / total) * 100)} %`));
  }));
  const ring = h("div", { class: "dn-ring" }, svg, h("div", { class: "dn-center" }, h("strong", null, center ?? nf(total)), caption ? h("small", null, caption) : null));
  return h("div", { class: "donut" }, ring, legend);
}

/** Colonnes verticales avec axes. items : [{ label, value, hot? }] ; les colonnes « hot » (pointes) prennent la couleur d'accent. */
export function columnChart({ items, height = 200, color = "#087448", hot = "#c6a35c", format = nf }) {
  const box = h("div", { class: "chart" });
  const max = niceMax(Math.max(1, ...items.map((x) => x.value)));
  let last = 0;
  const render = () => {
    const W = Math.round(box.clientWidth || 0);
    if (!W || W === last) return;
    last = W;
    const H = height; const L = 48; const R = 16; const T = 16; const B = 38;
    const bw = (W - L - R) / Math.max(1, items.length);
    const svg = s("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": items.map((x) => `${x.label} : ${x.value}`).join(" ; ") });
    for (let k = 0; k <= 4; k++) {
      const v = (max * k) / 4; const y = T + (H - T - B) * (1 - k / 4);
      svg.append(s("line", { class: "grid-line", x1: L, x2: W - R, y1: y, y2: y }));
      svg.append(s("text", { class: "axis y", x: L - 8, y: y + 4, "text-anchor": "end" }, format(Math.round(v))));
    }
    svg.append(s("line", { class: "axis-line", x1: L, x2: W - R, y1: H - B, y2: H - B }));
    svg.append(s("line", { class: "axis-line", x1: L, x2: L, y1: T, y2: H - B }));
    const room = Math.max(2, Math.floor((W - L - R) / 56));
    const step = Math.max(1, Math.ceil(items.length / room));
    let lastX = -Infinity;
    items.forEach((x, i) => {
      const hh = x.value > 0 ? Math.max(3, ((H - T - B) * x.value) / max) : 0;
      svg.append(s("rect", { x: L + i * bw + bw * 0.15, y: H - B - hh, width: Math.max(2, bw * 0.7), height: hh, rx: 3, fill: x.hot ? hot : color }, s("title", {}, `${x.label} : ${nf(x.value)}`)));
      const isLast = i === items.length - 1;
      if (i % step !== 0 && !isLast) return;
      const cx = L + i * bw + bw / 2;
      if (isLast && i !== 0 && cx - lastX < 46) return;
      lastX = cx;
      svg.append(s("line", { class: "tick", x1: cx, x2: cx, y1: H - B, y2: H - B + 4 }));
      svg.append(s("text", { class: "axis x", x: cx, y: H - B + 18, "text-anchor": "middle" }, x.label));
    });
    box.replaceChildren(svg);
  };
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => requestAnimationFrame(render)); // à l'image suivante : évite « ResizeObserver loop »
    queueMicrotask(() => { ro.observe(box); render(); });
  } else { queueMicrotask(render); window.addEventListener("resize", render); }
  return box;
}

/** Entonnoir : barres horizontales relatives à la 1re étape, avec le taux de passage depuis l'étape précédente. steps : [{ label, value, color }]. */
export function funnelChart({ steps }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return h("div", { class: "funnel" }, steps.map((x, i) => {
    const fill = h("div", { class: "fn-fill" });
    fill.style.width = `${Math.max(x.value > 0 ? 2 : 0, (x.value / top) * 100)}%`;
    fill.style.background = x.color;
    const prev = steps[i - 1]?.value;
    const note = i === 0 ? "Point de départ" : prev ? `${Math.round((x.value / prev) * 100)} % de l'étape précédente` : "—";
    return h("div", { class: "fn-row" }, h("div", { class: "fn-head" }, h("b", null, x.label), h("span", null, nf(x.value))), h("div", { class: "fn-track" }, fill), h("small", null, note));
  }));
}
/** Carte de chaleur jour × heure (UTC = heure du Mali). cells : [{ dow 1-7, hour 0-23, n }]. */
export function heatmap(cells) {
  if (!cells.length) return h("p", { class: "dn-empty" }, "Rien à afficher pour le moment.");
  const at = new Map(cells.map((c) => [`${c.dow}-${c.hour}`, c.n]));
  const max = Math.max(...cells.map((c) => c.n));
  const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const grid = h("div", { class: "hm", role: "img", "aria-label": "Activité par jour et par heure" }, h("span"),
    Array.from({ length: 24 }, (_, hour) => h("small", null, hour % 3 ? "" : `${hour}h`)));
  days.forEach((day, d) => {
    grid.append(h("small", null, day));
    for (let hour = 0; hour < 24; hour++) {
      const n = at.get(`${d + 1}-${hour}`) ?? 0;
      const cell = h("i", { title: `${day} ${hour}h : ${nf(n)}` });
      if (n) cell.style.setProperty("--v", String(0.18 + (n / max) * 0.82));
      grid.append(cell);
    }
  });
  return h("div", { class: "hm-wrap" }, grid);
}

/** Deux barres par ligne (ex. demande face à l'offre). rows : [{ label, a, b }]. */
export function pairBars(rows, { a, b }) {
  if (!rows.length) return h("p", { class: "dn-empty" }, "Rien à afficher pour le moment.");
  const max = Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const bar = (cls, v) => { const i = h("i", { class: cls }); i.style.setProperty("width", `${(v / max) * 100}%`); return h("div", { class: "pb-line" }, h("div", null, i), h("b", null, nf(v))); };
  return h("div", { class: "pb" }, h("div", { class: "pb-key" }, h("span", { class: "pb-a" }, a), h("span", { class: "pb-b" }, b)),
    rows.map((r) => h("div", { class: "pb-row" }, h("span", null, r.label), h("div", null, bar("pb-a", r.a), bar("pb-b", r.b)))));
}
