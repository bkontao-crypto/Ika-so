// Règles de répartition des revenus (TASK-011 étape 4, cahier d'ordonnance §21) : interrupteur, versions de règles, simulation.
// Une version existante est figée : on crée une nouvelle version puis on l'active (l'ancienne est désactivée d'abord, côté serveur).
// Le serveur revérifie la permission « economie.commissions » à chaque appel. Rien n'est actif par défaut.
import { api, h, panel, empty, pill, nf, errorBox, table, skeletons, toast, fail, formDialog, confirmDialog, dateTime } from "./ui.js";
import { money } from "./journal-format.js";

const BASE = "/staff/economy/split";

/** « 40 » ou « 12,5 » (pour cent) → points de base (4 000 ou 1 250). Valeur illisible → null. */
export function percentToBps(text) {
  const v = Number(String(text ?? "").trim().replace(",", "."));
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) : null;
}
/** Points de base → « 40 % », « 12,5 % ». */
export const bpsText = (bps) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(bps / 100)} %`;
/** « ML, SN » → ["ML", "SN"] (majuscules, vides retirés). */
export const listOf = (text) => String(text ?? "").split(",").map((x) => x.trim().toUpperCase()).filter(Boolean);
const intOrNull = (text) => { const t = String(text ?? "").trim(); return t === "" ? null : Number(t); };

export function ruleSummary(r) {
  const what = r.kind === "PERCENT" ? bpsText(r.bps) : money(r.amount, r.currency);
  const extra = [r.cap != null ? `plafond ${money(r.cap, r.currency ?? "XOF")}` : null, r.threshold != null ? `seuil ${money(r.threshold, r.currency ?? "XOF")}` : null].filter(Boolean);
  return extra.length ? `${what} (${extra.join(", ")})` : what;
}
export function conditionsText(c = {}) {
  const names = { productCodes: "produits", modules: "modules", countries: "pays", categories: "catégories" };
  const parts = Object.entries(c).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => `${names[k] ?? k} : ${v.join(", ")}`);
  return parts.length ? parts.join(" ; ") : "Toutes les commandes";
}

export function splitView() {
  const view = h("div", { class: "view stack" });
  view.style.setProperty("grid-template-columns", "minmax(0,1fr)"); // colonne bornée : le tableau défile au lieu d'élargir la page
  const switchBox = h("div"); const rulesBox = h("div", { class: "grow" }); const simBox = h("div");

  async function load() {
    rulesBox.replaceChildren(skeletons(2, 60));
    try {
      const data = await api(BASE);
      paintSwitch(data.enabled);
      paintRules(data.rules);
    } catch (e) {
      switchBox.replaceChildren();
      rulesBox.replaceChildren(errorBox(e.message || "Chargement impossible.", load));
    }
  }

  function paintSwitch(enabled) {
    const toggle = h("button", { class: enabled ? "btn" : "btn primary", type: "button", onClick: async () => {
      const ok = await confirmDialog(enabled ? "Couper la répartition" : "Ouvrir la répartition",
        enabled ? "Les prochains encaissements ne seront plus répartis. Les répartitions déjà faites restent inchangées."
          : "Chaque encaissement confirmé d'une commande sera réparti selon les règles ACTIVES et écrit au journal financier. Sans règle active, rien ne change.",
        enabled ? "Couper" : "Ouvrir");
      if (!ok) return;
      try { await api(`${BASE}/enabled`, { method: "PUT", body: { enabled: !enabled, confirm: true } }); toast(enabled ? "Répartition coupée." : "Répartition ouverte."); load(); } catch (e) { fail(e); }
    } }, enabled ? "Couper la répartition" : "Ouvrir la répartition");
    switchBox.replaceChildren(h("div", { class: "row" }, enabled ? pill("ok", "Répartition ouverte") : pill("neutral", "Répartition coupée (par défaut)"), toggle));
  }

  function paintRules(rules) {
    const add = h("button", { class: "btn primary", type: "button", onClick: () => createVersion() }, "Nouvelle règle ou nouvelle version");
    if (!rules.length) { rulesBox.replaceChildren(h("div", { class: "stack" }, h("div", null, add), empty("Aucune règle : tout encaissement revient à la plateforme.", "swap"))); return; }
    const action = (r) => r.active
      ? h("button", { class: "btn", type: "button", onClick: async () => {
        if (!(await confirmDialog("Désactiver la règle", `La règle ${r.ruleKey} ne s'appliquera plus aux prochains encaissements.`, "Désactiver"))) return;
        try { await api(`${BASE}/rules/${encodeURIComponent(r.ruleKey)}/deactivate`, { method: "POST", body: {} }); toast("Règle désactivée."); load(); } catch (e) { fail(e); }
      } }, "Désactiver")
      : h("button", { class: "btn", type: "button", onClick: async () => {
        if (!(await confirmDialog("Activer cette version", `${r.ruleKey} v${r.version} : ${ruleSummary(r)} pour ${r.beneficiary}. Une autre version active de cette règle sera d'abord désactivée.`, "Activer"))) return;
        try { await api(`${BASE}/rules/${encodeURIComponent(r.ruleKey)}/versions/${r.version}/activate`, { method: "POST", body: {} }); toast("Version activée."); load(); } catch (e) { fail(e); }
      } }, "Activer");
    const simulateOne = (r) => h("button", { class: "btn", type: "button", onClick: () => simulate({ ruleKey: r.ruleKey, version: r.version }) }, "Simuler");
    rulesBox.replaceChildren(h("div", { class: "stack" }, h("div", null, add), table([
      { label: "Règle", render: (r) => h("span", null, h("b", null, r.ruleKey), ` v${r.version}`) },
      { label: "Bénéficiaire", render: (r) => r.beneficiary },
      { label: "Part", render: (r) => ruleSummary(r) },
      { label: "Priorité", render: (r) => nf(r.priority) },
      { label: "Conditions", render: (r) => conditionsText(r.conditions) },
      { label: "État", render: (r) => (r.active ? pill("ok", "Active") : pill("neutral", "Inactive")) },
      { label: "Créée", render: (r) => dateTime(r.createdAt) },
      { label: "Actions", render: (r) => h("div", { class: "row" }, action(r), simulateOne(r)) },
    ], rules)));
  }

  async function createVersion() {
    const v = await formDialog("Nouvelle règle ou nouvelle version", [
      { name: "ruleKey", label: "Clé de la règle", required: true, max: 40, hint: "Ex. PARTENAIRE_1. Une clé existante crée sa version suivante." },
      { name: "beneficiary", label: "Bénéficiaire", required: true, max: 80, hint: "Identifiant du partenaire, de l'agence ou du tiers (la plateforme reçoit le solde)." },
      { name: "kind", label: "Type", type: "select", options: [{ value: "PERCENT", label: "Pourcentage" }, { value: "FIXED", label: "Montant fixe" }] },
      { name: "percent", label: "Pourcentage (si « Pourcentage »)", max: 6, hint: "Ex. 40 ou 12,5" },
      { name: "amount", label: "Montant fixe (si « Montant fixe »)", max: 15, hint: "Dans la plus petite unité de la devise (FCFA)." },
      { name: "currency", label: "Devise du montant fixe", max: 3, value: "XOF" },
      { name: "priority", label: "Priorité", max: 6, value: "0", hint: "La plus petite passe en premier." },
      { name: "cap", label: "Plafond (facultatif)", max: 15 },
      { name: "threshold", label: "Seuil minimum d'encaissement (facultatif)", max: 15 },
      { name: "countries", label: "Pays (facultatif)", max: 100, hint: "Codes séparés par des virgules, ex. ML, SN. Vide = tous." },
      { name: "productCodes", label: "Produits (facultatif)", max: 200, hint: "Codes séparés par des virgules. Vide = tous." },
    ], { submit: "Créer (inactive)", intro: "La version est créée INACTIVE. Vérifiez-la avec « Simuler », puis activez-la." });
    if (!v) return;
    const body = { ruleKey: v.ruleKey.toUpperCase(), beneficiary: v.beneficiary, kind: v.kind, priority: intOrNull(v.priority) ?? 0, cap: intOrNull(v.cap), threshold: intOrNull(v.threshold), conditions: {} };
    if (v.kind === "PERCENT") { body.bps = percentToBps(v.percent); if (!body.bps) return fail(new Error("Pourcentage illisible.")); }
    else { body.amount = intOrNull(v.amount); body.currency = v.currency.toUpperCase(); }
    if (listOf(v.countries).length) body.conditions.countries = listOf(v.countries);
    if (listOf(v.productCodes).length) body.conditions.productCodes = listOf(v.productCodes);
    try { const r = await api(`${BASE}/rules`, { method: "POST", body }); toast(`Version ${r.rule.version} de ${r.rule.ruleKey} créée (inactive).`); load(); } catch (e) { fail(e); }
  }

  async function simulate(only = null) {
    const v = await formDialog(only ? `Simuler ${only.ruleKey} v${only.version}` : "Simuler les règles actives", [
      { name: "amount", label: "Montant encaissé", required: true, max: 15, value: "10000", hint: "Montant brut, plus petite unité de la devise." },
      { name: "currency", label: "Devise", max: 3, value: "XOF" },
      { name: "country", label: "Pays (facultatif)", max: 2 },
      { name: "productCode", label: "Produit (facultatif)", max: 40 },
    ], { submit: "Simuler", intro: "Aucune écriture : simple calcul." });
    if (!v) return;
    try {
      const r = await api(`${BASE}/simulate`, { method: "POST", body: { amount: intOrNull(v.amount), currency: v.currency.toUpperCase(), country: v.country, productCode: v.productCode.toUpperCase(), ...(only ?? {}) } });
      simBox.replaceChildren(h("div", { class: "card panel stack" },
        h("strong", null, `${money(r.amount, r.currency)} répartis`),
        h("ul", { class: "stack" }, ...r.shares.map((s) => h("li", { class: "small" }, `${s.beneficiary} : ${money(s.amount, r.currency)} (${s.ruleId})${s.capped ? " · plafonnée" : ""}${s.truncated ? " · ramenée au reste" : ""}`)),
          h("li", { class: "small" }, h("b", null, `Plateforme : ${money(r.platform, r.currency)}`))),
        r.skipped.length ? h("p", { class: "tiny muted" }, `Écartées : ${r.skipped.map((s) => `${s.beneficiary} (${s.reason})`).join(" ; ")}`) : null));
    } catch (e) { fail(e); }
  }

  view.append(
    panel("Interrupteur", "Coupé par défaut. Ouvert, chaque encaissement confirmé d'une commande est réparti selon les règles actives, sur le montant brut ; le reste d'arrondi revient à la plateforme.", switchBox),
    panel("Règles de répartition", "Une version de règle est figée une fois créée : pour changer un taux, créez une nouvelle version puis activez-la. Les répartitions déjà faites ne changent jamais.", rulesBox),
    panel("Simulation", "Calcul sans aucune écriture, sur les règles actives ou sur une version précise.", h("div", { class: "stack" }, h("div", null, h("button", { class: "btn", type: "button", onClick: () => simulate() }, "Simuler les règles actives")), simBox)));
  load();
  return view;
}
