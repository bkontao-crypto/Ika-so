// Retraits de l'apporteur (Phase 5, lot 5, TASK-014 étape 3, cahier d'ordonnance §20.1) : moyen de paiement, demande, suivi, annulation.
// Le navigateur n'envoie que des déclarations (opérateur, numéro, titulaire, montant, devise) : solde, seuils, statut et droits sont décidés et
// revérifiés par le serveur. Un retrait est le paiement d'une somme due, pas un service bancaire. Jamais de somme entre devises ni entre essai et réel.
import { api, fail, formatDate, h, toast } from "/js/dom.js";
import { field as uiField } from "/js/components/ui.js";
import { METHOD_STATUS_LABEL, STATUS_LABEL, claimableBalances, limitText, money, toMinor } from "/js/core/payout-format.js";

const OPEN_NOTE = "Un retrait est le paiement d'une somme qui vous est due, après vérification par l'équipe : ce n'est pas un service bancaire, et aucun délai n'est garanti. Une demande en attente réserve la somme sur votre solde.";
const CLOSED_NOTE = "Les retraits ne sont pas ouverts pour le moment : aucune demande ne peut être envoyée. Votre solde reste visible dans « Mon portefeuille ».";
const PROVIDER_STATUS = { CREATED: "Demande transmise à PayDunya, en attente de soumission", PENDING: "Paiement en cours chez l'opérateur", SUCCESS: "Paiement confirmé par PayDunya", FAILED: "Échec confirmé par PayDunya", UNKNOWN: "Statut à vérifier par l'équipe" };

const input = (attrs = {}) => h("input", { class: "input", ...attrs });
const field = (label, node, hint) => h("div", null, uiField(label, node), hint ? h("p", { class: "small muted" }, hint) : null);

function methodBlock(p, reload) {
  const m = p.method;
  const info = m
    ? h("p", { class: "small" }, `${m.operatorLabel} · ${m.phone} · titulaire : ${m.holderName} · ${METHOD_STATUS_LABEL[m.status] ?? m.status}`)
    : h("p", { class: "small muted" }, "Aucun moyen de paiement enregistré.");
  const state = m?.status === "PENDING" ? "L'équipe doit vérifier ce numéro avant tout versement."
    : m?.status === "REJECTED" ? "L'équipe a refusé ce moyen de paiement : enregistrez-en un autre." : null;
  if (p.enabled !== true) return h("div", { class: "stack" }, h("h3", null, "Moyen de paiement"), info, state ? h("p", { class: "small muted" }, state) : null);
  const f = { operator: m?.operator ?? p.operators[0]?.code ?? "", phone: m?.phone ?? "", holderName: m?.holderName ?? "" };
  const form = h("form", { class: "stack", onSubmit: async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      const out = await api("/me/payouts/method", { method: "PUT", body: { ...f } });
      toast(out.changed ? "Moyen de paiement enregistré : l'équipe doit le vérifier." : "Aucun changement.");
      reload();
    } catch (error) { btn.disabled = false; fail(error); }
  } },
  field("Opérateur", h("select", { class: "input", onChange: (e) => (f.operator = e.target.value) }, p.operators.map((o) => h("option", { value: o.code, selected: o.code === f.operator }, o.label)))),
  field("Numéro de téléphone", input({ type: "tel", value: f.phone, required: true, maxlength: "30", autocomplete: "tel", onInput: (e) => (f.phone = e.target.value) }), "Au format international, par exemple +223…"),
  field("Nom du titulaire du numéro", input({ value: f.holderName, required: true, maxlength: "120", autocomplete: "name", onInput: (e) => (f.holderName = e.target.value) }), "Le numéro doit être à votre nom. Tout changement remet le moyen en vérification et n'est possible que sans demande en cours."),
  h("button", { class: "btn", type: "submit" }, m ? "Changer mon moyen de paiement" : "Enregistrer mon moyen de paiement"));
  return h("div", { class: "stack" }, h("h3", null, "Moyen de paiement"), info, state ? h("p", { class: "small muted" }, state) : null, form);
}

function requestBlock(p, reload) {
  if (p.partner.status !== "ACTIVE") return h("p", { class: "small muted" }, "Votre inscription d'apporteur n'est pas active : aucune demande possible.");
  if (!p.method) return h("p", { class: "small muted" }, "Enregistrez d'abord votre moyen de paiement pour pouvoir demander un retrait.");
  if (p.method.status === "REJECTED") return h("p", { class: "small muted" }, "Votre moyen de paiement a été refusé : enregistrez-en un autre pour pouvoir demander un retrait.");
  const balances = claimableBalances(p.balances);
  if (!balances.length) return h("p", { class: "small muted" }, "Aucune somme à réclamer pour le moment.");
  let index = 0;
  const amount = input({ inputmode: "decimal", required: true, maxlength: "20", autocomplete: "off", "aria-label": "Montant à retirer" });
  const limits = h("p", { class: "small muted" });
  const paintLimits = () => { const b = balances[index]; limits.textContent = `${limitText(p.limits, b.currency)}${b.test ? " Solde d'essai : aucun versement réel." : ""}`; };
  const select = h("select", { class: "input", "aria-label": "Solde à retirer", onChange: (e) => { index = Number(e.target.value); paintLimits(); } },
    balances.map((b, i) => h("option", { value: String(i) }, `${money(b.claimable, b.currency)} à réclamer${b.test ? " (essai)" : ""}`)));
  paintLimits();
  return h("form", { class: "stack", onSubmit: async (e) => {
    e.preventDefault();
    const b = balances[index];
    const minor = toMinor(amount.value, b.currency);
    if (minor === null) { toast("Montant invalide : saisissez un nombre positif, sans plus de décimales que la devise.", true); return; }
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      await api("/me/payouts/requests", { method: "POST", body: { amount: minor, currency: b.currency, test: b.test } });
      toast("Demande envoyée : l'équipe va l'examiner.");
      reload();
    } catch (error) { btn.disabled = false; fail(error); }
  } },
  h("h3", null, "Demander un retrait"),
  p.method.status === "PENDING" ? h("p", { class: "small muted" }, "Votre moyen de paiement n'est pas encore vérifié : vous pouvez demander, mais rien ne sera versé avant sa vérification.") : null,
  field("Solde", select),
  field("Montant", amount),
  limits,
  h("button", { class: "btn btn-primary", type: "submit" }, "Envoyer ma demande"));
}

/** Annulation en deux temps (pas de boîte native) : un premier clic arme le bouton, le second annule. */
function cancelButton(r, reload) {
  return h("button", { class: "btn btn-small", type: "button", onClick: async (e) => {
    const b = e.currentTarget;
    if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Confirmer l'annulation"; return; }
    b.disabled = true;
    try {
      await api(`/me/payouts/requests/${encodeURIComponent(r.id)}/cancel`, { method: "POST", body: {} });
      toast("Demande annulée.");
      reload();
    } catch (error) { b.disabled = false; fail(error); }
  } }, "Annuler la demande");
}

function historyBlock(p, reload) {
  if (!p.requests.length) return h("p", { class: "small muted" }, "Aucune demande de retrait pour le moment.");
  const note = (r) => (r.decisionNote && ["REJECTED", "FAILED"].includes(r.status) ? ` · ${r.decisionNote}` : "");
  return h("div", { class: "stack" }, h("h3", null, `Mes demandes${p.requestsTruncated ? " (les plus récentes)" : ""}`),
    p.requests.map((r) => h("article", { class: "card pad row-between" },
      h("div", null,
        h("strong", null, `${r.reference} · ${money(r.amount, r.currency)}${r.test ? " (essai)" : ""}`),
        h("p", { class: "small muted" }, (STATUS_LABEL[r.status] ?? r.status) + (r.providerStatus ? " · PayDunya : " + (PROVIDER_STATUS[r.providerStatus] ?? r.providerStatus) : "") + " · " + formatDate(r.createdAt) + (r.paymentReference ? " · référence de paiement : " + r.paymentReference : "") + note(r))),
      r.status === "REQUESTED" ? cancelButton(r, reload) : null)));
}

/** Bloc « Mes retraits » de l'espace de l'apporteur actif. `p` : réponse de GET /me/payouts (ou null si elle a échoué). */
export function payoutsBlock(p, reload = () => {}) {
  if (!p) return h("section", { class: "card pad stack" }, h("h2", null, "Mes retraits"), h("p", { class: "small muted" }, "Retraits momentanément indisponibles. Réessayez plus tard."));
  const open = p.enabled === true;
  return h("section", { class: "card pad stack" },
    h("h2", null, "Mes retraits"),
    h("p", { class: "small muted" }, open ? OPEN_NOTE : CLOSED_NOTE),
    methodBlock(p, reload),
    open ? requestBlock(p, reload) : null,
    historyBlock(p, reload));
}
