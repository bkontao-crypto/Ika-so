// Moteur de répartition des revenus (Phase 5, lot 3, étape 1 ; cahier d'ordonnance §21) : règles PURES, sans base de données.
// Décisions du propriétaire (formulaire du 29/11/2026, fiche AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md) :
// 1) les restes d'arrondi reviennent à IKA SÔ ; 2) la répartition porte sur le montant BRUT encaissé ;
// 3) un remboursement reprend les parts AU PRORATA ; 6) rien n'est actif par défaut (une liste de règles vide = tout pour IKA SÔ).
// Montants : entiers dans la plus petite unité de la devise (comme le journal financier), jamais de flottant.
// IKA SÔ n'a pas de règle : sa part est le solde (montant − parts des bénéficiaires), donc la somme des parts égale toujours le montant.

export const PLATFORM = "IKA";
export const SPLIT_KINDS = Object.freeze(["PERCENT", "FIXED"]);
export const BPS_MAX = 10_000; // 100 % en points de base (1 point = 0,01 %)

const CURRENCY = /^[A-Z]{3}$/;
/** Clé de comparaison d'un bénéficiaire : espaces de bord retirés, espaces internes réduits, majuscules. */
export const beneficiaryKey = (b) => String(b ?? "").trim().replace(/\s+/g, " ").toUpperCase();
const isAmount = (n) => Number.isSafeInteger(n) && n >= 0;

// Conditions de déclenchement : chaque clé renseignée (liste de valeurs admises) doit correspondre au contexte de la transaction.
// Clés reconnues : productCodes, modules, countries, categories. Clé inconnue = règle refusée (pas de condition ignorée en silence).
const CONDITION_KEYS = Object.freeze({ productCodes: "productCode", modules: "module", countries: "country", categories: "category" });

// Erreurs de validation d'une règle (tableau vide = règle valable). Indépendant du montant à répartir et du contexte :
// une condition inconnue est donc refusée dès la validation de la règle, jamais au moment d'un encaissement.
export function ruleErrors(rule) {
  const e = [];
  if (!rule || typeof rule !== "object") return ["règle absente"];
  if (typeof rule.beneficiary !== "string" || !rule.beneficiary.trim()) e.push("bénéficiaire obligatoire");
  else if (rule.beneficiary.trim().toUpperCase() === PLATFORM) e.push("la plateforme ne reçoit pas de règle : sa part est le solde");
  if (!SPLIT_KINDS.includes(rule.kind)) e.push("type inconnu (PERCENT ou FIXED)");
  if (rule.kind === "PERCENT" && !(Number.isInteger(rule.bps) && rule.bps > 0 && rule.bps <= BPS_MAX)) e.push("pourcentage en points de base entre 1 et 10 000");
  if (rule.kind === "FIXED") {
    if (!(isAmount(rule.amount) && rule.amount > 0)) e.push("montant fixe entier positif");
    if (!CURRENCY.test(rule.currency ?? "")) e.push("devise du montant fixe obligatoire");
  }
  if (rule.priority !== undefined && !Number.isInteger(rule.priority)) e.push("priorité entière");
  if (rule.cap !== undefined && rule.cap !== null && !isAmount(rule.cap)) e.push("plafond entier positif ou nul");
  if (rule.threshold !== undefined && rule.threshold !== null && !isAmount(rule.threshold)) e.push("seuil entier positif ou nul");
  if (rule.conditions !== undefined) {
    if (typeof rule.conditions !== "object" || rule.conditions === null || Array.isArray(rule.conditions)) e.push("conditions : objet attendu");
    else {
      for (const [key, values] of Object.entries(rule.conditions)) {
        if (!Object.hasOwn(CONDITION_KEYS, key)) e.push(`condition inconnue : ${key}`);
        else if (!Array.isArray(values)) e.push(`condition ${key} : liste de valeurs attendue`);
      }
    }
  }
  return e;
}

// Les clés ont déjà été validées par ruleErrors ; la vérification reste ici comme garde-fou si la fonction est appelée seule.
function conditionsMet(conditions = {}, context = {}) {
  for (const [key, values] of Object.entries(conditions)) {
    if (!Object.hasOwn(CONDITION_KEYS, key)) throw new Error(`condition inconnue : ${key}`);
    const field = CONDITION_KEYS[key];
    if (!Array.isArray(values) || !values.includes(context[field])) return false;
  }
  return true;
}

// Comparaison binaire (ordre des points de code) : indépendante de la langue et des réglages du serveur, donc identique sur toutes les instances.
const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
const byPriority = (a, b) => (a.priority ?? 0) - (b.priority ?? 0) || cmp(String(a.id ?? ""), String(b.id ?? "")) || cmp(a.beneficiary, b.beneficiary);

// Répartit un encaissement. Règles appliquées par priorité croissante (puis identifiant, puis bénéficiaire : ordre déterministe).
// Une règle dont la part dépasserait le reste disponible est ramenée à ce reste (le total ne dépasse jamais le montant, §21).
// Retour : { amount, currency, shares: [{ beneficiary, amount, ruleId, kind, capped, truncated }], platform, applied, skipped }.
export function computeSplit({ amount, currency, rules = [], context = {} }) {
  if (!(isAmount(amount) && amount > 0)) throw new Error("montant à répartir : entier positif sûr attendu");
  if (!CURRENCY.test(currency ?? "")) throw new Error("devise à trois lettres majuscules attendue");
  if (!Array.isArray(rules)) throw new Error("règles : liste attendue");
  const seen = new Set();
  for (const r of rules) {
    const errs = ruleErrors(r);
    if (errs.length) throw new Error(`règle ${r?.id ?? "?"} invalide : ${errs.join(", ")}`);
    // Doublon détecté sans tenir compte de la casse ni des espaces (« Agence-1 » et « agence-1  » = même bénéficiaire).
    const key = beneficiaryKey(r.beneficiary);
    if (seen.has(key)) throw new Error(`bénéficiaire en double : ${r.beneficiary}`);
    seen.add(key);
  }
  const shares = []; const skipped = [];
  let remaining = amount;
  for (const r of [...rules].sort(byPriority)) {
    if (r.threshold != null && amount < r.threshold) { skipped.push({ ruleId: r.id ?? null, beneficiary: r.beneficiary, reason: "seuil non atteint" }); continue; }
    if (!conditionsMet(r.conditions, context)) { skipped.push({ ruleId: r.id ?? null, beneficiary: r.beneficiary, reason: "conditions non remplies" }); continue; }
    if (r.kind === "FIXED" && r.currency !== currency) { skipped.push({ ruleId: r.id ?? null, beneficiary: r.beneficiary, reason: "devise différente" }); continue; }
    // Pourcentage : calcul en BigInt puis arrondi à l'unité inférieure ; la fraction perdue reste à IKA SÔ (décision 1).
    let share = r.kind === "PERCENT" ? Number((BigInt(amount) * BigInt(r.bps)) / BigInt(BPS_MAX)) : r.amount;
    let capped = false, truncated = false;
    if (r.cap != null && share > r.cap) { share = r.cap; capped = true; }
    if (share > remaining) { share = remaining; truncated = true; }
    remaining -= share;
    if (share > 0) shares.push({ beneficiary: r.beneficiary, amount: share, ruleId: r.id ?? null, kind: r.kind, capped, truncated });
    else skipped.push({ ruleId: r.id ?? null, beneficiary: r.beneficiary, reason: r.cap === 0 ? "plafond nul" : "plus rien à répartir" });
  }
  return { amount, currency, shares, platform: remaining, applied: shares.length, skipped };
}

// Remboursement (décision 3) : chaque part est reprise au prorata du montant remboursé, arrondie à l'unité inférieure ;
// le reste de la reprise est porté par IKA SÔ, si bien que la somme des reprises égale exactement le remboursement.
// Retour : { refund, currency, reversals: [{ beneficiary, amount (négatif), ruleId }], platform (négatif ou 0) }.
export function refundSplit(split, refundAmount) {
  if (!split || !Array.isArray(split.shares) || !(isAmount(split.amount) && split.amount > 0)) throw new Error("répartition d'origine invalide");
  if (!(isAmount(refundAmount) && refundAmount > 0)) throw new Error("montant remboursé : entier positif sûr attendu");
  if (refundAmount > split.amount) throw new Error("remboursement supérieur au montant encaissé");
  let taken = 0;
  const reversals = split.shares.map((s) => {
    const back = Number((BigInt(s.amount) * BigInt(refundAmount)) / BigInt(split.amount));
    taken += back;
    return { beneficiary: s.beneficiary, amount: -back, ruleId: s.ruleId ?? null };
  }).filter((r) => r.amount !== 0);
  return { refund: refundAmount, currency: split.currency, reversals, platform: -(refundAmount - taken) };
}
