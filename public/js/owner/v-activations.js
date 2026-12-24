// Centre de contrôle Superadmin : une commande officielle par fonction, états vérifiés, assistant guidé.
// Les autres réglages restent dans leur écran métier : la fiche affiche leur état et y renvoie.
// Aucune ressource externe : toute l'aide est donnée dans la fiche, sans lien hors du site.
import { act, api, confirmDialog, dateTime, h, ico, panel, pill, table, openDrawer, closeDrawer } from "./ui.js";
import { page } from "./v-modules.js";

const STATE = {
  ready: ["ok", "Prêt — contrôle effectué"],
  unverified: ["warn", "Actif — non vérifié"],
  configuration_required: ["warn", "Configuration requise"],
  blocked_by_dependency: ["bad", "Bloqué par une dépendance"],
  disabled: ["neutral", "Désactivé"],
  error: ["bad", "Erreur / indisponible"],
};
const statePill = (x) => { const [tone, label] = STATE[x.state] ?? STATE.unverified; return pill(tone, label); };

/** Filtres d'état : ils se partagent toutes les fonctions, leur somme égale donc « Toutes ». */
const STATE_FILTERS = [
  ["all", "Toutes les fonctions", "grid", () => true],
  ["ready", "Prêtes", "check", (x) => x.state === "ready"],
  ["unverified", "À vérifier", "clock", (x) => x.state === "unverified"],
  ["setup", "À configurer", "gear", (x) => x.state === "configuration_required" || x.state === "blocked_by_dependency"],
  ["disabled", "Désactivées", "x", (x) => x.state === "disabled"],
  ["error", "En erreur", "alert", (x) => x.state === "error"],
];
const MODE_FILTERS = [["all", "Toutes"], ["central", "Commandées ici"], ["screen", "Autre écran"]];
const FAMILY_ICONS = {
  "Comptes et accès": "users", "Annonces et communauté": "home", "Services et notifications": "bell",
  "Vérification et confiance": "shield", "Finances et offres": "wallet", "Pilotage et sécurité": "lock",
};
const SCREEN_NAMES = {
  "#/rules": "Conditions & exceptions",
  "#/payment-settings": "Réglages de paiement",
  "#/star-settings": "Badge Étoile",
  "#/customize?tab=appearance": "Personnalisation · Apparence & modules",
  "#/customize?tab=security": "Personnalisation · Sécurité",
  "#/customize?tab=services": "Personnalisation · Services et consentement",
  "#/payments": "Paiements",
  "#/alerts": "Alertes",
  "#/mfa": "Double authentification",
};
const screenName = (hash) => SCREEN_NAMES[hash] ?? "Écran métier";

const CHECK_NAMES = {
  db: "Base de données", tables: "Tables nécessaires", payment_provider: "Fournisseur de paiement", payment_secret: "Secret de webhook",
  https_public_url: "Adresse publique HTTPS", whatsapp_token: "Jeton WhatsApp", whatsapp_phone: "Numéro WhatsApp",
  whatsapp_template: "Modèle WhatsApp", analytics_env: "Autorisation de l’hébergeur", rules_setting: "Réglages officiels",
};
const CHECK_STATUS = { ok: "réussi", missing: "absent", invalid: "invalide", unavailable: "indisponible", unverified: "non vérifié" };
const checkName = (id) => CHECK_NAMES[id] ?? id;
const checkPill = (c) => {
  const tone = c.status === "ok" ? "ok" : c.status === "unavailable" ? "bad" : c.status === "unverified" ? "neutral" : "warn";
  return pill(tone, `${checkName(c.id)} : ${CHECK_STATUS[c.status] ?? c.status}`);
};

// Choix d'affichage conservés pendant la session : un rechargement après commande ne les perd pas.
const view = { state: "all", mode: "all", query: "", tab: "functions" };
const plain = (text) => String(text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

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
    body.replaceChildren(...[
      h("div", { class: "row" }, statePill(x)),
      h("p", { class: "muted small" }, x.description),
      h("p", { class: "small" }, h("b", null, "Commande officielle : "), x.central ? "ce Centre de contrôle" : screenName(x.screen),
        x.screen ? h("a", { class: "btn sm", href: x.screen, onClick: () => closeDrawer() }, "Ouvrir le réglage") : null),
      h("p", { class: "small muted cc-source" }, "Source de vérité : ", h("code", null, x.sourceOfTruth)),
      h("h3", { class: "tiny muted" }, "Marche à suivre"),
      h("ol", { class: "cc-steps small" },
        h("li", null, "Remplissez les prérequis obligatoires listés ci-dessous."),
        h("li", null, x.central ? "Activez ou désactivez la fonction en bas de cette fiche." : `Faites le réglage dans « ${screenName(x.screen)} ».`),
        h("li", null, "Exécutez les contrôles : la fonction ne passe « Prêt » que s’ils réussissent tous.")),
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
    
    ].filter(Boolean));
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
    st.label.replace(/^Contrôle : (\w+)$/, (_, id) => `Contrôle : ${checkName(id)}`),
    st.detail ? h("div", { class: "muted small" }, st.detail) : null,
    st.screen && st.blocking && st.done !== true ? h("a", { class: "btn sm", href: st.screen, onClick: () => closeDrawer() }, "Ouvrir le réglage") : null);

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

  box.replaceChildren(...[
    h("div", { class: "row" }, statePill(plan), plan.verifiedAt ? h("span", { class: "muted small" }, `Vérifié : ${dateTime(plan.verifiedAt)}`) : null),
    h("p", { class: "small" }, plan.description),
    plan.blocked ? h("p", { class: "note warn" }, plan.blocked) : null,
    h("h3", { class: "tiny muted" }, `Étapes obligatoires (${blocking.length - missing.length}/${blocking.length} remplies)`),
    blocking.length ? h("ul", { class: "ec-lines" }, ...blocking.map(stepRow)) : h("p", { class: "small" }, "Aucune étape obligatoire définie."),
    options.length ? h("div", null,
      h("h3", { class: "tiny muted" }, "Points non bloquants"),
      h("ul", { class: "ec-lines" }, ...options.map(stepRow)),
      h("p", { class: "muted small" }, "Une option absente ne bloque jamais le service de base.")) : null,
    missing.length ? h("p", { class: "note warn" }, `${missing.length} étape(s) obligatoire(s) restante(s) : l’activation est refusée tant qu’elles ne sont pas remplies.`) : h("p", { class: "note" }, "Toutes les étapes obligatoires sont remplies."),
    h("div", { class: "stack" }, h("label", { class: "field" }, "Motif", reason),
      plan.confirmationRequired ? confirmBox : null,
      h("div", { class: "row" }, activateBtn,
        h("button", { class: "btn sm", type: "button", onClick: () => openAssistant(x, reload) }, "Relancer l’analyse"))),
    h("p", { class: "muted small" }, "L’activation exécute les contrôles puis écrit par le service d’origine. Aucune donnée métier n’est supprimée."),
  
  ].filter(Boolean));
}

/** Interrupteur de la carte : même confirmation et même appel que le bouton de la fiche. */
function toggle(x, reload) {
  const button = switchButton(x, reload);
  button.className = "cc-switch";
  button.setAttribute("role", "switch");
  button.setAttribute("aria-checked", x.enabled ? "true" : "false");
  button.title = x.blocked && !x.enabled ? x.blocked : `${x.enabled ? "Désactiver" : "Activer"} : ${x.label}`;
  button.replaceChildren(h("span", { "aria-hidden": "true" }));
  return button;
}

function functionCard(x, reload) {
  const needs = x.requires?.filter((r) => r.capability) ?? [];
  return h("article", { class: `cc-card state-${x.state}`, "data-key": x.key },
    h("header", { class: "cc-card-head" },
      h("h3", null, x.label),
      x.central
        ? h("div", { class: "cc-toggle" }, h("small", null, x.enabled ? "Activé" : "Désactivé"), toggle(x, reload))
        : h("span", { class: "cc-ro" }, x.enabled ? "Activé" : "Désactivé")),
    statePill(x),
    h("p", { class: "cc-desc" }, x.description),
    x.whenOff ? h("p", { class: "cc-off" }, h("b", null, "Si désactivé : "), x.whenOff) : null,
    needs.length ? h("p", { class: "cc-off" }, h("b", null, "Dépend de : "), needs.map((r) => r.label).join(", ")) : null,
    x.blocked ? h("p", { class: "note warn" }, x.blocked) : null,
    x.closedDependencies?.length ? h("p", { class: "note bad" }, `Dépendance fermée : ${x.closedDependencies.map((d) => d.label).join(", ")}`) : null,
    h("footer", { class: "cc-card-foot" },
      h("span", { class: "cc-where" }, x.central ? "Commandée ici" : screenName(x.screen)),
      h("div", { class: "cc-actions" },
        h("button", { class: "btn sm", type: "button", onClick: () => openSheet(x, reload) }, "Fiche"),
        x.central
          ? h("button", { class: "btn sm", type: "button", onClick: () => openAssistant(x, reload) }, "Assistant")
          : x.screen ? h("a", { class: "btn sm primary", href: x.screen }, "Régler") : null)));
}

/** Liste des fonctions : filtres, recherche et familles. Seule la grille est redessinée pendant la saisie. */
function functionsTab(d, all, reload, filters) {
  const results = h("div", { class: "cc-families", "aria-live": "polite" });
  const draw = () => {
    const match = STATE_FILTERS.find(([id]) => id === view.state)?.[3] ?? (() => true);
    const q = plain(view.query.trim());
    const shown = all.filter((x) => match(x)
      && (view.mode === "all" || (view.mode === "central") === x.central)
      && (!q || plain(`${x.label} ${x.description} ${x.family} ${x.whenOff ?? ""}`).includes(q)));
    const groups = d.families.map((family) => [family, shown.filter((x) => x.family === family)]).filter(([, items]) => items.length);
    results.replaceChildren(...(groups.length ? groups.map(([family, items]) => h("section", { class: "cc-family" },
      h("header", null, h("span", { class: "cc-family-ico" }, ico(FAMILY_ICONS[family] ?? "grid")), h("h2", null, family),
        h("span", { class: "cc-count" }, `${items.length} fonction${items.length > 1 ? "s" : ""}`)),
      h("div", { class: "cc-grid" }, ...items.map((x) => functionCard(x, reload)))))
      : [h("div", { class: "card panel cc-none" }, h("p", null, "Aucune fonction ne correspond à ces filtres."),
        h("button", { class: "btn sm", type: "button", onClick: () => filters.reset() }, "Tout afficher"))]));
  };

  const search = h("input", { class: "input", type: "search", value: view.query, placeholder: "Rechercher une fonction…", "aria-label": "Rechercher une fonction",
    onInput: (e) => { view.query = e.target.value; draw(); } });
  search.value = view.query;
  const modes = MODE_FILTERS.map(([id, label]) => h("button", { type: "button", "data-mode": id, "aria-pressed": String(view.mode === id),
    onClick: () => { view.mode = id; modes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === id))); draw(); } }, label));

  filters.draw = draw;
  filters.reset = () => {
    view.query = ""; search.value = ""; view.mode = "all";
    modes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === "all")));
    filters.select("all");
  };
  draw();
  return h("div", { class: "stack" },
    h("div", { class: "cc-toolbar" }, h("div", { class: "cc-search" }, search),
      h("div", { class: "cc-seg", role: "group", "aria-label": "Lieu de la commande" }, ...modes)),
    results);
}

/** Vérifie une à une les fonctions activées (les écritures du journal ne doivent pas se chevaucher). */
function verifyAllButton(all, reload) {
  const targets = all.filter((x) => x.enabled);
  const button = h("button", { class: "btn primary", type: "button", disabled: !targets.length }, ico("refresh"), h("span", null, "Tout vérifier"));
  button.addEventListener("click", async () => {
    button.disabled = true;
    const label = button.querySelector("span");
    let failed = 0;
    for (const [i, x] of targets.entries()) {
      label.textContent = `Contrôle ${i + 1}/${targets.length}…`;
      try { await api(`/staff/owner/activations/${encodeURIComponent(x.key)}/verify`, { method: "POST", body: {} }); } catch { failed += 1; }
    }
    await act(async () => { if (failed) throw new Error(`${failed} contrôle(s) impossible(s) à exécuter.`); }, `${targets.length} fonction(s) contrôlée(s).`);
    reload();
  });
  return button;
}

const dependenciesTab = (d) => panel("Matrice des dépendances", "Chaque dépendance est justifiée par le registre du serveur, pas par l’écran.",
  table([
    { label: "Module", key: "label" },
    { label: "Obligatoire", render: (r) => r.requires.filter((x) => x.capability).map((x) => x.label).join(", ") || "—" },
    { label: "Facultatif", render: (r) => r.optional.map((x) => x.label).join(", ") || "—" },
    { label: "Protections", render: (r) => r.protections.join(", ") || "—" },
    { label: "Ordre d’activation", render: (r) => r.closure.map((id) => d.matrix.find((m) => m.key === id)?.label ?? id).join(" → ") || "—" },
  ], d.matrix ?? [], { emptyText: "Aucune dépendance déclarée." }));

const servicesTab = (d) => [
  panel("Fournisseurs et intégrations", "Présence de configuration seulement : aucune clé secrète n’est affichée et aucun envoi n’est testé.",
    table([{ label: "Service", key: "label" },
      { label: "Détail", render: (r) => h("span", { class: "small muted" }, r.detail ?? "—") },
      { label: "Configuration", render: (r) => r.state === "configured" ? pill("ok", "Présente — non testée") : pill("warn", "Configuration requise") }], d.providers)),
  panel("Réglages liés", "Offres, boosts, pixels et sécurité se modifient dans leurs écrans spécialisés.",
    table([{ label: "Réglage", key: "label" }, { label: "État", key: "value" },
      { label: "Écran", render: (r) => h("a", { class: "btn sm", href: r.screen }, screenName(r.screen)) }], d.elsewhere)),
];

const historyTab = (d) => panel("Historique des commandes", "Les 30 dernières opérations enregistrées depuis ce centre.",
  table([{ label: "Date", render: (r) => dateTime(r.at) }, { label: "Fonction", key: "label" },
    { label: "Nouvel état", render: (r) => r.enabled ? pill("ok", "Activé") : pill("neutral", "Désactivé") },
    { label: "Mode", render: (r) => r.guided ? pill("info", "Assistant") : h("span", { class: "muted small" }, "Direct") },
    { label: "Par", key: "by" }], d.history, { emptyText: "Aucune opération enregistrée." }));

const otherTab = (d) => [
  panel("Éléments sans interrupteur", "Chacun est classé : il n’est pas transformé en commande sans validation métier.",
    h("ul", { class: "ec-lines" }, ...d.withoutSwitch.map((x) => h("li", { class: "small" },
      h("b", null, x.label), h("span", { class: "muted" }, x.why))))),
  panel("Réglages sans effet : décision", "Raccordés ailleurs ou laissés tels quels, sans créer de commande trompeuse.",
    h("ul", { class: "ec-lines" }, ...d.withoutEffect.map((x) => h("li", { class: "small" },
      h("b", null, x.label), h("span", { class: "muted" }, x.decision))))),
];

const TABS = [["functions", "Fonctions"], ["dependencies", "Dépendances"], ["services", "Fournisseurs & réglages"], ["history", "Historique"], ["other", "Sans interrupteur"]];

export const activationsView = (ctx) => page(ctx, {
  eyebrow: "PILOTAGE SUPERADMIN", title: "Centre des activations",
  desc: "Une seule commande officielle par fonction. Chaque état provient de contrôles réels ; une activation est refusée si une dépendance obligatoire est fermée.",
  load: () => api("/staff/owner/activations"),
  actions: (d, reload) => verifyAllButton(d.capabilities, reload),
  build(d, reload) {
    const all = d.capabilities;
    const filters = {};
    const content = h("div", { class: "stack", role: "tabpanel" });

    const stats = STATE_FILTERS.map(([id, label, icon, match]) => h("button", {
      class: `cc-stat cc-stat-${id}`, type: "button", "data-state": id,
      onClick: () => filters.select(id),
    }, h("span", { class: "cc-stat-ico" }, ico(icon)), h("strong", null, String(all.filter(match).length)), h("small", null, label)));
    const paintStats = () => stats.forEach((b) => b.setAttribute("aria-pressed", String(view.tab === "functions" && b.dataset.state === view.state)));

    const tabs = TABS.map(([id, label]) => h("button", { class: "cc-tab", type: "button", role: "tab", "data-tab": id, onClick: () => show(id) }, label));
    const show = (id) => {
      view.tab = id;
      tabs.forEach((b) => { b.classList.toggle("active", b.dataset.tab === id); b.setAttribute("aria-selected", String(b.dataset.tab === id)); });
      const body = { functions: () => functionsTab(d, all, reload, filters), dependencies: () => dependenciesTab(d),
        services: () => servicesTab(d), history: () => historyTab(d), other: () => otherTab(d) }[id]();
      content.replaceChildren(...[].concat(body));
      paintStats();
    };
    filters.select = (id) => {
      view.state = id;
      if (view.tab !== "functions") show("functions"); else { filters.draw(); paintStats(); }
    };
    show(view.tab);

    const ready = all.filter((x) => x.enabled && x.state === "ready").length;
    const active = all.filter((x) => x.enabled).length;
    return h("div", { class: "stack" },
      h("div", { class: "cc-stats" }, ...stats),
      h("div", { class: "card cc-progress" },
        h("div", null, h("b", null, `${ready} sur ${active} fonctions activées sont vérifiées`),
          h("small", null, `${all.length} fonctions au total · ${d.switches.length} commandées ici, ${d.elsewhereControls.length} depuis leur écran`)),
        h("progress", { max: String(active || 1), value: String(ready), "aria-label": "Fonctions activées vérifiées" })),
      d.registryProblems?.length ? h("p", { class: "note bad" }, `Registre incohérent : ${d.registryProblems.join(" · ")}`) : null,
      h("div", { class: "cc-tabs", role: "tablist" }, ...tabs),
      content);
  },
});
