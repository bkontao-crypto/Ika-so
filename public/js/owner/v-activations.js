// Centre de contrôle Superadmin : une commande officielle par fonction, états vérifiés, assistant guidé.
// Les autres réglages restent dans leur écran métier : la fiche affiche leur état et y renvoie.
import { act, api, confirmDialog, dateTime, h, panel, pill, table, openDrawer, closeDrawer } from "./ui.js";
import { mini, minis, page } from "./v-modules.js";

const STATE = {
  ready: ["ok", "Prêt — contrôle effectué"],
  unverified: ["warn", "Actif — non vérifié"],
  configuration_required: ["warn", "Configuration requise"],
  blocked_by_dependency: ["bad", "Bloqué par une dépendance"],
  disabled: ["neutral", "Désactivé"],
  error: ["bad", "Erreur / indisponible"],
};
const INSTRUCTIONS = "https://github.com/bkontao-crypto/Ika-so/blob/main/AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md";
const statePill = (x) => { const [tone, label] = STATE[x.state] ?? STATE.unverified; return pill(tone, label); };

const instructionLink = () => h("a", { class: "muted small", href: INSTRUCTIONS, target: "_blank", rel: "noopener" }, "Fiche d’instruction");

const checkPill = (c) => {
  const tone = c.status === "ok" ? "ok" : c.status === "unavailable" ? "bad" : c.status === "unverified" ? "neutral" : "warn";
  return pill(tone, `${c.id} : ${c.status}`);
};

/** Fiche détaillée d'un module (tiroir accessible au clavier, fermeture par Échap). */
function openSheet(x, reload) {
  const body = h("div", { class: "stack" });
  const fill = () => {
    const guideBox = h("div", { class: "stack" });
    const runVerify = async () => {
      guideBox.replaceChildren(h("p", { class: "muted small" }, "Contrôle en cours…"));
      try {
        const r = await api(`/staff/owner/activations/${encodeURIComponent(x.key)}/verify`, { method: "POST", body: {} });
        guideBox.replaceChildren(
          h("p", { class: "small" }, `Dernier contrôle : ${dateTime(r.verifiedAt)}`),
          h("div", { class: "ec-chips" }, ...r.checks.map(checkPill)),
          h("p", { class: "muted small" }, "Ces contrôles sont locaux (configuration et base). Aucun fournisseur n’a été appelé, aucune opération commerciale n’a été déclenchée."));
      } catch (e) { guideBox.replaceChildren(h("p", { class: "note bad" }, e.message || "Contrôle impossible.")); }
    };
    body.replaceChildren(
      h("div", { class: "row" }, statePill(x), instructionLink()),
      h("p", { class: "muted small" }, x.description),
      h("p", { class: "small" }, h("b", null, "Commande officielle : "), x.central ? "ce Centre de contrôle" : "écran métier",
        x.screen ? h("a", { class: "btn sm", href: x.screen }, "Ouvrir l’écran officiel") : null),
      h("p", { class: "small muted" }, `Source de vérité : ${x.sourceOfTruth}`),
      x.whenOff ? h("p", { class: "small" }, h("b", null, "Si désactivé : "), x.whenOff) : null,
      x.blocked ? h("p", { class: "note warn" }, x.blocked) : null,
      x.closedDependencies?.length ? h("p", { class: "note bad" }, `Dépendance fermée : ${x.closedDependencies.map((d) => d.label).join(", ")}.`) : null,
      h("h3", { class: "tiny muted" }, "Prérequis obligatoires"),
      x.requires.length ? h("ul", { class: "ec-lines" }, ...x.requires.map((r) => h("li", { class: "small" },
        h("b", null, r.met === false ? "✗ " : r.met === true ? "✓ " : "• "), r.label,
        r.detail ? h("span", { class: "muted" }, ` — ${r.detail}`) : null))) : h("p", { class: "muted small" }, "Aucun prérequis obligatoire."),
      x.protections?.length ? h("div", null, h("h3", { class: "tiny muted" }, "Protections maintenues"),
        h("ul", { class: "ec-lines" }, ...x.protections.map((p) => h("li", { class: "small" }, h("b", null, "🛡 "), p.label)))) : null,
      x.optional?.length ? h("div", null, h("h3", { class: "tiny muted" }, "Options facultatives (ne bloquent jamais le service)"),
        h("ul", { class: "ec-lines" }, ...x.optional.map((o) => h("li", { class: "small" },
          h("b", null, o.met === true ? "✓ " : "○ "), o.label))) ) : null,
      h("h3", { class: "tiny muted" }, "Contrôles techniques"),
      h("div", { class: "row" }, h("button", { class: "btn sm", type: "button", onClick: runVerify }, "Exécuter les contrôles")),
      guideBox,
      x.verifiedAt ? h("p", { class: "muted small" }, `Dernière vérification enregistrée : ${dateTime(x.verifiedAt)}`) : h("p", { class: "muted small" }, "Aucune vérification enregistrée : l’état ne peut pas être « Prêt »."),
      h("h3", { class: "tiny muted" }, "Réactiver / désactiver"),
      x.central ? h("div", { class: "row" }, switchButton(x, reload)) : h("p", { class: "muted small" }, "La commande se fait dans l’écran métier indiqué ci-dessus."),
    );
  };
  fill();
  openDrawer(x.label, body);
}

/** Bouton de bascule d'une commande centralisée (confirmation, anti-double clic, état attendu). */
function switchButton(x, reload, { small = true } = {}) {
  const next = !x.enabled;
  const locked = next && Boolean(x.blocked);
  let busy = false;
  const button = h("button", {
    class: `btn${small ? " sm" : ""}${next ? " primary" : ""}`, type: "button", disabled: locked,
    "aria-label": `${next ? "Activer" : "Désactiver"} : ${x.label}`, "data-key": x.key,
    onClick: async () => {
      if (busy) return;
      busy = true; button.disabled = true;
      const ok = await confirmDialog(
        `${next ? "Activer" : "Désactiver"} « ${x.label} » ?`,
        next ? "Le changement sera contrôlé (dépendances obligatoires) et inscrit dans l’historique." : `${x.whenOff} Le changement sera inscrit dans l’historique.`,
        next ? "Activer" : "Désactiver");
      if (!ok) { busy = false; button.disabled = locked; return; }
      act(
        () => api(`/staff/owner/activations/${encodeURIComponent(x.key)}`, { method: "PUT", body: { enabled: next, expected: x.enabled } }),
        `${x.label} : ${next ? "activé" : "désactivé"}.`, reload,
      ).finally(() => { busy = false; button.disabled = locked; });
    },
  }, next ? "Activer" : "Désactiver");
  return button;
}

/** Assistant guidé multi-étapes : n'affiche que les étapes réellement manquantes. */
async function openAssistant(x, reload) {
  const box = h("div", { class: "stack" }, h("p", { class: "muted small" }, "Analyse des dépendances…"));
  openDrawer(`Assistant — ${x.label}`, box);
  let plan;
  try { plan = await api(`/staff/owner/activations/${encodeURIComponent(x.key)}/guide`); }
  catch (e) { box.replaceChildren(h("p", { class: "note bad" }, e.message || "Analyse impossible.")); return; }

  const stepRow = (st) => h("li", { class: "small" },
    h("b", null, st.done === true ? "✓ " : st.blocking ? "✗ " : "○ "),
    st.label,
    st.detail ? h("div", { class: "muted small" }, st.detail) : null,
    st.screen && st.blocking && st.done !== true ? h("a", { class: "btn sm", href: st.screen, onClick: () => closeDrawer() }, "Ouvrir l’écran officiel") : null);

  const blocking = plan.steps.filter((s) => s.blocking);
  const options = plan.steps.filter((s) => !s.blocking);
  const missing = plan.missing;

  const reason = h("input", { class: "input", type: "text", maxlength: "300", placeholder: "Motif (facultatif, conservé dans l’historique)" });
  const confirmBox = h("label", { class: "field" }, h("input", { type: "checkbox" }),
    " Je confirme cette activation à impact commercial ou financier.");
  const confirmInput = confirmBox.querySelector("input");

  const activateBtn = h("button", {
    class: "btn primary", type: "button", disabled: !plan.ready || plan.enabled,
    onClick: async () => {
      activateBtn.disabled = true;
      try {
        await api(`/staff/owner/activations/${encodeURIComponent(x.key)}/activate`, {
          method: "POST",
          body: { confirm: confirmInput.checked === true, reason: reason.value.trim() || null },
        });
        closeDrawer();
        await reload?.();
      } catch (e) {
        box.prepend(h("p", { class: "note bad" }, e.message || "Activation non effectuée."));
        activateBtn.disabled = false;
      }
    },
  }, plan.enabled ? "Déjà activé" : "Activer maintenant");

  box.replaceChildren(
    h("div", { class: "row" }, statePill(plan), plan.verifiedAt ? h("span", { class: "muted small" }, `Vérifié : ${dateTime(plan.verifiedAt)}`) : null),
    h("p", { class: "small" }, plan.description),
    plan.blocked ? h("p", { class: "note warn" }, plan.blocked) : null,
    h("h3", { class: "tiny muted" }, `Étapes obligatoires (${blocking.length - missing.length}/${blocking.length} remplies)`),
    blocking.length ? h("ul", { class: "ec-lines" }, ...blocking.map(stepRow)) : h("p", { class: "small" }, "Aucune étape obligatoire définie."),
    options.length ? h("div", null,
      h("h3", { class: "tiny muted" }, "Options facultatives"),
      h("ul", { class: "ec-lines" }, ...options.map(stepRow)),
      h("p", { class: "muted small" }, "Une option absente ne bloque jamais le service de base.")) : null,
    missing.length ? h("p", { class: "note warn" }, `${missing.length} étape(s) obligatoire(s) restante(s) : l’activation est refusée tant qu’elles ne sont pas remplies.`) : h("p", { class: "note" }, "Toutes les étapes obligatoires sont remplies."),
    h("div", { class: "stack" }, h("label", { class: "field" }, "Motif", reason),
      plan.confirmationRequired ? confirmBox : null,
      h("div", { class: "row" }, activateBtn,
        h("button", { class: "btn sm", type: "button", onClick: () => openAssistant(x, reload) }, "Relancer l’analyse"))),
    h("p", { class: "muted small" }, "L’activation exécute les contrôles puis écrit par le service d’origine. Aucune donnée métier n’est supprimée."),
  );
}

function centralRow(x, reload) {
  return h("div", { class: "av-row" },
    h("div", { class: "grow" },
      h("div", { class: "row" }, h("b", null, x.label), statePill(x)),
      h("p", { class: "muted small" }, `Si désactivé : ${x.whenOff ?? "—"}`),
      x.requires?.filter((r) => r.capability).length
        ? h("p", { class: "muted small" }, `Dépend de : ${x.requires.filter((r) => r.capability).map((r) => r.label).join(", ")}`) : null,
      instructionLink(),
      x.blocked ? h("p", { class: "note warn" }, x.blocked) : null,
      x.closedDependencies?.length ? h("p", { class: "note bad" }, `Dépendance fermée : ${x.closedDependencies.map((d) => d.label).join(", ")}`) : null),
    h("div", { class: "row" },
      h("button", { class: "btn sm", type: "button", onClick: () => openSheet(x, reload) }, "Fiche"),
      h("button", { class: "btn sm", type: "button", onClick: () => openAssistant(x, reload) }, "Assistant"),
      switchButton(x, reload)));
}

function elsewhereRow(x, reload) {
  return h("div", { class: "av-row" },
    h("div", { class: "grow" },
      h("div", { class: "row" }, h("b", null, x.label), statePill(x)),
      h("p", { class: "muted small" }, x.whenOff ?? x.description),
      x.requires?.filter((r) => r.capability).length
        ? h("p", { class: "muted small" }, `Dépend de : ${x.requires.filter((r) => r.capability).map((r) => r.label).join(", ")}`) : null,
      instructionLink(),
      x.blocked ? h("p", { class: "note warn" }, x.blocked) : null,
      x.closedDependencies?.length ? h("p", { class: "note bad" }, `Dépendance fermée : ${x.closedDependencies.map((d) => d.label).join(", ")}`) : null),
    h("div", { class: "row" },
      h("button", { class: "btn sm", type: "button", onClick: () => openSheet(x, reload) }, "Fiche"),
      x.screen ? h("a", { class: "btn sm", href: x.screen }, "Écran officiel") : h("span", { class: "muted small" }, "Emplacement à documenter")));
}

export const activationsView = (ctx) => page(ctx, {
  eyebrow: "PILOTAGE SUPERADMIN", title: "Centre de contrôle",
  desc: "Une seule commande officielle par fonction. Chaque état provient de contrôles réels ; une activation est refusée si une dépendance obligatoire est fermée.",
  load: () => api("/staff/owner/activations"),
  build(d, reload) {
    const all = d.capabilities ?? [...d.switches, ...d.elsewhereControls];
    const count = (s) => all.filter((x) => x.state === s).length;
    const centralOn = d.switches.filter((x) => x.enabled).length;

    const familyPanels = d.families.map((family) => {
      const central = d.switches.filter((x) => x.family === family);
      const elsewhere = d.elsewhereControls.filter((x) => x.family === family);
      if (!central.length && !elsewhere.length) return null;
      return panel(family, "Commande centrale quand elle existe ; sinon renvoi vers l’écran métier officiel.",
        h("div", { class: "av-list" }, ...central.map((x) => centralRow(x, reload)), ...elsewhere.map((x) => elsewhereRow(x, reload))));
    }).filter(Boolean);

    return h("div", { class: "stack" },
      minis(
        mini("Commandes centralisées", String(d.switches.length), `${centralOn} active(s)`),
        mini("Prêtes — contrôlées", String(count("ready"))),
        mini("Non vérifiées", String(count("unverified"))),
        mini("Configuration / dépendance", String(count("configuration_required") + count("blocked_by_dependency"))),
        mini("Erreurs", String(count("error"))),
      ),
      d.registryProblems?.length
        ? h("p", { class: "note bad" }, `Registre incohérent : ${d.registryProblems.join(" · ")}`) : null,
      ...familyPanels,
      panel("Matrice des dépendances", "Chaque dépendance est justifiée par le registre serveur (server/lib/capabilities.js), pas par l’écran.",
        table([
          { label: "Module", key: "label" },
          { label: "Obligatoire", render: (r) => r.requires.filter((x) => x.capability).map((x) => x.label).join(", ") || "—" },
          { label: "Facultatif", render: (r) => r.optional.map((x) => x.label).join(", ") || "—" },
          { label: "Protections", render: (r) => r.protections.join(", ") || "—" },
          { label: "Ordre", render: (r) => r.closure.length ? r.closure.join(" → ") : "—" },
        ], d.matrix ?? [], { emptyText: "Aucune dépendance déclarée." })),
      panel("Vue complémentaire", "Offres, boosts, pixels et sécurité restent consultables dans leurs écrans spécialisés.",
        table([{ label: "Réglage", key: "label" }, { label: "État", key: "value" },
          { label: "Écran officiel", render: (r) => h("a", { class: "btn sm", href: r.screen }, "Ouvrir") }], d.elsewhere)),
      panel("Fournisseurs et intégrations", " Présence de configuration seulement : aucune clé secrète n’est affichée et aucun test d’envoi n’est prétendu.",
        table([{ label: "Service", key: "label" },
          { label: "Détail", render: (r) => h("span", { class: "small muted" }, r.detail ?? "—") },
          { label: "Configuration", render: (r) => r.state === "configured" ? pill("ok", "Présente — non testée") : pill("warn", "Configuration requise") }], d.providers)),
      panel("Historique des commandes centralisées", "Les 30 dernières opérations enregistrées depuis ce centre.",
        table([{ label: "Date", render: (r) => dateTime(r.at) }, { label: "Fonction", key: "label" },
          { label: "Nouvel état", render: (r) => r.enabled ? pill("ok", "Activé") : pill("neutral", "Désactivé") },
          { label: "Mode", render: (r) => r.guided ? pill("info", "Assistant") : h("span", { class: "muted small" }, "Direct") },
          { label: "Par", key: "by" }], d.history, { emptyText: "Aucune opération enregistrée." })),
      panel("Éléments sans interrupteur", "Chacun est classé : il n’est pas transformé en commande sans validation métier.",
        h("div", { class: "stack" }, ...d.withoutSwitch.map((x) => h("div", { class: "small" },
          h("b", null, x.label), " — ", h("span", { class: "muted" }, `${x.decision} : ${x.why}`))))),
      panel("Réglages sans effet : décision", "Feuille de route §7 : raccorder ou retirer proprement, sans créer de commande trompeuse.",
        h("div", { class: "stack" }, ...d.withoutEffect.map((x) => h("div", { class: "small" },
          h("b", null, x.label), h("div", { class: "muted" }, x.decision))))));
  },
});
