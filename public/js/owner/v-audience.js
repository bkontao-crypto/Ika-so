// Clients & prospects (Super Administrateur) : qui sont les membres, ce qu'ils cherchent et qui relancer.
// Données réelles en lecture seule ; aucun e-mail ni téléphone ici (la fiche du compte reste la référence).
import { api, h, ico, panel, table, nf, fcfa, ago, shortDay, areaChart, bars, skeletons, errorBox, empty, toast, fail } from "./ui.js";
import { prefs } from "./controls.js";
import { donut, funnelChart, heatmap, pairBars } from "./charts-modern.js";
import { periodPicker, trendPill, word, PALETTE } from "./insight-band.js";

const slices = (rows) => rows.map((x, i) => ({ label: word(x.label), value: x.value, color: PALETTE[i % PALETTE.length] }));

function followButton(r) {
  const button = h("button", { class: "btn sm", type: "button", title: "Ajouter au pipeline avec une relance dans 2 jours", onClick: async () => {
    button.disabled = true;
    try {
      const out = await api(`/staff/owner/audience/${encodeURIComponent(r.id)}/follow`, { method: "POST", body: { days: 2 } });
      button.textContent = "Suivi ✓";
      toast(`${r.name} : ${out.created ? "ajouté au pipeline" : "relance mise à jour"}, à relancer le ${out.followUpAt.split("-").reverse().join("/")}.`);
    } catch (e) { button.disabled = false; fail(e); }
  } }, "Suivre");
  return button;
}

export function audienceView(ctx) {
  const root = h("div", { class: "view" });
  let days = prefs.period;
  const head = () => h("div", { class: "welcome" }, h("div", null, h("div", { class: "eyebrow" }, "CLIENTS & CROISSANCE"), h("h1", null, "Clients & prospects"),
    h("p", null, "Qui sont vos membres, ce qu’ils cherchent, et qui relancer en priorité.")),
  h("div", { class: "actions" }, periodPicker(days, (v) => { days = v; load(); })));
  async function load() {
    root.replaceChildren(head(), skeletons(3, 150));
    try { draw(await api(`/staff/owner/audience?days=${days}`)); }
    catch (e) { if (!e.stale) root.replaceChildren(head(), errorBox(e.message, load)); }
  }
  function draw(d) {
    const t = d.totals;
    const share = (n) => `${t.members ? Math.round((n / t.members) * 100) : 0} % des membres`;
    const kpi = (icon, label, value, extra) => h("div", { class: "card au-kpi" }, h("span", { class: "cc-family-ico" }, ico(icon)), h("small", null, label), h("strong", null, nf(value)), extra);
    const note = (text) => h("span", { class: "delta flat" }, text);
    const cohortRows = d.cohorts.map((c) => h("tr", null, h("th", { scope: "row" }, `${c.month.slice(5)}/${c.month.slice(0, 4)}`), h("td", { class: "num" }, nf(c.size)),
      c.active.map((n) => { const pct = c.size ? Math.round((n / c.size) * 100) : 0; const td = h("td", { class: "au-co" }, n ? `${pct} %` : "—"); if (n) td.style.setProperty("--v", String(0.12 + (pct / 100) * 0.55)); return td; })));
    root.replaceChildren(head(),
      h("section", { class: "au-kpis" },
        kpi("users", "Membres", t.members, note("Hors personnel")),
        kpi("plus", `Nouveaux · ${d.days} j`, t.new, trendPill(t.newDeltaPct, t.new, 0)),
        kpi("pulse", "Actifs sur la période", t.active, note(share(t.active))),
        kpi("star", "Clients potentiels", t.interested, note(share(t.interested))),
        kpi("clock", "En sommeil", t.dormant, note(share(t.dormant))),
        kpi("eye", "Visiteurs mesurés", t.visitors, note("Selon leur consentement"))),
      h("section", { class: "au-grid" },
        panel("Nouvelles inscriptions", "Par jour", d.signups.some(Boolean)
          ? areaChart({ labels: d.labels.map(shortDay), height: 230, series: [{ key: "s", name: "Inscriptions", color: PALETTE[2], values: d.signups }] })
          : empty("Aucune inscription sur la période.", "users")),
        panel("Parcours des nouveaux membres", `Inscrits sur ${d.days} jours · ${nf(d.paidInCohort)} ont payé`, funnelChart({ steps: d.funnel.map((x, i) => ({ ...x, color: PALETTE[i % PALETTE.length] })) }))),
      panel("Clients potentiels à relancer", `Score = visite ×${d.weights.visits}, conversation ×${d.weights.threads}, contact ×${d.weights.contacts}, alerte ×${d.weights.searches}, favori ×${d.weights.favorites}, sur ${d.days} jours. Ouvrez la fiche pour le détail.`,
        table([
          { label: "Membre", render: (r) => h("button", { class: "au-name", type: "button", onClick: () => ctx.go(`#/users/${encodeURIComponent(r.id)}`) }, r.name) },
          { label: "Score", num: true, render: (r) => h("span", { class: "au-score" }, nf(r.score)) },
          { label: "Visites", num: true, key: "visits" }, { label: "Discussions", num: true, key: "threads" }, { label: "Contacts", num: true, key: "contacts" },
          { label: "Alertes", num: true, key: "searches" }, { label: "Favoris", num: true, key: "favorites" },
          { label: "S’intéresse à", render: (r) => [r.category, r.neighborhood].filter(Boolean).join(" · ") || "—" },
          { label: "Dernier signe", render: (r) => ago(r.lastSignal) },
          { label: "Suivi", render: (r) => followButton(r) },
        ], d.prospects, { emptyText: "Aucun membre n’a encore montré d’intérêt sur cette période." })),
      h("section", { class: "au-grid" },
        panel("Demande face à l’offre, par quartier", "Signaux d’intérêt et annonces publiées", pairBars(d.demandPlaces.map((x) => ({ label: x.label, a: x.demand, b: x.supply })), { a: "Demande", b: "Offre" })),
        panel("Budgets observés", "Prix des annonces qui intéressent (FCFA)", d.budgets.length ? table([
          { label: "Recherche", render: (r) => h("span", null, h("b", null, word(r.label)), h("small", null, ` · ${nf(r.signals)} signaux`)) },
          { label: "Bas", num: true, render: (r) => fcfa(r.low) }, { label: "Médian", num: true, render: (r) => h("b", null, fcfa(r.median)) }, { label: "Haut", num: true, render: (r) => fcfa(r.high) },
        ], d.budgets) : empty("Pas encore assez de signaux.", "wallet"))),
      h("section", { class: "au-grid au-three" },
        panel("Types de biens recherchés", null, donut({ caption: "signaux", items: slices(d.demandCategories) })),
        panel("Appareils", "Audience mesurée", donut({ caption: "actions", items: slices(d.devices) })),
        panel("Provenance", "Audience mesurée", d.sources.length ? bars(d.sources.map((x) => ({ label: word(x.label), value: x.value }))) : empty("Aucune mesure.", "globe"))),
      panel("Quand vos membres sont actifs", "Jour et heure (heure du Mali) : le meilleur moment pour écrire ou publier", heatmap(d.heat)),
      panel("Fidélité par mois d’inscription", "Part des inscrits qui se connectent le mois même (M) puis les mois suivants",
        cohortRows.length ? h("div", { class: "tablewrap" }, h("table", null, h("thead", null, h("tr", null, ["Inscrits en", "Comptes", "M", "M+1", "M+2", "M+3", "M+4", "M+5"].map((x) => h("th", null, x)))), h("tbody", null, cohortRows))) : empty("Pas encore d’historique.", "clock")));
  }
  load();
  return root;
}
