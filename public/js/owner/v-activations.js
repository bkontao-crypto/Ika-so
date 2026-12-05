// Centre de contrôle Superadmin : quatre commandes canoniques, les autres réglages restent dans leur écran métier.
import { act, api, confirmDialog, dateTime, h, panel, pill, table } from "./ui.js";
import { mini, minis, page } from "./v-modules.js";

const STATE = {
  ready: ["ok", "Prêt à fonctionner"],
  unverified: ["warn", "Actif — non vérifié"],
  configuration_required: ["warn", "Configuration requise"],
  disabled: ["neutral", "Désactivé"],
};
const INSTRUCTIONS = "https://github.com/bkontao-crypto/Ika-so/blob/feat/task-021-centre-superadmin/AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md";
const instructionLink = () => h("a", { class: "muted small", href: INSTRUCTIONS, target: "_blank", rel: "noopener" }, "Fiche d’instruction");
const statePill = (x) => {
  const [tone, label] = STATE[x.state] ?? STATE.disabled;
  return pill(tone, label);
};

function switchRow(x, reload) {
  const next = !x.enabled;
  const locked = next && Boolean(x.blocked);
  let busy = false;
  const button = h("button", { class: `btn sm${next ? " primary" : ""}`, type: "button", disabled: locked,
    "aria-label": `${next ? "Activer" : "Désactiver"} : ${x.label}`, "data-key": x.key,
    onClick: async () => {
      if (busy) return;
      busy = true; button.disabled = true;
      const ok = await confirmDialog(`${next ? "Activer" : "Désactiver"} « ${x.label} » ?`,
        next ? "Le changement sera contrôlé et inscrit dans l’historique." : `${x.whenOff} Le changement sera inscrit dans l’historique.`,
        next ? "Activer" : "Désactiver");
      if (!ok) { busy = false; button.disabled = locked; return; }
      act(() => api(`/staff/owner/activations/${encodeURIComponent(x.key)}`, { method: "PUT", body: { enabled: next } }),
        `${x.label} : ${next ? "activé" : "désactivé"}.`, reload).finally(() => { busy = false; button.disabled = locked; });
    } }, next ? "Activer" : "Désactiver");
  return h("div", { class: "av-row" },
    h("div", { class: "grow" },
      h("div", { class: "row" }, h("b", null, x.label), statePill(x)),
      h("p", { class: "muted small" }, `Si désactivé : ${x.whenOff}`), instructionLink(),
      x.blocked ? h("p", { class: "note warn" }, x.blocked) : null),
    button);
}

function elsewhereRow(x) {
  return h("div", { class: "av-row" },
    h("div", { class: "grow" },
      h("div", { class: "row" }, h("b", null, x.label), statePill(x)),
      h("p", { class: "muted small" }, x.whenOff), instructionLink(),
      x.blocked ? h("p", { class: "note warn" }, x.blocked) : null),
    x.screen ? h("a", { class: "btn sm", href: x.screen }, "Ouvrir l’écran officiel") : h("span", { class: "muted small" }, "Emplacement à documenter"));
}

export const activationsView = (ctx) => page(ctx, {
  eyebrow: "PILOTAGE SUPERADMIN", title: "Centre de contrôle",
  desc: "Les six familles donnent une vue d’ensemble. Seules Commentaires, Avis, Messagerie et Collecte d’audience sont commandées ici ; chaque autre réglage garde son écran métier officiel.",
  load: () => api("/staff/owner/activations"),
  build(d, reload) {
    const centralOn = d.switches.filter((x) => x.enabled).length;
    const centralOff = d.switches.length - centralOn;
    const familyPanels = d.families.map((family) => {
      const central = d.switches.filter((x) => x.family === family);
      const elsewhere = d.elsewhereControls.filter((x) => x.family === family);
      if (!central.length && !elsewhere.length) return null;
      return panel(family, "Une seule commande officielle par fonctionnalité.",
        h("div", { class: "av-list" }, ...central.map((x) => switchRow(x, reload)), ...elsewhere.map(elsewhereRow)));
    }).filter(Boolean);
    return h("div", { class: "stack" },
      minis(mini("Commandes centralisées", String(d.switches.length)), mini("Actives — non vérifiées", String(centralOn)),
        mini("Désactivées / à configurer", String(centralOff))),
      ...familyPanels,
      panel("Vue complémentaire", "Offres, boosts, pixels et sécurité restent consultables dans leurs écrans spécialisés.",
        table([{ label: "Réglage", key: "label" }, { label: "État", key: "value" },
          { label: "Écran officiel", render: (r) => h("a", { class: "btn sm", href: r.screen }, "Ouvrir") }], d.elsewhere)),
      panel("Fournisseurs et intégrations", "État de présence de configuration uniquement ; aucune clé secrète n’est affichée et aucun test d’envoi n’est prétendu.",
        table([{ label: "Service", key: "label" }, { label: "Configuration", render: (r) => r.state === "configured" ? pill("ok", "Présente — non testée") : pill("warn", "Configuration requise") }], d.providers)),
      panel("Historique des commandes centralisées", "Les 30 dernières opérations enregistrées depuis ce centre.",
        table([{ label: "Date", render: (r) => dateTime(r.at) }, { label: "Fonction", key: "label" },
          { label: "Nouvel état", render: (r) => r.enabled ? pill("ok", "Activé") : pill("neutral", "Désactivé") }, { label: "Par", key: "by" }], d.history,
          { emptyText: "Aucune opération enregistrée." })),
      panel("Éléments sans interrupteur / réglages incomplets", "Ils ne sont pas transformés en commandes sans validation métier.",
        h("div", { class: "stack" }, h("p", { class: "small" }, d.withoutSwitch.join(" · ")),
          h("p", { class: "note warn" }, d.withoutEffect.join(" ; ")))));
  },
});
