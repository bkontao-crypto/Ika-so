// Gestion économique (cahier d'ordonnance du 28/11/2026, §22 et §23) : configuration de la monétisation et catalogue commercial.
// Aucun prix ni aucune règle n'est décidé ici : l'écran lit et modifie l'état du serveur, qui contrôle tout (Monetization Manager).
import { act, api, closeDrawer, confirmDialog, dateTime, formDialog, h, openDrawer, panel, pill, table, toast } from "./ui.js";
import { mini, minis, page } from "./v-modules.js";

const CONSEQUENCE = "Activer peut rendre des services payants accessibles aux comptes concernés. Le service ne fonctionne que si TOUS les niveaux sont activés : général, module, catégorie de compte, pays et produit. Le changement est inscrit dans l’historique.";

/** Bouton bascule avec confirmation ; désactiver n'exige pas de confirmation renforcée. */
function toggle({ on, label, path, what, reload, small = true }) {
  const next = !on;
  return h("button", { class: `btn${small ? " sm" : ""}${on ? " primary" : ""}`, type: "button", "aria-pressed": String(on), "aria-label": `${next ? "Activer" : "Désactiver"} : ${what}`,
    onClick: async () => {
      const ok = await confirmDialog(`${next ? "Activer" : "Désactiver"} « ${what} » ?`, next ? CONSEQUENCE : "Les nouveaux achats concernés seront refusés immédiatement. Les paiements et abonnements déjà enregistrés sont conservés.", next ? "Activer" : "Désactiver");
      if (ok) act(() => api(path, { method: "PUT", body: { enabled: next, confirm: next } }), `${what} : ${next ? "activé" : "désactivé"}.`, reload);
    } }, on ? "✓ " : "✕ ", label ?? (on ? "Activé" : "Désactivé"));
}

function moduleRow(m, d, reload) {
  const base = `/staff/economy/monetization/modules/${encodeURIComponent(m.code)}`;
  const activeCountries = d.countries.filter((c) => c.active || m.countries[c.code]);
  return h("div", { class: "av-row ec-row" },
    h("div", { class: "grow" },
      h("div", { class: "row" }, h("b", null, m.label), m.enabled ? pill("ok", "Module activé") : pill("neutral", "Module désactivé"),
        m.enabledAt ? h("span", { class: "muted small" }, `Dernière activation : ${dateTime(m.enabledAt)}`) : null),
      h("p", { class: "muted small" }, m.description),
      h("p", { class: "small ec-label" }, "Catégories de comptes autorisées"),
      h("div", { class: "ec-chips" }, d.categories.map((c) => toggle({ on: m.categories[c.key] === true, label: c.label, what: `${m.label} — ${c.label}`, path: `${base}/categories/${c.key}`, reload }))),
      h("p", { class: "small ec-label" }, "Pays autorisés"),
      activeCountries.length
        ? h("div", { class: "ec-chips" }, activeCountries.map((c) => toggle({ on: m.countries[c.code] === true, label: `${c.name} (${c.currency})`, what: `${m.label} — ${c.name}`, path: `${base}/countries/${c.code}`, reload })))
        : h("p", { class: "muted small" }, "Aucun pays actif dans « Quartiers & pays ».")),
    toggle({ on: m.enabled, label: m.enabled ? "Désactiver le module" : "Activer le module", what: m.label, path: base, reload, small: false }));
}

export const monetizationView = (ctx) => page(ctx, {
  eyebrow: "GESTION ÉCONOMIQUE", title: "Configuration de la monétisation",
  desc: "Tout est désactivé par défaut. Un service payant n’est possible que si l’interrupteur général, son module, la catégorie du compte, le pays et le produit sont tous activés.",
  load: () => api("/staff/economy/monetization"),
  build(d, reload) {
    const on = d.modules.filter((m) => m.enabled).length;
    return h("div", { class: "stack" },
      minis(mini("Monétisation générale", d.enabled ? "Activée" : "Désactivée"), mini("Modules activés", `${on} / ${d.modules.length}`), mini("Produits au catalogue", String(d.products), "voir « Catalogue commercial »")),
      panel("Interrupteur général", "Coupe instantanément toute la monétisation, y compris l’achat en ligne de la mise à la une et du Premium. Les fonctions gratuites ne sont pas concernées.",
        h("div", { class: "av-row" }, h("div", { class: "grow" }, d.enabled ? pill("ok", "Monétisation activée") : pill("neutral", "Monétisation désactivée")),
          toggle({ on: d.enabled, label: d.enabled ? "Tout désactiver" : "Activer la monétisation", what: "Monétisation générale", path: "/staff/economy/monetization/global", reload, small: false }))),
      panel("Les douze modules", "Chaque module, chaque catégorie de compte et chaque pays a son propre interrupteur.",
        h("div", { class: "av-list" }, d.modules.map((m) => moduleRow(m, d, reload)))),
      panel("Catégories de comptes", "Correspondance avec les comptes existants. Un compte cumule sa catégorie de base et, le cas échéant, Premium ou administrateur : il suffit que l’une soit autorisée.",
        table([{ label: "Catégorie", key: "label" }, { label: "Comptes concernés", key: "hint" }], d.categories)),
      panel("Historique", "Les 50 derniers changements de monétisation et du catalogue.",
        table([{ label: "Date", render: (r) => dateTime(r.at) }, { label: "Élément", key: "target" }, { label: "Changement", render: (r) => h("code", null, JSON.stringify(r.details ?? {})) }, { label: "Par", key: "by" }],
          d.history, { emptyText: "Aucun changement pour le moment." })));
  },
});

const MODULE_OPTIONS = (modules) => modules.map((m) => ({ value: m.code, label: m.label }));
const MODES = [{ value: "FIXED", label: "Prix fixe" }, { value: "PER_PERIOD", label: "Prix par période" }, { value: "PERCENT", label: "Pourcentage (commission)" }];
const price = (p) => (p.pricingMode === "PERCENT" ? `${(p.rateBp / 100).toLocaleString("fr-FR")} %` : `${Number(p.amount).toLocaleString("fr-FR")} ${p.currency}${p.durationDays ? ` / ${p.durationDays} j` : ""}`);

async function editProduct(modules, countries, p, reload) {
  const v = await formDialog(p ? `Modifier ${p.code}` : "Nouveau produit", [
    { name: "code", label: "Code unique", value: p?.code ?? "", required: true, max: 40, hint: "Majuscules, chiffres et « _ ». Exemple : PUB_PRO_ML." },
    { name: "name", label: "Nom", value: p?.name ?? "", required: true, max: 80 },
    { name: "description", label: "Description", type: "textarea", value: p?.description ?? "", max: 500 },
    { name: "module", label: "Module", type: "select", options: MODULE_OPTIONS(modules), value: p?.module ?? modules[0]?.code },
    { name: "country", label: "Pays", type: "select", options: countries.map((c) => ({ value: c.code, label: `${c.name} (${c.currency})` })), value: p?.country ?? countries[0]?.code },
    { name: "pricingMode", label: "Mode de tarification", type: "select", options: MODES, value: p?.pricingMode ?? "FIXED" },
    { name: "amount", label: "Prix (entier, dans la devise du pays)", type: "number", value: p ? String(p.amount) : "0" },
    { name: "rateBp", label: "Taux en points de base (500 = 5 %), mode pourcentage uniquement", type: "number", value: p?.rateBp ?? "" },
    { name: "durationDays", label: "Durée en jours (obligatoire pour un prix par période)", type: "number", value: p?.durationDays ?? "" },
    { name: "quantity", label: "Annonces incluses par achat (formules de publication et d'abonnement ; vide = 1 pour la publication, aucune pour l'abonnement)", type: "number", value: p?.quantity ?? "" },
    { name: "conditions", label: "Conditions commerciales", type: "textarea", value: p?.conditions ?? "", max: 4000, hint: "Changer ce texte crée une nouvelle version que l’acheteur devra accepter." },
  ], { submit: "Enregistrer", intro: "Le produit est enregistré désactivé. Son activation se fait ensuite, avec confirmation." });
  if (!v) return;
  const currency = countries.find((c) => c.code === v.country)?.currency;
  const body = { ...v, currency, amount: Number(v.amount || 0), rateBp: v.rateBp === "" ? null : Number(v.rateBp), durationDays: v.durationDays === "" ? null : Number(v.durationDays), quantity: v.quantity === "" ? null : Number(v.quantity), categories: p?.categories ?? [] };
  act(() => api("/staff/economy/products", { method: "PUT", body }), `Produit ${v.code.toUpperCase()} enregistré.`, reload);
}

export const catalogView = (ctx) => page(ctx, {
  eyebrow: "GESTION ÉCONOMIQUE", title: "Catalogue commercial",
  desc: "Produits et tarifs par pays. Les prix sont lus par le serveur au moment de la commande ; un produit n’est vendu que s’il est activé et que son module l’est aussi.",
  load: async () => {
    const [cfg, products] = await Promise.all([api("/staff/economy/monetization"), api("/staff/economy/products")]);
    return { cfg, products };
  },
  actions: null,
  build({ cfg, products }, reload) {
    const countries = cfg.countries.filter((c) => c.active);
    const label = Object.fromEntries(cfg.modules.map((m) => [m.code, m.label]));
    const add = h("button", { class: "btn primary", type: "button", onClick: () => editProduct(cfg.modules, countries, null, reload) }, "Nouveau produit");
    return h("div", { class: "stack" },
      minis(mini("Produits", String(products.length)), mini("Activés", String(products.filter((p) => p.active).length)), mini("Correspondances historiques", `${products.filter((p) => p.legacyOfferCode).length} / ${products.length}`, `${products.filter((p) => !p.legacyOfferCode).length} sans code historique`), mini("Pays actifs", String(countries.length))),
      panel("Produits", "ika_commercial_products est le catalogue de référence. Le code historique ika_offers est affiché lorsqu’un produit possède une correspondance ; les anciennes commandes et leur historique restent inchangés.",
        table([
          { label: "Code", render: (p) => h("code", null, p.code) }, { label: "Nom", key: "name" }, { label: "Module", render: (p) => label[p.module] ?? p.module },
          { label: "Pays", key: "country" }, { label: "Code historique (ika_offers)", render: (p) => p.legacyOfferCode ? h("code", null, p.legacyOfferCode) : h("span", { class: "muted small" }, "Non associé") }, { label: "Tarif", render: price },
          { label: "État", render: (p) => (p.active ? pill("ok", "Activé") : pill("neutral", "Désactivé")) },
          { label: "", render: (p) => h("div", { class: "row" },
            h("button", { class: "btn sm", type: "button", onClick: () => editProduct(cfg.modules, countries, p, reload) }, "Modifier"),
            h("button", { class: `btn sm${p.active ? "" : " primary"}`, type: "button", onClick: async () => {
              const next = !p.active;
              const ok = await confirmDialog(`${next ? "Activer" : "Désactiver"} le produit ${p.code} ?`, next ? `${CONSEQUENCE} Tarif : ${price(p)}.` : "Il ne pourra plus être commandé. L’historique des commandes est conservé.", next ? "Activer" : "Désactiver");
              if (ok) act(() => api(`/staff/economy/products/${encodeURIComponent(p.code)}/active`, { method: "PUT", body: { active: next, confirm: next } }), `${p.code} : ${next ? "activé" : "désactivé"}.`, reload);
            } }, p.active ? "Désactiver" : "Activer")) },
        ], products, { emptyText: "Aucun produit pour le moment." }), add));
  },
});

/* ---------------- Commandes (Phase 2) ---------------- */
const ORDER_TONE = { PAID: "ok", ACTIVATED: "ok", PENDING: "warn", PAYMENT_INITIATED: "warn", REFUND_REQUESTED: "warn", FAILED: "bad", CANCELLED: "neutral", REFUNDED: "neutral", EXPIRED: "neutral", DRAFT: "neutral" };
const money = (n, c) => `${Number(n).toLocaleString("fr-FR")} ${c === "XOF" ? "FCFA" : c}`;

const STATUS_FR = { DRAFT: "Brouillon", PENDING: "En attente", PAYMENT_INITIATED: "Paiement initié", PAID: "Paiement confirmé", FAILED: "Échec", CANCELLED: "Annulée",
  REFUND_REQUESTED: "Remboursement demandé", REFUNDED: "Remboursée", ACTIVATED: "Service activé", EXPIRED: "Service expiré" };
const PAY_FR = { PENDING: "En attente", PAID: "Payé", FAILED: "Échoué", MISMATCH: "Montant à vérifier", REFUNDED: "Remboursé", EXPIRED: "Expiré" };
const section = (title, rows, emptyText) => h("section", { class: "stack ec-section" }, h("h3", null, title),
  rows.length ? h("ul", { class: "ec-lines" }, rows) : h("p", { class: "muted small" }, emptyText));
const line = (main, sub) => h("li", null, h("div", null, main), sub ? h("div", { class: "muted small" }, sub) : null);

async function showOrder(id, reload) {
  const o = await api(`/staff/economy/orders/${encodeURIComponent(id)}`);
  openDrawer(`Commande ${o.reference}`,
    h("p", null, pill(ORDER_TONE[o.status] ?? "neutral", o.statusLabel), " ", h("b", null, money(o.total, o.currency))),
    h("p", { class: "muted small" }, `Client : ${o.customer} · Pays : ${o.country} · Créée le ${dateTime(o.createdAt)}`),
    section("Lignes (prix figé à la commande)", o.items.map((i) => line(h("b", null, i.name), `${i.quantity} × ${money(i.unitAmount, i.currency)} = ${money(i.amount, i.currency)}`)), "Aucune ligne."),
    section("Paiements", o.payments.map((p) => line(`${PAY_FR[p.status] ?? p.status} · ${money(p.amount, p.currency)}`, `${dateTime(p.createdAt)} · ${p.id}`)), "Aucun paiement."),
    section("Historique", o.history.map((e) => line(`${e.from ? `${STATUS_FR[e.from] ?? e.from} → ` : ""}${STATUS_FR[e.to] ?? e.to}`, `${dateTime(e.at)} · ${e.actor}${e.note ? ` · ${e.note}` : ""}`)), "Aucun événement."),
    o.status === "REFUND_REQUESTED" ? h("div", { class: "stack" },
      h("p", { class: "note warn" }, `Demande de remboursement : ${o.refundReason ?? ""}. Pour rembourser, notez le remboursement du paiement dans « Paiements & finances ».`),
      h("button", { class: "btn", type: "button", onClick: async () => {
        const v = await formDialog("Refuser la demande de remboursement", [{ name: "note", label: "Motif communiqué", type: "textarea", required: true, min: 5, max: 300 }], { submit: "Refuser" });
        if (v) act(() => api(`/staff/economy/orders/${encodeURIComponent(o.id)}/reject-refund`, { method: "POST", body: v }), "Demande refusée.", () => { closeDrawer(); reload(); });
      } }, "Refuser la demande")) : null);
}

export const ordersView = (ctx) => {
  let status = "";
  return page(ctx, {
    eyebrow: "GESTION ÉCONOMIQUE", title: "Commandes",
    desc: "Toutes les ventes du catalogue. Le prix est figé à la commande ; un paiement n’est confirmé que par le fournisseur. Les totaux sont séparés par devise.",
    load: () => api(`/staff/economy/orders${status ? `?status=${status}` : ""}`),
    build(d, reload) {
      const filter = h("select", { class: "input", "aria-label": "Filtrer par statut", onChange: (e) => { status = e.target.value; reload(); } },
        h("option", { value: "" }, "Tous les statuts"), Object.keys(ORDER_TONE).map((k) => h("option", { value: k, selected: k === status }, STATUS_FR[k] ?? k)));
      const byCurrency = {};
      for (const t of d.totals) if (["PAID", "ACTIVATED", "EXPIRED"].includes(t.status)) byCurrency[t.currency] = (byCurrency[t.currency] ?? 0) + t.total;
      return h("div", { class: "stack" },
        minis(mini("Commandes", String(d.totals.reduce((n, t) => n + t.count, 0))),
          ...(Object.keys(byCurrency).length ? Object.entries(byCurrency).map(([c, v]) => mini(`Encaissé (${c})`, money(v, c), "payé, activé ou expiré")) : [mini("Encaissé", "—", "aucune commande payée")])),
        panel("Liste", null, h("div", { class: "stack" }, filter,
          table([{ label: "Référence", render: (o) => h("code", null, o.reference) }, { label: "Client", key: "customer" }, { label: "Produit", render: (o) => o.items.map((i) => i.name).join(", ") },
            { label: "Montant", render: (o) => money(o.total, o.currency) }, { label: "État", render: (o) => pill(ORDER_TONE[o.status] ?? "neutral", o.statusLabel) },
            { label: "Date", render: (o) => dateTime(o.createdAt) }, { label: "", render: (o) => h("button", { class: "btn sm", type: "button", onClick: () => showOrder(o.id, reload).catch((e) => ctx.toast?.(e.message)) }, "Détail") }],
          d.orders, { emptyText: "Aucune commande." }),
          d.hasMore ? h("p", { class: "muted small" }, "Seules les 50 plus récentes sont affichées ; filtrez par statut.") : null)));
    },
  });
};

/* ---------------- Apporteurs d'affaires (Phase 4, cahier §14 ; socle de main, docs/PHASE_4_APPORTEURS.md) ---------------- */
// Premier apporteur prioritaire, validité réglable (30 jours par défaut), commissions validées à la main, aucun versement ici (Phase 5).
const PARTNER_FR = { PENDING: ["warn", "À examiner"], ACTIVE: ["ok", "Actif"], REJECTED: ["bad", "Refusé"], SUSPENDED: ["neutral", "Suspendu"] };
const COMM_FR = { PENDING: ["warn", "En attente"], VALIDATED: ["ok", "Validée"], BLOCKED: ["bad", "Bloquée"], CANCELLED: ["neutral", "Annulée"] };
const pillOf = (map, s) => pill(...(map[s] ?? ["neutral", s]));

async function motive(title, required = true) {
  const v = await formDialog(title, [{ name: "note", label: required ? "Motif (obligatoire)" : "Note (facultative)", type: "textarea", required, max: 500 }], { submit: "Confirmer" });
  return v ? v.note : null;
}
const smallBtn = (label, onClick, primary = false) => h("button", { class: `btn sm${primary ? " primary" : ""}`, type: "button", onClick }, label);
function partnerActions(p, reload) {
  const go = (action, note) => act(() => api(`/staff/economy/referral/partners/${encodeURIComponent(p.id)}/decision`, { method: "POST", body: { action, note } }), "Décision enregistrée.", reload);
  const out = [];
  if (p.status === "PENDING") {
    out.push(smallBtn("Valider", async () => { if (await confirmDialog(`Valider ${p.name} ?`, "Son code et son lien de recommandation deviendront utilisables.", "Valider")) go("APPROVE", ""); }, true));
    out.push(smallBtn("Refuser", async () => { const n = await motive(`Refuser ${p.name}`); if (n) go("REJECT", n); }));
  }
  if (p.status === "ACTIVE") out.push(smallBtn("Suspendre", async () => { const n = await motive(`Suspendre ${p.name}`); if (n) go("SUSPEND", n); }));
  if (p.status === "SUSPENDED") out.push(smallBtn("Rétablir", async () => { const n = await motive(`Rétablir ${p.name}`, false); if (n !== null) go("REINSTATE", n); }));
  return h("div", { class: "row" }, ...out);
}
const COMM_NEXT = { PENDING: [["Valider", "VALIDATED", true], ["Bloquer", "BLOCKED"], ["Annuler", "CANCELLED"]], BLOCKED: [["Valider", "VALIDATED", true], ["Remettre en attente", "PENDING"], ["Annuler", "CANCELLED"]], VALIDATED: [["Bloquer", "BLOCKED"]], CANCELLED: [["Remettre en attente", "PENDING"]] };
function commissionActions(c, reload) {
  const go = (to, note) => act(() => api(`/staff/economy/referral/commissions/${encodeURIComponent(c.id)}/decision`, { method: "POST", body: { to, note } }), "Commission mise à jour.", reload);
  return h("div", { class: "row" }, ...(COMM_NEXT[c.status] ?? []).map(([label, to, primary]) => smallBtn(label, async () => {
    if (to === "VALIDATED") { if (await confirmDialog("Valider cette commission ?", `${money(c.amount, c.currency)} pour ${c.partnerName}. Aucun versement n'est déclenché : les paiements viendront plus tard.`, "Valider")) go(to, ""); return; }
    if (to === "PENDING") { const n = await motive("Remettre la commission en attente", false); if (n !== null) go(to, n); return; }
    const n = await motive(`${label} la commission`); if (n) go(to, n);
  }, primary)));
}
async function editSettings(s, reload) {
  const v = await formDialog("Réglages du programme", [
    { name: "attributionDays", label: "Validité d'une attribution (jours, 1 à 365)", type: "number", value: String(s.attributionDays), required: true, min: 1 },
    { name: "rulesText", label: "Règlement accepté à l'inscription", type: "textarea", value: s.rulesText, max: 5000, hint: "Modifier ce texte crée une nouvelle version : les nouvelles inscriptions devront l'accepter. Sans règlement, les inscriptions restent fermées." },
  ], { submit: "Enregistrer" });
  if (v) act(() => api("/staff/economy/referral/settings", { method: "PUT", body: { attributionDays: Number(v.attributionDays), rulesText: v.rulesText } }), "Réglages enregistrés.", reload);
}
async function editRate(d, countries, r, reload) {
  const v = await formDialog(r ? `Barème : ${d.activities.find((a) => a.code === r.activity)?.label ?? r.activity} (${r.country})` : "Nouveau barème", [
    ...(r ? [] : [
      { name: "activity", label: "Activité", type: "select", options: d.activities.map((a) => ({ value: a.code, label: a.label })), value: d.activities[0]?.code },
      { name: "country", label: "Pays (la devise suit le pays)", type: "select", options: countries.map((c) => ({ value: c.code, label: `${c.name} (${c.currency})` })), value: countries[0]?.code }]),
    { name: "amount", label: "Montant (entier)", type: "number", value: String(r?.amount ?? 0), required: true, min: 0 },
    { name: "active", label: "État", type: "select", options: [{ value: "0", label: "Non rémunérée" }, { value: "1", label: "Rémunérée" }], value: r?.active ? "1" : "0" },
  ], { submit: "Enregistrer", intro: "Le montant est copié dans chaque commission au moment de l'apport : le modifier ne change pas les commissions existantes." });
  if (!v) return;
  const activity = r?.activity ?? v.activity; const country = r?.country ?? v.country;
  const active = v.active === "1";
  if (active && !r?.active && !(await confirmDialog("Activer cette rémunération ?", "Des commissions seront créées pour les résultats vérifiables des prospects attribués. Chacune reste validée à la main.", "Activer"))) return;
  act(() => api("/staff/economy/referral/rates", { method: "PUT", body: { activity, country, amount: Number(v.amount), active, confirm: active } }), "Barème enregistré.", reload);
}

export const referralView = (ctx) => page(ctx, {
  eyebrow: "GESTION ÉCONOMIQUE", title: "Apporteurs d'affaires",
  desc: "Programme de recommandation, distinct de l'annuaire des partenaires. Le premier apporteur dont l'attribution est valable l'emporte ; une commission naît seulement d'un résultat vérifiable et reste validée à la main. Aucun versement n'est fait depuis cet écran.",
  load: async () => {
    const [d, cfg] = await Promise.all([api("/staff/economy/referral"), api("/staff/economy/monetization").catch(() => null)]);
    return { ...d, countries: (cfg?.countries ?? []).filter((c) => c.active) };
  },
  actions: null,
  build(d, reload) {
    const count = (list, s) => String(list.filter((x) => x.status === s).length);
    const label = (code) => d.activities.find((a) => a.code === code)?.label ?? code;
    const decide = (x, accept) => async () => {
      const n = await motive(accept ? "Accepter la contestation" : "Rejeter la contestation");
      if (n) act(() => api(`/staff/economy/referral/disputes/${encodeURIComponent(x.id)}/decision`, { method: "POST", body: { accept, note: n } }), "Contestation tranchée.", reload);
    };
    return h("div", { class: "stack" },
      d.open ? null : h("p", { class: "muted" }, "Programme fermé : il faut la monétisation générale et le module « Apporteurs » activés (Configuration de la monétisation)."),
      d.settings.rulesVersion ? null : h("p", { class: "muted" }, "Aucun règlement publié : les inscriptions restent fermées tant qu'il n'est pas saisi dans les réglages."),
      minis(mini("Programme", d.open ? "Ouvert" : "Fermé"), mini("Inscriptions à examiner", count(d.partners, "PENDING")), mini("Commissions en attente", count(d.commissions, "PENDING")), mini("Contestations ouvertes", count(d.disputes, "OPEN"))),
      panel("Réglages", `Attribution valable ${d.settings.attributionDays} jours · règlement ${d.settings.rulesVersion ? `v${d.settings.rulesVersion}` : "non publié"}`,
        h("div", { class: "stack" }, d.settings.rulesText ? h("p", { class: "muted small ec-pre" }, d.settings.rulesText) : null,
          h("div", null, h("button", { class: "btn", type: "button", onClick: () => editSettings(d.settings, reload) }, "Modifier les réglages")))),
      panel("Barèmes", "Par activité et par pays ; aucun montant n'est inscrit dans le code.",
        h("div", { class: "stack" }, table([{ label: "Activité", render: (r) => label(r.activity) }, { label: "Pays", key: "country" }, { label: "Montant", render: (r) => money(r.amount, r.currency) },
          { label: "État", render: (r) => (r.active ? pill("ok", "Rémunérée") : pill("neutral", "Non rémunérée")) },
          { label: "", render: (r) => smallBtn("Modifier", () => editRate(d, d.countries, r, reload)) }], d.rates, { emptyText: "Aucun barème : aucune commission ne peut être créée." }),
        d.countries.length ? h("div", null, h("button", { class: "btn", type: "button", onClick: () => editRate(d, d.countries, null, reload) }, "Ajouter un barème")) : null)),
      panel("Inscriptions", "Coordonnées et moyen de paiement déclarés par le candidat : vérifiez-les avant de valider.",
        table([{ label: "Candidat", render: (p) => h("div", null, h("strong", null, p.name), h("div", { class: "muted small" }, p.phone)) },
          { label: "Lieu", render: (p) => `${p.city} (${p.country})` }, { label: "Activité", key: "activityType" },
          { label: "Paiement souhaité", render: (p) => p.payoutMethod || "—" }, { label: "Règlement", render: (p) => `v${p.termsVersion}` },
          { label: "Code", render: (p) => (p.code ? h("code", null, p.code) : "—") }, { label: "État", render: (p) => pillOf(PARTNER_FR, p.status) },
          { label: "", render: (p) => partnerActions(p, reload) }], d.partners, { emptyText: "Aucune inscription." })),
      panel("Commissions", "En attente → validée, bloquée ou annulée, toujours à la main. Les prospects ne sont jamais montrés à l'apporteur.",
        table([{ label: "Apporteur", key: "partnerName" }, { label: "Activité", key: "activityLabel" }, { label: "Montant", render: (c) => money(c.amount, c.currency) },
          { label: "Créée", render: (c) => dateTime(c.createdAt) }, { label: "État", render: (c) => pillOf(COMM_FR, c.status) },
          { label: "Note", render: (c) => h("span", { class: "small" }, c.note || "—") },
          { label: "", render: (c) => commissionActions(c, reload) }], d.commissions, { emptyText: "Aucune commission." })),
      panel("Contestations", "Accepter une revendication rattache le prospect au contestataire ; accepter pour une commission la remet en attente.",
        table([{ label: "Apporteur", key: "partnerName" }, { label: "Objet", render: (x) => (x.claimId ? `Revendication refusée${x.claimNote ? ` : ${x.claimNote}` : ""}` : "Commission") },
          { label: "Motif", render: (x) => h("span", { class: "small" }, x.reason) }, { label: "Ouverte", render: (x) => dateTime(x.createdAt) },
          { label: "État", render: (x) => (x.status === "OPEN" ? pill("warn", "Ouverte") : pill(x.status === "ACCEPTED" ? "ok" : "neutral", x.status === "ACCEPTED" ? "Acceptée" : "Rejetée")) },
          { label: "", render: (x) => (x.status === "OPEN" ? h("div", { class: "row" }, smallBtn("Accepter", decide(x, true), true), smallBtn("Rejeter", decide(x, false))) : (x.decisionNote || "—")) }],
          d.disputes, { emptyText: "Aucune contestation." })));
  },
});


// Configuration des trois formules agence : prix mensuel et quota d'annonces réellement appliqué par le serveur.
export const agencyPlansView = (ctx) => page(ctx, {
  eyebrow: "GESTION ÉCONOMIQUE", title: "Formules agences",
  desc: "Les prix et avantages sont indépendants du statut Premium. Les formules restent inactives tant que le Superadmin ne les active pas. Le quota d'annonces est contrôlé côté serveur.",
  load: () => api("/staff/economy/agency-plans"),
  build(plans, reload) {
    const ordered = [...plans].sort((a, b) => a.rank - b.rank);
    return h("div", { class: "stack" },
      panel("Progression obligatoire", "Standard ≤ Professionnelle ≤ Entreprise. Pour ajouter ou modifier un quota sur les trois formules, configurez d'abord Entreprise, puis Professionnelle, puis Standard. Les avantages achetés sont figés dans la période : une modification future ne change pas rétroactivement un abonnement déjà payé.",
        h("p", { class: "small muted" }, "Le quota d'annonces est actuellement le premier avantage appliqué. Les autres avantages seront ajoutés avec les modules correspondants, sans afficher de fonctions non encore disponibles.")),
      ...ordered.map((p) => panel(p.label, "Formule " + p.code + " · prix mensuel indicatif et configurable.",
        h("div", { class: "stack" },
          h("div", { class: "row-between" },
            h("div", null,
              h("strong", null, Number(p.monthlyAmount).toLocaleString("fr-FR") + " " + (p.currency === "XOF" ? "FCFA" : p.currency) + " / mois"),
              h("p", { class: "small muted" }, p.benefits?.listingCap !== undefined ? "Quota configuré : " + p.benefits.listingCap + " annonces" : "Quota d'annonces non configuré")),
            p.active ? pill("ok", "Formule activée") : pill("neutral", "Formule désactivée")),
          h("button", { class: "btn", type: "button", onClick: async () => {
            const value = await formDialog("Modifier la formule " + p.label, [
              { name: "monthlyAmount", label: "Prix mensuel (FCFA)", type: "number", value: String(p.monthlyAmount), required: true },
              { name: "listingCap", label: "Quota d'annonces (nombre entier)", type: "number", value: p.benefits?.listingCap === undefined ? "" : String(p.benefits.listingCap), hint: "Laissez vide si le quota n'est pas encore défini." },
              { name: "active", label: "Disponibilité commerciale", type: "select", value: p.active ? "true" : "false", options: [{ value: "false", label: "Désactivée" }, { value: "true", label: "Activée" }] },
            ], { submit: "Enregistrer", intro: "La progression des quotas entre les trois formules est vérifiée automatiquement." });
            if (!value) return;
            const listingCap = value.listingCap === "" ? undefined : Number(value.listingCap);
            if (listingCap !== undefined && (!Number.isSafeInteger(listingCap) || listingCap < 0)) {
              return toast("Le quota doit être un entier positif.", true);
            }
            const active = value.active === "true";
            if (active) {
              const ok = await confirmDialog("Activer la formule " + p.label + " ?", "Le produit agence correspondant sera également activé. Les autres interrupteurs de monétisation (général, module, catégorie et pays) restent obligatoires.", "Activer");
              if (!ok) return;
            }
            const benefits = { ...p.benefits };
            if (listingCap === undefined) delete benefits.listingCap;
            else benefits.listingCap = listingCap;
            act(() => api("/staff/economy/agency-plans/" + encodeURIComponent(p.code), {
              method: "PUT", body: { monthlyAmount: Number(value.monthlyAmount), benefits, active, confirm: active },
            }), "Formule " + p.label + " mise à jour.", reload);
          } }, "Modifier la formule")))),
    );
  },
});
