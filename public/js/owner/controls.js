// Contrôles communs à tous les écrans : préférences d'affichage, favoris, tableaux (recherche, tri, pages,
// colonnes, export), navigation entre écrans d'un même groupe et vue d'ensemble d'un groupe.
// Les préférences sont propres à ce navigateur ; elles ne changent aucune donnée ni aucun droit.
import { api, h, ico, nf, openDrawer, closeDrawer, sparkline, skeletons, toast, fail } from "./ui.js";
import { plain, sortValue, toCsv } from "./table-utils.js";

const KEY = "ikaOwnerPrefs";
const DEFAULTS = Object.freeze({ density: "comfort", period: 30, band: true, pageSize: 25, favorites: [], hidden: {} });
function read() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY)) ?? {}) }; } catch { return { ...DEFAULTS }; }
}
export const prefs = read();
export function savePrefs(patch) {
  Object.assign(prefs, patch);
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* stockage indisponible : réglage valable pour la session */ }
  applyDensity();
  // Copie sur le compte, pour retrouver les mêmes réglages sur un autre appareil.
  clearTimeout(pending);
  pending = setTimeout(() => { api("/staff/owner/preferences", { method: "PUT", body: { prefs } }).catch(() => undefined); }, 600);
}
let pending = null;
/** Au démarrage : les réglages du compte priment ; s'il n'y en a pas encore, ceux de ce navigateur y sont copiés. */
export async function syncPrefs() {
  try {
    const { prefs: saved } = await api("/staff/owner/preferences");
    if (!saved) return savePrefs({});
    Object.assign(prefs, saved);
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* session seulement */ }
    applyDensity();
  } catch { /* hors ligne : les réglages du navigateur restent */ }
}
export function applyDensity() { document.documentElement.dataset.density = prefs.density; }


// ---------- Tableaux ----------
const textOf = (cell) => {
  if (!cell) return "";
  const select = cell.querySelector("select");
  if (select) return select.selectedOptions[0]?.textContent.trim() ?? "";
  const copy = cell.cloneNode(true);
  copy.querySelectorAll("button, .btn, input").forEach((n) => n.remove());
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) parts.push(walker.currentNode.textContent.trim());
  return parts.filter(Boolean).join(" ");
};

function enhance(wrap, { screen, index, canExport }) {
  const table = wrap.querySelector("table");
  const body = table?.tBodies[0];
  const heads = [...(table?.tHead?.rows[0]?.cells ?? [])];
  if (!body || !heads.length || body.querySelector("th, td[colspan]")) return;
  const original = [...body.rows];
  if (original.length < 2) return;
  const tableKey = `${screen}:${index}`;
  const labels = heads.map((th) => th.textContent.trim());
  const hidden = new Set((prefs.hidden[tableKey] ?? []).filter((i) => i < heads.length));
  let query = ""; let page = 0; let sort = null;
  const count = h("span", { class: "tc-count", "aria-live": "polite" });
  const pager = h("div", { class: "tc-pager" });

  const matches = () => original.filter((r) => !query || plain([...r.cells].map(textOf).join(" ")).includes(query));
  const ordered = (rows) => {
    if (!sort) return rows;
    const keyed = rows.map((r) => [sortValue(textOf(r.cells[sort.col])), r]);
    keyed.sort(([a], [b]) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "fr", { numeric: true })) * sort.dir);
    return keyed.map(([, r]) => r);
  };
  function draw() {
    const found = ordered(matches());
    const size = prefs.pageSize || found.length || 1;
    const pages = Math.max(1, Math.ceil(found.length / size));
    page = Math.min(page, pages - 1);
    const shown = new Set(found.slice(page * size, (page + 1) * size));
    for (const row of [...found, ...original.filter((r) => !found.includes(r))]) { row.hidden = !shown.has(row); body.append(row); }
    for (const row of [table.tHead.rows[0], ...original]) [...row.cells].forEach((c, i) => c.classList.toggle("tc-off", hidden.has(i)));
    count.textContent = found.length === original.length ? `${nf(original.length)} lignes` : `${nf(found.length)} sur ${nf(original.length)} lignes`;
    pager.replaceChildren(...(pages > 1 ? [
      h("button", { class: "btn sm", type: "button", disabled: page === 0, "aria-label": "Page précédente", onClick: () => { page -= 1; draw(); } }, "‹"),
      h("span", null, `Page ${page + 1} / ${pages}`),
      h("button", { class: "btn sm", type: "button", disabled: page >= pages - 1, "aria-label": "Page suivante", onClick: () => { page += 1; draw(); } }, "›")] : []));
  }

  heads.forEach((th, col) => {
    if (!labels[col] || original.every((r) => !textOf(r.cells[col]))) return;
    const button = h("button", { class: "tc-sort", type: "button", title: `Trier par ${labels[col]}` }, labels[col]);
    button.addEventListener("click", () => {
      sort = sort?.col === col ? { col, dir: -sort.dir } : { col, dir: 1 };
      heads.forEach((x, i) => x.setAttribute("aria-sort", i !== col ? "none" : sort.dir > 0 ? "ascending" : "descending"));
      page = 0; draw();
    });
    th.replaceChildren(button);
  });

  const columns = h("details", { class: "tc-cols" }, h("summary", { class: "btn sm" }, "Colonnes"), h("div", { class: "card" }, labels.map((label, i) => {
    if (!label) return null;
    const box = h("input", { type: "checkbox" }); box.checked = !hidden.has(i);
    box.addEventListener("change", () => {
      if (box.checked) hidden.delete(i); else hidden.add(i);
      savePrefs({ hidden: { ...prefs.hidden, [tableKey]: [...hidden] } }); draw();
    });
    return h("label", null, box, label);
  })));

  const exportButton = canExport ? h("button", { class: "btn sm", type: "button", title: "Exporte les lignes filtrées affichées dans cet écran (inscrit au journal)", onClick: async () => {
    const cols = labels.map((_, i) => i).filter((i) => labels[i] && !hidden.has(i) && original.some((r) => textOf(r.cells[i])));
    const exported = ordered(matches());
    const csv = toCsv([cols.map((i) => labels[i]), ...exported.map((r) => cols.map((i) => textOf(r.cells[i])))]);
    // Pas de fichier sans trace : l'export est d'abord inscrit au journal d'audit.
    try { await api("/staff/owner/exports", { method: "POST", body: { screen, rows: exported.length, columns: cols.map((i) => labels[i]) } }); }
    catch (error) { fail(error); return; }
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = h("a", { href: url, download: `ika-so-${screen}-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  } }, "Exporter CSV") : null;

  const sorter = h("select", { class: "select tc-mobile-sort", "aria-label": "Trier les lignes" }, h("option", { value: "" }, "Trier par…"));
  heads.forEach((th, col) => {
    if (!th.querySelector(".tc-sort")) return;
    sorter.append(h("option", { value: `${col}:1` }, `${labels[col]} ↑`), h("option", { value: `${col}:-1` }, `${labels[col]} ↓`));
  });
  sorter.addEventListener("change", () => {
    const [col, dir] = sorter.value.split(":").map(Number);
    sort = sorter.value ? { col, dir } : null;
    heads.forEach((x, i) => x.setAttribute("aria-sort", !sort || i !== col ? "none" : dir > 0 ? "ascending" : "descending"));
    page = 0; draw();
  });

  const search = h("input", { class: "input tc-search", type: "search", placeholder: "Filtrer ces lignes…", "aria-label": "Filtrer les lignes du tableau",
    onInput: (e) => { query = plain(e.target.value); page = 0; draw(); } });
  wrap.before(h("div", { class: "tc-bar" }, search, sorter, count, columns, exportButton));
  wrap.after(pager);
  draw();
}

/** Équipe les tableaux de la vue, y compris ceux ajoutés plus tard par un rechargement. Renvoie le nettoyage. */
export function enhanceTables(root, options) {
  let index = 0;
  const scan = () => root.querySelectorAll(".tablewrap:not([data-tc])").forEach((wrap) => {
    wrap.dataset.tc = "1";
    enhance(wrap, { ...options, index: index++ });
  });
  const observer = new MutationObserver(scan);
  observer.observe(root, { childList: true, subtree: true });
  scan();
  return () => observer.disconnect();
}

// ---------- Préférences ----------
function digestSection() {
  const box = h("fieldset", { class: "pf" }, h("legend", null, "Résumé hebdomadaire par e-mail"));
  const paint = (d) => {
    const toggle = h("div", { class: "cc-seg" }, [[false, "Désactivé"], [true, "Chaque lundi"]].map(([value, label]) => h("button", { type: "button", "aria-pressed": String(d.enabled === value), disabled: value && !d.emailReady, onClick: async () => {
      try { paint(await api("/staff/owner/digest", { method: "PUT", body: { enabled: value } })); toast(value ? "Résumé activé : premier envoi lundi prochain." : "Résumé désactivé."); } catch (e) { fail(e); }
    } }, label)));
    const test = d.emailReady ? h("button", { class: "btn sm", type: "button", onClick: async () => {
      try { await api("/staff/owner/digest/test", { method: "POST", body: {} }); toast("E-mail d’essai envoyé à votre adresse."); } catch (e) { fail(e); }
    } }, "M’envoyer un essai") : h("p", { class: "small muted" }, "L’envoi d’e-mails n’est pas encore configuré sur le serveur (Activations).");
    box.replaceChildren(box.firstChild, toggle, test);
  };
  api("/staff/owner/digest").then(paint).catch(() => box.append(h("p", { class: "small muted" }, "Réglage indisponible.")));
  return box;
}

export function openPrefs(onChange, { superadmin = false } = {}) {
  const group = (title, key, options) => h("fieldset", { class: "pf" }, h("legend", null, title),
    h("div", { class: "cc-seg" }, options.map(([value, label]) => h("button", { type: "button", "aria-pressed": String(prefs[key] === value), onClick: (e) => {
      savePrefs({ [key]: value });
      e.target.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.target)));
      onChange();
    } }, label))));
  openDrawer("Affichage et préférences",
    h("div", { class: "stack" },
      group("Densité", "density", [["comfort", "Confortable"], ["compact", "Compacte"]]),
      group("Analyse en tête d’écran", "band", [[true, "Affichée"], [false, "Masquée"]]),
      group("Période par défaut", "period", [[7, "7 jours"], [30, "30 jours"], [90, "90 jours"], [365, "1 an"]]),
      group("Lignes par page dans les tableaux", "pageSize", [[10, "10"], [25, "25"], [50, "50"], [0, "Toutes"]]),
      h("p", { class: "small muted" }, "Ces choix suivent votre compte sur vos appareils. Les favoris se choisissent avec l’étoile en haut de chaque écran."),
      superadmin ? digestSection() : null,
      h("div", null, h("button", { class: "btn", type: "button", onClick: () => { savePrefs({ ...DEFAULTS, favorites: [], hidden: {} }); closeDrawer(); onChange(); } }, "Tout réinitialiser"))));
}

// ---------- Groupes ----------
/** Écrans sans série propre côté serveur : la carte décrit leur contenu au lieu de demander des chiffres. */
const DESCRIBED = { overview: "Indicateurs clés, santé technique et file de traitement", observatory: "Audience, réactions, croissance et revenus sur une période",
  charts: "Fréquentation et pages les plus consultées", audience: "Membres, prospects à relancer, demande et fidélité", activations: "État de chaque fonction du site" };
export const groupSlug = (title) => `g-${plain(title).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

/** Barre au-dessus de l'écran : écrans du même groupe, favori et actualisation. */
export function groupBar({ title, items, current, badges, onFavorite, onRefresh }) {
  const slug = groupSlug(title);
  const link = (href, label, active, n) => h("a", { href, "aria-current": active ? "page" : null }, label, n ? h("span", { class: "count" }, n > 99 ? "99+" : n) : null);
  const fav = prefs.favorites.includes(current);
  return h("nav", { class: "gb", "aria-label": `Écrans du groupe ${title}` },
    h("div", { class: "gb-tabs" }, link(`#/${slug}`, "Vue du groupe", current === slug),
      items.map(([id, , label, o]) => link(`#/${id}`, label, id === current, o?.count ? badges[o.count] : 0))),
    h("div", { class: "gb-tools" },
      current === slug ? null : h("button", { class: `iconbtn gb-fav${fav ? " on" : ""}`, type: "button", "aria-pressed": String(fav), title: fav ? "Retirer des favoris" : "Ajouter aux favoris", "aria-label": "Favori",
        onClick: () => { savePrefs({ favorites: fav ? prefs.favorites.filter((x) => x !== current) : [...prefs.favorites, current] }); onFavorite(); } }, ico("star")),
      h("button", { class: "iconbtn", type: "button", title: "Actualiser cet écran", "aria-label": "Actualiser", onClick: onRefresh }, ico("refresh"))));
}

/** Vue d'ensemble d'un groupe : une carte par écran, avec son activité sur la période. */
export function groupView({ title, items, badges }) {
  const cards = items.map(([id, icon, label, o]) => {
    const figures = h("div", { class: "gv-figures" }, skeletons(1, 54));
    const pending = o?.count ? Number(badges[o.count]) || 0 : 0;
    const card = h("a", { class: "card gv-card", href: `#/${id}` },
      h("header", null, h("span", { class: "cc-family-ico" }, ico(icon)), h("b", null, label), pending ? h("span", { class: "pill warn" }, `${pending} à traiter`) : null), figures);
    if (DESCRIBED[id]) { figures.replaceChildren(h("small", { class: "muted" }, DESCRIBED[id])); return card; }
    api(`/staff/owner/insights/${id}?days=${prefs.period}`).then((d) => {
      figures.replaceChildren(h("div", { class: "gv-num" }, h("strong", null, nf(d.total)), h("small", null, `${d.label} · ${d.days} j`)),
        d.total ? sparkline(d.values, "#087448", { label: d.label }) : h("small", { class: "muted" }, "Aucune donnée sur la période"));
    }).catch(() => figures.replaceChildren(h("small", { class: "muted" }, "Ouvrir pour consulter le détail")));
    return card;
  });
  return h("div", { class: "view" }, h("div", { class: "welcome" }, h("div", null, h("div", { class: "eyebrow" }, "VUE DU GROUPE"), h("h1", null, title),
    h("p", null, `${items.length} écrans. Chaque carte résume l’activité des ${prefs.period} derniers jours ; touchez-la pour l’ouvrir.`))),
  h("div", { class: "gv" }, cards));
}
