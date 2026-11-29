// Lien de recommandation « /?ref=CODE » (Phase 4, apporteurs) : le code est gardé dans ce navigateur jusqu'à l'inscription.
// Le serveur décide seul de l'attribution (code actif, programme ouvert, premier apporteur) ; ici, simple transport.
const KEY = "ika_referral_code";
const valid = (v) => /^[A-Z0-9]{6,12}$/.test(v);

/** Lit « ref » dans l'adresse (avant ou après le #) et le garde ; un nouveau lien remplace l'ancien. */
export function captureReferral(loc = location) {
  const fromHash = loc.hash.includes("?") ? new URLSearchParams(loc.hash.slice(loc.hash.indexOf("?") + 1)).get("ref") : null;
  const code = String(new URLSearchParams(loc.search).get("ref") ?? fromHash ?? "").replace(/\s+/g, "").toUpperCase();
  if (!valid(code)) return null;
  try { localStorage.setItem(KEY, code); } catch { /* stockage indisponible : le code pourra être saisi plus tard */ }
  return code;
}

export function pendingReferral() {
  try { const v = localStorage.getItem(KEY) ?? ""; return valid(v) ? v : null; } catch { return null; }
}

export function clearReferral() {
  try { localStorage.removeItem(KEY); } catch { /* rien */ }
}
