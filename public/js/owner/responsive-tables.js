// Tableaux responsives de l'Owner Center.
// Sur petit écran (CSS : owner-tables.css), chaque ligne devient une carte « libellé : valeur ».
// Ce script copie le texte de chaque en-tête de colonne dans l'attribut data-label des cellules correspondantes.
// Chargé comme script séparé (owner.html), même principe que modern-shell.js : il n'altère aucun module,
// observe le DOM et complète tout tableau qui apparaît (pages, tiroirs, dialogues, pagination, rechargements).
// Aucun style en ligne (CSP style-src 'self') : uniquement des classes et des attributs.

const clean = (el) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

function headerRow(table) {
  const head = table.tHead?.rows;
  if (head?.length) return head[head.length - 1];
  const first = table.rows[0];
  return first && [...first.cells].every((c) => c.tagName === "TH") ? first : null;
}

function labelsOf(row) {
  const out = [];
  for (const cell of row.cells) {
    const text = clean(cell);
    for (let i = 0; i < Math.max(1, cell.colSpan || 1); i++) out.push(text);
  }
  return out;
}

function enhance(table) {
  const head = headerRow(table);
  if (!head) return;
  if (!table.classList.contains("rt")) {
    table.classList.add("rt");
    table.closest(".tablewrap")?.classList.add("rt-wrap");
    // Sur mobile, les tableaux deviennent des blocs : on garde la sémantique pour les lecteurs d'écran.
    table.setAttribute("role", "table");
    for (const group of table.querySelectorAll(":scope > thead, :scope > tbody, :scope > tfoot")) group.setAttribute("role", "rowgroup");
  }
  const labels = labelsOf(head);
  for (const tr of table.rows) {
    if (tr === head || tr.dataset.rt) continue;
    tr.dataset.rt = "1";
    tr.setAttribute("role", "row");
    let col = 0;
    for (const cell of tr.cells) {
      const span = Math.max(1, cell.colSpan || 1);
      const label = span > 1 && span >= labels.length ? "" : labels[col] ?? "";
      cell.setAttribute("role", cell.tagName === "TH" ? "columnheader" : "cell");
      if (label) cell.dataset.label = label;
      else cell.classList.add("rt-nolabel");
      col += span;
    }
  }
  for (const th of head.cells) th.setAttribute("role", "columnheader");
  head.setAttribute("role", "row");
}

function scan(scope) {
  scope.querySelectorAll("table").forEach(enhance);
}

function start() {
  if (!document.body) return;
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; try { scan(document.body); } catch { /* amélioration facultative */ } });
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
}
start();
