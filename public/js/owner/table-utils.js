// Tri et export CSV des tableaux de l'Owner Center : fonctions pures, testées sans navigateur.
/** Texte comparable : minuscules, sans accents. */
export const plain = (t) => String(t ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
const MONTHS = ["janv", "févr", "mars", "avr", "mai", "juin", "juil", "août", "sept", "oct", "nov", "déc"];
/** Valeur de tri : date française, « il y a … », nombre (FCFA, %) ; sinon le texte. */
export function sortValue(text) {
  const t = text.trim().toLowerCase();
  const date = /^(\d{1,2}) ([a-zéû]+)\.? (\d{4})(?:[, à]+(\d{1,2}):(\d{2}))?/.exec(t);
  if (date) { const m = MONTHS.findIndex((x) => date[2].startsWith(x)); if (m >= 0) return Date.UTC(+date[3], m, +date[1], +(date[4] ?? 0), +(date[5] ?? 0)); }
  const ago = /^il y a (\d+)\s*(s|min|h|j|mois|an)/.exec(t);
  if (ago) return -Number(ago[1]) * { s: 1, min: 60, h: 3600, j: 86400, mois: 2592000, an: 31536000 }[ago[2]];
  const n = /^-?[\d\s\u00a0\u202f]+(?:,\d+)?(?=\s*(?:fcfa|%|j|$))/.exec(t);
  if (n && /\d/.test(n[0])) return Number(n[0].replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));
  return plain(t);
}
/** CSV lisible par un tableur français ; les débuts de formule sont neutralisés. */
export function toCsv(rows) {
  const cell = (v) => { const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; return `"${safe.replaceAll('"', '""')}"`; };
  return "\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}
