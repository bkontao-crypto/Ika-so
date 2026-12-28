import { api, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { MAX_COMPARE, removeCompare, refreshCompareBar } from "/js/components/compare.js";
import { entryCost } from "/js/shared/entry-cost.js";

const fcfa = (n) => `${new Intl.NumberFormat("fr-FR").format(n)} FCFA`;
const yes = (v) => (v == null ? "—" : v ? "Oui" : "Non");

const ROWS = [
  ["Prix", (i) => `${fcfa(i.price)}${i.transactionType === "Location" ? " / mois" : ""}`],
  ["Coût d'entrée déclaré", (i) => { const c = entryCost(i); return c ? fcfa(c.total) : "—"; }],
  ["Transaction", (i) => i.transactionType],
  ["Type de bien", (i) => i.category],
  ["Quartier", (i) => `${i.neighborhood}, ${i.city}`],
  ["Superficie", (i) => i.surfaceLabel || "—"],
  ["Prix au m²", (i) => (i.pricePerM2 ? fcfa(i.pricePerM2) : "—")],
  ["Chambres", (i) => i.bedrooms ?? "—"],
  ["Salles d'eau", (i) => i.bathrooms ?? "—"],
  ["Meublé", (i) => yes(i.furnished)],
  ["Accès", (i) => i.roadAccess ?? "—"],
  ["Document déclaré", (i) => i.declaredDocument ?? "Non précisé"],
  ["Titre foncier contrôlé", (i) => yes(i.documentVerified)],
  ["Visité sur place", (i) => (i.visitedAt ? new Date(i.visitedAt).toLocaleDateString("fr-FR") : "Non")],
];

export async function comparerPage() {
  const modules = (await api("/superadmin-settings/public").catch(() => ({}))).modules ?? {};
  if (modules.compare === false) {
    return mount(app, h("section", { class: "stack" }, h("h1", { class: "title" }, "Comparer des annonces"), h("p", { class: "notice" }, "Le comparateur est désactivé pour le moment.")));
  }
  const rows = ROWS.filter(([label]) => !(modules.entryCost === false && label === "Coût d'entrée déclaré") && !(modules.visits === false && label === "Visité sur place"));
  const ids = [...new Set((new URLSearchParams(location.hash.split("?")[1] ?? "").get("ids") ?? "").split(",").filter(Boolean))].slice(0, MAX_COMPARE);
  const items = (await Promise.all(ids.map((id) => api(`/listings/${encodeURIComponent(id)}`).catch((error) => { if (error?.status === 404) { removeCompare(id); return null; } throw error; })))).filter(Boolean);
  refreshCompareBar();
  if (items.length < 2) {
    return mount(app, h("section", { class: "stack" }, h("h1", { class: "title" }, "Comparer des annonces"),
      h("p", { class: "notice" }, "Choisissez au moins deux annonces encore en ligne avec le bouton « Comparer »."),
      h("a", { class: "btn btn-primary", href: "#/annonces" }, "Voir les annonces")));
  }
  const link = `${location.origin}/#/comparer?ids=${items.map((i) => encodeURIComponent(i.id)).join(",")}`;
  mount(app, h("section", { class: "stack" },
    h("h1", { class: "title" }, "Comparer des annonces"),
    h("div", { class: "compare-scroll" }, h("table", { class: "compare-table" },
      h("thead", null, h("tr", null, h("td", null), items.map((i) => h("th", { scope: "col" },
        h("img", { src: i.imageUrl, alt: "", loading: "lazy" }),
        h("a", { href: `#/annonce/${encodeURIComponent(i.id)}` }, i.title))))),
      h("tbody", null, rows.map(([label, value]) => h("tr", null, h("th", { scope: "row" }, label), items.map((i) => h("td", null, String(value(i))))))))),
    h("p", { class: "small muted" }, "Informations déclarées par les annonceurs. Visitez le bien et contrôlez les documents avant tout paiement."),
    h("div", { class: "row wrap gap-sm" },
      h("a", { class: "btn btn-primary", href: `https://wa.me/?text=${encodeURIComponent(`Comparaison d'annonces : ${link}`)}`, target: "_blank", rel: "noopener noreferrer" }, "Partager sur WhatsApp"),
      h("button", { class: "btn", type: "button", onClick: async () => { try { await navigator.clipboard.writeText(link); toast("Lien copié."); } catch { toast("Copie impossible sur cet appareil.", true); } } }, "Copier le lien"))));
}
