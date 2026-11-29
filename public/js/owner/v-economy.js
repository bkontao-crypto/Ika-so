// Gestion économique (cahier d'ordonnance du 28/11/2026, §22 et §23) : configuration de la monétisation et catalogue commercial.
// Aucun prix ni aucune règle n'est décidé ici : l'écran lit et modifie l'état du serveur, qui contrôle tout (Monetization Manager).
import { act, api, closeDrawer, confirmDialog, dateTime, formDialog, h, openDrawer, panel, pill, table } from "./ui.js";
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
      minis(mini("Produits", String(products.length)), mini("Activés", String(products.filter((p) => p.active).length)), mini("Pays actifs", String(countries.length))),
      panel("Produits", "Aucun tarif n’est inscrit dans le code : tout se règle ici.",
        table([
          { label: "Code", render: (p) => h("code", null, p.code) }, { label: "Nom", key: "name" }, { label: "Module", render: (p) => label[p.module] ?? p.module },
          { label: "Pays", key: "country" }, { label: "Tarif", render: price },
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
