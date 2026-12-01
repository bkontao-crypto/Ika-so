// Retraits (Phase 5, lot 5, TASK-014 étape 3, cahier d'ordonnance §20.1 et §22) : interrupteurs, seuils, demandes et décisions de l'équipe.
// Rien ne se décide dans le navigateur : montant, statut, solde, droits, seconde validation et auteur sont revérifiés par le serveur à chaque appel.
// Chaque écriture passe par une boîte de confirmation et part avec la confirmation explicite attendue par le serveur. Aucun paiement ne part d'ici :
// le versement manuel ENREGISTRE un paiement que l'équipe a déjà fait hors plateforme (référence de transaction obligatoire).
// PayDunya PUSH est réservé à Orange Money Mali ; aucune requête réseau n'est possible en mode test.
import { api, h, panel, pill, errorBox, table, skeletons, toast, fail, confirmDialog, formDialog, openDrawer } from "./ui.js";
import { whenText } from "./journal-format.js";
import { brand } from "../core/brand.js";
import {
  ACTION_LABEL, EVENT_LABEL, FILTERS, METHOD_STATUS_LABEL, METHOD_STATUS_TONE, STATUS_LABEL, STATUS_TONE,
  fromMinor, money, needsSecond, parseFee, rowActions, toMinor, unitLabel,
} from "../core/payout-format.js";

const OPEN_GENERAL = "Les apporteurs actifs pourront enregistrer un moyen de paiement et demander le versement de leur solde disponible à réclamer. Avant d'ouvrir : avez-vous la confirmation d'un comptable ou d'un juriste au Mali sur le versement de commissions et sur la déclaration de ces revenus, et la reprise des commissions a-t-elle été exécutée ? Sans elle, les soldes sont incomplets. Aucun versement n'a lieu tant que le mode manuel reste fermé.";
const CLOSE_GENERAL = "Plus aucun moyen de paiement ni aucune demande ne pourra être enregistré, et plus aucun versement ne pourra être enregistré. Les demandes en cours restent visibles ; l'annulation par l'apporteur et le rejet par l'équipe restent possibles.";
const OPEN_MANUAL = "L'équipe pourra enregistrer un versement qu'elle a effectué elle-même hors de la plateforme (Orange Money, Wave ou Moov Money), avec la référence de la transaction. La plateforme ne paie rien : elle écrit le versement au journal financier, en ajout seul. Ce mode ne fonctionne que si les retraits sont ouverts aussi.";
const CLOSE_MANUAL = "Plus aucun versement ne pourra être enregistré. Les demandes validées restent en attente ; les rejets et les annulations restent possibles.";
const OPEN_PROVIDER = "Après validation complète, le serveur déclenchera un déboursement PayDunya vers Orange Money Mali. En mode production, il s'agit de fonds réels. Wave et Moov restent manuels. N'ouvrez ce mode qu'après les essais et la validation du compte marchand.";
const CLOSE_PROVIDER = "Aucun nouveau déboursement PayDunya ne sera lancé. Les opérations déjà soumises restent à rapprocher par Check Status.";

export function payoutsView(ctx) {
  const view = h("div", { class: "view stack" });
  const settingsBox = h("div", { class: "stack" });
  const limitsBox = h("div", { class: "grow" });
  const listBox = h("div", { class: "grow" }); // « grow » (min-width: 0) : le tableau défile dans son cadre
  let settings = { enabled: false, manual: false, provider: false, providerConfigured: false, limits: {} };
  let filter = "";

  const post = (r, action, body) => api(`/staff/economy/payouts/${encodeURIComponent(r.id)}/${action}`, { method: "POST", body: { ...body, confirm: true } });
  /** Une décision : le message du serveur s'affiche tel quel s'il refuse ; la liste se recharge dans tous les cas (l'état a pu changer). */
  async function decide(call, message) {
    try { await call(); toast(message); } catch (e) { fail(e); }
    loadList();
  }

  // ---------- Interrupteurs ----------
  const switchRow = (title, state, text, button) => h("div", { class: "stack" }, h("div", { class: "row" }, h("b", null, title), state, button), h("p", { class: "tiny muted" }, text));

  function paintSettings() {
    const superadmin = ctx.isSuperadmin();
    const general = settings.enabled === true;
    const manual = settings.manual === true;
    const provider = settings.provider === true;
    const providerConfigured = settings.providerConfigured === true;
    const generalButton = superadmin ? h("button", { class: general ? "btn" : "btn primary", type: "button", onClick: async () => {
      const ok = await confirmDialog(general ? "Fermer les retraits" : "Ouvrir les retraits", general ? CLOSE_GENERAL : OPEN_GENERAL, general ? "Fermer" : "Ouvrir");
      if (!ok) return;
      try { await api("/staff/economy/payouts/settings/switch", { method: "PUT", body: { enabled: !general, confirm: true } }); toast(general ? "Retraits fermés." : "Retraits ouverts."); } catch (e) { fail(e); }
      loadSettings();
    } }, general ? "Fermer les retraits" : "Ouvrir les retraits") : null;
    const manualButton = superadmin ? h("button", { class: manual ? "btn" : "btn primary", type: "button", onClick: async () => {
      const ok = await confirmDialog(manual ? "Fermer l'exécution manuelle" : "Ouvrir l'exécution manuelle", manual ? CLOSE_MANUAL : OPEN_MANUAL, manual ? "Fermer" : "Ouvrir");
      if (!ok) return;
      try { await api("/staff/economy/payouts/settings/manual", { method: "PUT", body: { enabled: !manual, confirm: true } }); toast(manual ? "Exécution manuelle fermée." : "Exécution manuelle ouverte."); } catch (e) { fail(e); }
      loadSettings();
    } }, manual ? "Fermer l'exécution manuelle" : "Ouvrir l'exécution manuelle") : null;
    const manualState = manual && general ? pill("ok", "Exécution manuelle ouverte") : manual ? pill("warn", "Réglée sur ouvert, sans effet : les retraits sont fermés") : pill("neutral", "Exécution manuelle fermée (par défaut)");
    const providerButton = superadmin && (providerConfigured || provider) ? h("button", { class: provider ? "btn" : "btn primary", type: "button", onClick: async () => {
      const ok = await confirmDialog(provider ? "Fermer PayDunya" : "Ouvrir PayDunya", provider ? CLOSE_PROVIDER : OPEN_PROVIDER, provider ? "Fermer" : "Ouvrir");
      if (!ok) return;
      try { await api("/staff/economy/payouts/settings/provider", { method: "PUT", body: { enabled: !provider, confirm: true } }); toast(provider ? "Mode PayDunya fermé." : "Mode PayDunya ouvert."); } catch (e) { fail(e); }
      loadSettings();
    } }, provider ? "Fermer PayDunya" : "Ouvrir PayDunya") : null;
    const providerState = provider && general ? pill("ok", "PayDunya ouvert") : provider ? pill("warn", "Réglé sur ouvert, retraits généraux fermés") :
      providerConfigured ? pill("neutral", "PayDunya fermé (par défaut)") : pill("neutral", "PayDunya non configuré — mode test ou clés absentes");
    settingsBox.replaceChildren(...[
      switchRow("Demandes de retrait", general ? pill("ok", "Retraits ouverts") : pill("neutral", "Retraits fermés (par défaut)"),
        "Fermés, aucun moyen de paiement ni aucune demande ne s'enregistre. Rien ne s'ouvre seul après une mise à jour ou un redémarrage.", generalButton),
      switchRow("Exécution manuelle", manualState, "Permet d'enregistrer un versement que l'équipe a fait hors plateforme. Il faut que les retraits soient ouverts aussi.", manualButton),
      switchRow("PayDunya — Orange Money Mali", providerState, "Déboursement automatique réservé à Orange Money Mali en XOF. Wave et Moov restent en mode manuel. L'interrupteur général des retraits doit aussi être ouvert.", providerButton),
      superadmin ? null : h("p", { class: "tiny muted" }, "Seul le Superadmin ouvre ou ferme les interrupteurs et règle les seuils."),
    ].filter(Boolean));
  }

  async function loadSettings() {
    settingsBox.replaceChildren(skeletons(1, 70));
    try {
      settings = await api("/staff/economy/payouts/settings");
      paintSettings();
      paintLimits();
    } catch (e) { settingsBox.replaceChildren(errorBox(e.message || "Chargement impossible.", loadSettings)); }
    loadList();
  }

  // ---------- Seuils ----------
  function paintLimits() {
    const entries = Object.entries(settings.limits ?? {});
    limitsBox.replaceChildren(table([
      { label: "Devise", render: ([cur]) => cur },
      { label: "Minimum par demande", num: true, render: ([cur, l]) => money(l.min, cur) },
      { label: "Maximum par demande", num: true, render: ([cur, l]) => money(l.max, cur) },
      { label: "Seconde validation à partir de", num: true, render: ([cur, l]) => money(l.secondApproval, cur) },
      ...(ctx.isSuperadmin() ? [{ label: "Seuils", render: ([cur]) => h("button", { class: "btn", type: "button", onClick: () => editLimit(cur) }, "Modifier") }] : []),
    ], entries, { emptyText: "Aucun seuil : aucune devise n'est ouverte aux retraits." }));
  }

  async function editLimit(cur) {
    const l = settings.limits[cur];
    const unit = unitLabel(cur);
    const v = await formDialog(`Seuils de retrait en ${unit}`, [
      { name: "min", label: `Minimum par demande (${unit})`, required: true, value: fromMinor(l.min, cur) },
      { name: "max", label: `Maximum par demande (${unit})`, required: true, value: fromMinor(l.max, cur) },
      { name: "secondLimit", label: `Seconde validation à partir de (${unit})`, required: true, value: fromMinor(l.secondApproval, cur), hint: "Au-dessus de ce montant, le Superadmin doit donner une seconde validation, différente de la première." },
    ], { submit: "Continuer", intro: "Les seuils sont appliqués par le serveur. Ils ne changent pas les demandes déjà validées." });
    if (!v) return;
    const min = toMinor(v.min, cur);
    const max = toMinor(v.max, cur);
    const secondApproval = toMinor(v.secondLimit, cur);
    if (min === null || max === null || secondApproval === null || min > max || secondApproval > max) { toast("Seuils invalides : montants positifs, minimum ≤ maximum, seconde validation ≤ maximum.", true); return; }
    const ok = await confirmDialog(`Enregistrer les seuils ${cur}`, `Minimum ${money(min, cur)}, maximum ${money(max, cur)}, seconde validation à partir de ${money(secondApproval, cur)}. Le changement est inscrit au journal d'audit.`, "Enregistrer");
    if (!ok) return;
    try { await api(`/staff/economy/payouts/settings/limits/${encodeURIComponent(cur)}`, { method: "PUT", body: { min, max, secondApproval, confirm: true } }); toast("Seuils enregistrés."); } catch (e) { fail(e); }
    loadSettings();
  }

  // ---------- Décisions sur une demande ----------
  const who = (r) => r.partner?.name ?? r.partner?.id ?? "l'apporteur";
  const means = (r) => `${r.operatorLabel} ${r.phone}, titulaire « ${r.holderName} »`;

  async function openHistory(r) {
    try {
      const data = await api(`/staff/economy/payouts/${encodeURIComponent(r.id)}/history`);
      const row = (label, node) => h("div", { class: "row" }, h("span", { class: "muted" }, label), node);
      const at = (id, iso) => `${id}${iso ? ` · ${whenText(iso)}` : ""}`;
      openDrawer(`Demande ${r.reference}`, h("div", { class: "stack" },
        row("Montant", h("span", null, money(r.amount, r.currency), r.test ? " " : null, r.test ? pill("warn", "Essai") : null)),
        row("Statut", pill(STATUS_TONE[r.status] ?? "neutral", STATUS_LABEL[r.status] ?? r.status)),
        row("Apporteur", `${who(r)} · ${r.partner?.id ?? "—"}`),
        row("Moyen de paiement", means(r)),
        r.paymentReference ? row("Référence de la transaction", r.paymentReference) : null,
        r.fee > 0 ? row(`Frais du fournisseur (absorbés par ${brand()})`, money(r.fee, r.currency)) : null,
        r.approvedBy ? row("Validée par", at(r.approvedBy, r.approvedAt)) : null,
        r.secondApprovedBy ? row("Seconde validation par", at(r.secondApprovedBy, r.secondApprovedAt)) : null,
        r.paidBy ? row("Versement enregistré par", at(r.paidBy, r.paidAt)) : null,
        r.providerName ? row("Fournisseur", "PayDunya") : null,
        r.providerStatus ? row("Statut fournisseur", r.providerStatus) : null,
        r.providerTransactionId ? row("Transaction fournisseur", r.providerTransactionId) : null,
        r.providerReference ? row("Référence fournisseur", r.providerReference) : null,
        r.providerFee > 0 ? row("Frais PayDunya", money(r.providerFee, r.currency)) : null,
        r.providerLastError ? row("Dernier message fournisseur", r.providerLastError) : null,
        r.failedBy ? row("Échec signalé par", at(r.failedBy, r.failedAt)) : null,
        r.decisionNote ? row("Note de décision", r.decisionNote) : null,
        h("h3", null, "Historique (ajout seul)"),
        table([
          { label: "Date", render: (e) => whenText(e.createdAt) },
          { label: "Événement", render: (e) => EVENT_LABEL[e.kind] ?? e.kind },
          { label: "Passage", render: (e) => (e.from || e.to ? `${STATUS_LABEL[e.from] ?? METHOD_STATUS_LABEL[e.from] ?? e.from ?? "—"} → ${STATUS_LABEL[e.to] ?? METHOD_STATUS_LABEL[e.to] ?? e.to ?? "—"}` : "—") },
          { label: "Auteur", render: (e) => e.actorId ?? "—" },
          { label: "Note", render: (e) => e.note || "—" },
        ], data.events, { emptyText: "Aucun événement." }),
        data.events.length >= data.limit ? h("p", { class: "tiny muted" }, `Les ${data.limit} premiers événements sont affichés.`) : null));
    } catch (e) { fail(e); }
  }

  async function verify(r) {
    const v = await formDialog("Vérifier le moyen de paiement", [
      { name: "decision", label: "Décision", type: "select", options: [{ value: "VERIFIED", label: "Le numéro est conforme : vérifié" }, { value: "REJECTED", label: "Refuser ce moyen de paiement" }] },
      { name: "note", label: "Note", type: "textarea", hint: "Obligatoire en cas de refus (3 caractères au moins)." },
    ], { submit: "Continuer", intro: `${means(r)}. Contrôlez que le numéro est bien au nom de ${who(r)}. Un moyen déjà examiné ne se rejuge pas : l'apporteur devra en enregistrer un nouveau.` });
    if (!v) return;
    if (v.decision === "REJECTED" && v.note.length < 3) { toast("Un refus demande un motif (3 caractères au moins).", true); return; }
    await decide(() => api(`/staff/economy/payouts/methods/${encodeURIComponent(r.partner.id)}/verify`, { method: "POST", body: { decision: v.decision, note: v.note, confirm: true } }),
      v.decision === "VERIFIED" ? "Moyen de paiement vérifié." : "Moyen de paiement refusé.");
  }

  async function approve(r) {
    const needed = needsSecond(r.amount, settings.limits?.[r.currency]);
    const v = await formDialog(`Valider la demande ${r.reference}`, [{ name: "note", label: "Note (facultatif)", type: "textarea" }], {
      submit: "Valider la demande",
      intro: `Valider le versement de ${money(r.amount, r.currency)}${r.test ? " (solde d'essai)" : ""} à ${who(r)} (${means(r)}) ?${needed ? " Ce montant exige une seconde validation du Superadmin avant le versement." : ""} Valider ne verse rien : le versement s'enregistre à une étape distincte.`,
    });
    if (!v) return;
    await decide(() => post(r, "approve", { note: v.note }), "Demande validée.");
  }

  async function second(r) {
    const v = await formDialog(`Seconde validation de ${r.reference}`, [{ name: "note", label: "Note (facultatif)", type: "textarea" }], {
      submit: "Donner la seconde validation",
      intro: `Seconde validation du versement de ${money(r.amount, r.currency)}${r.test ? " (solde d'essai)" : ""} à ${who(r)} (${means(r)}). Elle doit venir d'une autre personne que celle qui a donné la première (${r.approvedBy ?? "inconnue"}).`,
    });
    if (!v) return;
    await decide(() => post(r, "second-approve", { note: v.note }), "Seconde validation donnée.");
  }

  async function reject(r) {
    const v = await formDialog(`Rejeter la demande ${r.reference}`, [{ name: "reason", label: "Motif du rejet", type: "textarea", required: true, min: 3, hint: "3 à 500 caractères. L'apporteur le verra." }],
      { submit: "Rejeter la demande", intro: `La somme (${money(r.amount, r.currency)}) est libérée sur le solde de ${who(r)}. Un rejet est définitif : une nouvelle demande est nécessaire ensuite.` });
    if (!v) return;
    await decide(() => post(r, "reject", { reason: v.reason }), "Demande rejetée.");
  }

  async function execute(r) {
    const unit = unitLabel(r.currency);
    const v = await formDialog(`Enregistrer le versement ${r.reference}`, [
      { name: "reference", label: "Référence de la transaction de l'opérateur", required: true, min: 4, max: 80, hint: "Obligatoire : 4 à 80 caractères (lettres, chiffres, espace, point, tiret, tiret bas, barre oblique). Une référence ne sert qu'une fois." },
      { name: "fee", label: `Frais de l'opérateur (${unit}), facultatif`, hint: `Absorbés par ${brand()} et écrits à part au journal. Laisser vide s'il n'y en a pas.` },
      { name: "note", label: "Note (facultatif)", type: "textarea" },
    ], {
      submit: "Enregistrer le versement",
      intro: `Confirmez que vous avez DÉJÀ payé ${money(r.amount, r.currency)}${r.test ? " (solde d'essai : aucun versement réel)" : ""} à ${who(r)} (${means(r)}), hors plateforme. La plateforme ne verse rien : elle inscrit ce versement au journal financier. Une écriture du journal ne se modifie jamais ; une erreur se corrige par une écriture liée.`,
    });
    if (!v) return;
    const fee = parseFee(v.fee, r.currency);
    if (!fee.ok) { toast("Frais invalides : un montant positif ou vide est attendu.", true); return; }
    await decide(() => post(r, "execute", { reference: v.reference, fee: fee.fee, note: v.note }), "Versement enregistré au journal.");
  }

  async function markFailed(r) {
    const paid = r.status === "PAID";
    const v = await formDialog(`Signaler un échec : ${r.reference}`, [{ name: "reason", label: "Motif de l'échec", type: "textarea", required: true, min: 3, hint: "3 à 500 caractères." }], {
      submit: "Signaler l'échec",
      intro: paid
        ? `Le versement de ${money(r.amount, r.currency)} est déjà au journal (ajout seul). Une écriture positive liée rendra la somme au solde de ${who(r)} ; les frais déjà payés ne sont pas repris. Réservé au Superadmin.`
        : `Rien n'a été écrit au journal : la somme est simplement libérée sur le solde de ${who(r)}.`,
    });
    if (!v) return;
    await decide(() => post(r, "fail", { reason: v.reason }), paid ? "Échec signalé : somme rendue au solde." : "Échec signalé.");
  }

  async function providerExecute(r) {
    const message = "Vous allez demander à PayDunya de verser " + money(r.amount, r.currency) + " à " + who(r) + " sur " + means(r) +
      ". Cette action peut envoyer de l'argent réel et ne doit être lancée qu'une fois. Si la réponse est incertaine, vérifiez le statut ; ne recommencez pas le paiement.";
    const ok = await confirmDialog("Déclencher le paiement PayDunya ?", message, "Déclencher le paiement");
    if (!ok) return;
    await decide(() => post(r, "provider-execute", {}), "Ordre PayDunya transmis ; statut à confirmer par l'API.");
  }

  async function providerCheck(r) {
    await decide(() => post(r, "provider-check", {}), "Statut PayDunya vérifié auprès du fournisseur.");
  }

  const HANDLERS = { history: openHistory, verify, approve, second, reject, execute, providerExecute, providerCheck, fail: markFailed };

  // ---------- Liste ----------
  const filterSelect = h("select", { class: "input", "aria-label": "Filtrer par statut", onChange: (e) => { filter = e.target.value; loadList(); } },
    FILTERS.map(([value, label]) => h("option", { value }, label)));

  async function loadList() {
    listBox.replaceChildren(skeletons(2, 60));
    try {
      const data = await api(`/staff/economy/payouts?status=${encodeURIComponent(filter)}`);
      const flags = { enabled: settings.enabled === true, manual: settings.manual === true, provider: settings.provider === true, providerConfigured: settings.providerConfigured === true, superadmin: ctx.isSuperadmin(), userId: ctx.userId };
      listBox.replaceChildren(h("div", { class: "stack" },
        table([
          { label: "Demande", render: (r) => h("span", null, h("b", null, r.reference), h("small", { class: "muted" }, ` · ${whenText(r.createdAt)}`)) },
          { label: "Apporteur", render: (r) => h("span", null, h("b", null, r.partner?.name ?? "—"), h("small", { class: "muted" }, ` · ${r.partner?.id ?? "—"}`)) },
          { label: "Montant", num: true, render: (r) => h("span", null, money(r.amount, r.currency), r.test ? " " : null, r.test ? pill("warn", "Essai") : null) },
          { label: "Moyen de paiement", render: (r) => h("div", { class: "stack" }, h("span", null, `${r.operatorLabel} · ${r.phone}`), h("small", { class: "muted" }, `Titulaire : ${r.holderName}`),
            r.methodStatus ? pill(METHOD_STATUS_TONE[r.methodStatus] ?? "neutral", METHOD_STATUS_LABEL[r.methodStatus] ?? r.methodStatus) : null) },
          { label: "Statut", render: (r) => h("div", { class: "stack" }, pill(STATUS_TONE[r.status] ?? "neutral", STATUS_LABEL[r.status] ?? r.status),
            r.secondRequired ? h("small", { class: "muted" }, r.secondApprovedBy ? "Seconde validation donnée" : "Seconde validation requise") : null,
            r.providerStatus ? h("small", { class: "muted" }, "PayDunya : " + r.providerStatus) : null) },
          { label: "Actions", render: (r) => h("div", { class: "row" }, rowActions(r, flags).map((a) => h("button", { class: a === "approve" || a === "execute" ? "btn primary" : "btn", type: "button", onClick: () => HANDLERS[a](r) }, ACTION_LABEL[a]))) },
        ], data.requests, { emptyText: filter ? "Aucune demande avec ce statut." : "Aucune demande de retrait pour le moment." }),
        data.requests.length >= data.limit ? h("p", { class: "tiny muted" }, `Les ${data.limit} demandes les plus récentes sont affichées.`) : null));
    } catch (e) { listBox.replaceChildren(errorBox(e.message || "Chargement impossible.", loadList)); }
  }

  view.append(
    panel("Retraits : interrupteurs", "Fermés par défaut. Un retrait est le suivi du paiement d'une somme due, pas un service bancaire : le portefeuille n'est ni un compte bancaire ni de la monnaie électronique.", settingsBox),
    panel("Seuils par devise", "Minimum et maximum par demande, et seuil de seconde validation. Appliqués par le serveur, jamais lus dans le navigateur.", limitsBox),
    panel("Demandes de retrait", "Chaque décision est confirmée, inscrite avec son auteur dans un historique en ajout seul et revérifiée par le serveur. Un versement manuel exige une référence ; PayDunya ne paie que Orange Money Mali après confirmation du statut par l'API. Aucun total ne mélange deux devises ni un solde d'essai avec un solde réel.",
      h("div", { class: "stack" }, h("div", { class: "row" }, filterSelect, h("button", { class: "btn", type: "button", onClick: loadSettings }, "Actualiser")), listBox)));
  loadSettings();
  return view;
}
