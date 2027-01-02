// Bandeau d'analyse commun aux écrans de l'Owner Center : chiffres réels, évolution comparée et répartition.
// Lecture seule ; inséré sous l'en-tête de l'écran et conservé quand celui-ci se redessine.
import { api, h, ico, nf, areaChart, shortDay, skeletons } from "./ui.js";
import { donut } from "./charts-modern.js";
import { prefs } from "./controls.js";

export const PERIOD_CHOICES = [[7, "7 j"], [30, "30 j"], [90, "90 j"], [365, "1 an"]];
export const PALETTE = ["#087448", "#c6a35c", "#477eaa", "#7b5ea7", "#c94f4f", "#4b8f83"];
/** Écrans qui ont déjà leurs propres diagrammes complets. */
const OWN_CHARTS = new Set(["overview", "observatory", "charts", "activations", "audience", "whatsapp-inbox", "contacts-centralises",
  // Adresses sans statistiques côté serveur : ne rien demander.
  "audit", "settings", "homepage", "seo"]);

/** Libellés lisibles pour les codes enregistrés en base. */
const WORDS = { PENDING: "En attente", PUBLISHED: "Publiée", REJECTED: "Refusée", ARCHIVED: "Archivée", EXPIRED: "Expirée", DRAFT: "Brouillon", SOLD: "Vendu", RENTED: "Loué",
  ACTIVE: "Actif", PAID: "Payé", FAILED: "Échoué", CANCELLED: "Annulé", REFUNDED: "Remboursé", APPROVED: "Approuvé", OPEN: "Ouvert", CLOSED: "Fermé", RESOLVED: "Résolu",
  RESTRICTED: "Restreint", BANNED: "Banni", SENT: "Envoyé", NEW: "Nouveau", SUCCESS: "Réussie", DENIED: "Refusée", inbound: "Reçus", outbound: "Envoyés",
  CALL: "Appel", WHATSAPP: "WhatsApp", mobile: "Mobile", desktop: "Ordinateur", tablet: "Tablette", direct: "Accès direct", facebook: "Facebook", google: "Google", whatsapp: "WhatsApp", page_view: "Page vue", listing_view: "Fiche vue", listing_dwell: "Temps sur fiche", contact_clicked: "Clic contact", user_registered: "Inscription" };
export const word = (v) => WORDS[v] ?? String(v).replaceAll("_", " ");

/** Boutons de période, avec l'état annoncé aux lecteurs d'écran. */
export function periodPicker(current, onPick) {
  return h("div", { class: "cc-seg", role: "group", "aria-label": "Période" }, PERIOD_CHOICES.map(([v, label]) =>
    h("button", { type: "button", "aria-pressed": String(v === current), onClick: () => onPick(v) }, label)));
}

export function trendPill(deltaPct, total, previous) {
  if (deltaPct == null) return h("span", { class: "delta flat" }, total > previous ? "Nouveau sur la période" : "Pas de comparaison possible");
  return h("span", { class: `delta ${deltaPct < 0 ? "bad" : ""}` }, `${deltaPct >= 0 ? "↗ +" : "↘ "}${String(deltaPct).replace(".", ",")} % vs période précédente`);
}

function band(screen) {
  let chosen = prefs.period;
  const root = h("section", { class: "ib", "aria-label": "Analyse de l’écran" }, skeletons(1, 150));
  let asked = 0;
  async function load() {
    const ticket = ++asked;
    try {
      const d = await api(`/staff/owner/insights/${encodeURIComponent(screen)}?days=${chosen}`);
      if (ticket !== asked) return;
      const kpi = (label, value, extra) => h("div", { class: "ib-kpi" }, h("small", null, label), h("strong", null, value), extra ?? null);
      const flat = d.total === 0;
      const header = h("header", { class: "ib-head" }, h("h2", null, ico("pulse"), d.label), periodPicker(chosen, (v) => { chosen = v; load(); }));
      // Rien d'enregistré depuis l'origine : une ligne suffit, sans repousser le travail sous des zéros.
      if (d.allTime === 0) return root.replaceChildren(header, h("p", { class: "ib-empty ib-none" }, "Aucune donnée enregistrée pour le moment. Les chiffres et les diagrammes apparaîtront dès la première entrée."));
      root.replaceChildren(
        header,
        h("div", { class: "ib-kpis" },
          kpi(`Sur ${d.days} jours`, nf(d.total), trendPill(d.deltaPct, d.total, d.previous)),
          kpi("Moyenne par jour", nf(d.average)),
          kpi("Meilleur jour", d.best ? nf(d.best.value) : "—", h("span", { class: "delta flat" }, d.best ? shortDay(d.best.day) : "Aucune activité")),
          kpi("Depuis l’origine", nf(d.allTime))),
        h("div", { class: `ib-charts${d.breakdown.length ? "" : " ib-one"}` },
          h("div", { class: "ib-chart" }, flat ? h("p", { class: "ib-empty" }, "Aucune donnée sur cette période. Le diagramme apparaîtra dès la première entrée.")
            : areaChart({ labels: d.labels.map(shortDay), height: 190, series: [{ key: "v", name: d.label, color: PALETTE[0], values: d.values }] })),
          d.breakdown.length ? h("div", { class: "ib-split" }, h("h3", null, d.byLabel), donut({ size: 132, stroke: 18,
            items: d.breakdown.map((x, i) => ({ label: word(x.label), value: x.value, color: PALETTE[i % PALETTE.length] })) })) : null));
    } catch (e) {
      if (e.stale || ticket !== asked) return;
      if (e.status === 403 || e.status === 404) return root.remove();
      root.replaceChildren(h("div", { class: "ib-head" }, h("p", { class: "note bad" }, "Statistiques indisponibles pour le moment."), h("button", { class: "btn sm", type: "button", onClick: load }, "Réessayer")));
    }
  }
  load();
  return root;
}

/** Place le bandeau sous l'en-tête de la vue ; la vue peut se redessiner, le bandeau est remis en place. */
export function attachBand(node, screen) {
  if (!screen || !prefs.band || OWN_CHARTS.has(screen)) return () => {};
  const el = band(screen);
  let alive = true;
  const place = () => {
    if (!alive || el.parentNode === node) return;
    const head = node.querySelector(":scope > .welcome");
    if (head) head.after(el); else node.prepend(el);
  };
  const observer = new MutationObserver(place);
  observer.observe(node, { childList: true });
  place();
  return () => { alive = false; observer.disconnect(); };
}
