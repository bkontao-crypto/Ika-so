// Programme des apporteurs d'affaires (Phase 4, cahier §14) : inscription avec règlement, puis espace de l'apporteur (§14.7).
// Le navigateur n'envoie que des déclarations : statut, attribution, montant et commission sont décidés par le serveur.
// Aucune identité ni coordonnée de prospect n'est affichée. Le portefeuille (Phase 5, lot 4) est en lecture seule ; les versements se demandent dans
// le bloc « Mes retraits » (Phase 5, lot 5, fermé par défaut), construit dans apporteur-retraits.js.
import { COUNTRIES, api, fail, formatDate, h, loadPlaces, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";
import { field as uiField } from "/js/components/ui.js";
import { payoutsBlock } from "/js/pages/apporteur-retraits.js";

const money = (n, c) => `${Number(n).toLocaleString("fr-FR")} ${c === "XOF" ? "FCFA" : c}`;
const sums = (list) => (list.length ? list.map((s) => money(s.total, s.currency)).join(" + ") : "0");
const PARTNER_FR = { PENDING: "Inscription en cours d'examen", ACTIVE: "Apporteur actif", SUSPENDED: "Compte d'apporteur suspendu", REJECTED: "Inscription refusée" };
const COMM_FR = { PENDING: "En attente", VALIDATED: "Validée", BLOCKED: "Bloquée", CANCELLED: "Annulée" };
const ATTR_FR = { ACTIVE: "En cours", EXPIRED: "Expirée", CONTESTED: "Contestée", CANCELLED: "Annulée" };
const ORIGIN_FR = { LINK: "Lien", CODE: "Code", STAFF: "Équipe" };
const DISPUTE_FR = { OPEN: "Ouverte", ACCEPTED: "Acceptée", REJECTED: "Rejetée" };
const EVENT_FR = { APPLIED: "Inscription envoyée", ATTRIBUTED: "Prospect attribué", CLAIM_REJECTED: "Revendication refusée", COMMISSION_PENDING: "Commission créée",
  COMMISSION_BLOCKED: "Commission bloquée", DISPUTE_OPENED: "Contestation ouverte", ATTRIBUTION_WITHDRAWN: "Attribution retirée",
  PARTNER_ACTIVE: "Compte activé (validé ou rétabli)", PARTNER_REJECTED: "Inscription refusée", PARTNER_SUSPENDED: "Compte suspendu",
  COMMISSION_VALIDATED: "Commission validée", COMMISSION_CANCELLED: "Commission annulée",
  DISPUTE_ACCEPTED: "Contestation acceptée", DISPUTE_REJECTED: "Contestation rejetée" };
const STATS = "display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px";

const field = (label, input, hint) => h("div", null, uiField(label, input), hint ? h("p", { class: "small muted" }, hint) : null);
const input = (attrs = {}) => h("input", { class: "input", ...attrs });

function rulesBlock(rules) {
  return h("section", { class: "card pad stack" },
    h("h2", null, "Règlement"),
    h("p", { class: "small", style: "white-space:pre-wrap" }, rules.rulesText),
    h("p", { class: "small muted" }, `Une recommandation compte pendant ${rules.attributionDays} jours. Si deux apporteurs recommandent la même personne, le premier l'emporte. Recruter d'autres apporteurs ne rapporte rien.`),
    rules.rates.length
      ? h("div", { class: "stack" }, h("h3", null, "Barème en vigueur"), h("ul", { class: "small" }, rules.rates.map((r) => h("li", null, `${r.label} (${r.country}) : ${money(r.amount, r.currency)}`))))
      : h("p", { class: "small muted" }, "Aucune activité n'est rémunérée pour le moment."));
}

function applyForm(rules, previous) {
  const f = { name: previous?.name ?? "", phone: previous?.phone ?? "", country: previous?.country ?? COUNTRIES[0]?.code ?? "", city: previous?.city ?? "",
    address: previous?.address ?? "", activityType: previous?.activityType ?? "", payoutMethod: previous?.payoutMethod ?? "" };
  const bind = (k, attrs = {}) => input({ value: f[k], onInput: (e) => (f[k] = e.target.value), ...attrs });
  const accept = h("input", { type: "checkbox" });
  return h("form", { class: "card pad stack", onSubmit: async (e) => {
    e.preventDefault();
    if (!accept.checked) { toast("Acceptez le règlement pour continuer.", true); return; }
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      await api("/referral/apply", { method: "POST", body: { ...f, rulesVersion: rules.rulesVersion } });
      toast("Inscription envoyée : l'équipe va l'examiner.");
      apporteurPage();
    } catch (error) { btn.disabled = false; fail(error); }
  } },
    h("h2", null, previous ? "Nouvelle demande" : "Devenir apporteur"),
    field("Nom complet", bind("name", { required: true, autocomplete: "name", maxlength: "120" })),
    field("Téléphone", bind("phone", { required: true, type: "tel", autocomplete: "tel", maxlength: "30" })),
    field("Pays", h("select", { class: "input", onChange: (e) => (f.country = e.target.value) }, COUNTRIES.map((c) => h("option", { value: c.code, selected: c.code === f.country }, c.name)))),
    field("Ville", bind("city", { required: true, maxlength: "80" })),
    field("Adresse", bind("address", { maxlength: "200" }), "Facultatif"),
    field("Type d'activité", bind("activityType", { required: true, maxlength: "80", placeholder: "Ex. : courtier indépendant, commerçant…" })),
    field("Moyen de paiement souhaité", bind("payoutMethod", { maxlength: "40", placeholder: "Ex. : Mobile money" }), "Indicatif : le moyen de paiement réel s'enregistre plus tard, dans « Mes retraits », une fois votre compte actif."),
    h("label", { class: "row small" }, accept, ` J'accepte le règlement (version ${rules.rulesVersion})`),
    h("button", { class: "btn btn-primary", type: "submit" }, "Envoyer mon inscription"));
}

function claimForm() {
  const code = input({ placeholder: "Code de parrainage", maxlength: "12", autocapitalize: "characters", "aria-label": "Code de parrainage" });
  return h("form", { class: "card pad stack", onSubmit: async (e) => {
    e.preventDefault();
    try { await api("/referral/claim", { method: "POST", body: { code: code.value } }); toast("Code enregistré."); code.value = ""; }
    catch (error) { fail(error); }
  } },
    h("h2", null, "Quelqu'un vous a recommandé ?"),
    h("p", { class: "small muted" }, "Saisissez son code tant que votre compte n'est ni annonceur validé ni client payant."),
    h("div", { class: "row" }, code, h("button", { class: "btn", type: "submit" }, "Valider le code")));
}

async function contest(body) {
  const reason = prompt("Motif de la contestation (10 caractères au moins) :");
  if (reason === null) return;
  try { await api("/referral/disputes", { method: "POST", body: { ...body, reason } }); toast("Contestation envoyée à l'équipe."); apporteurPage(); }
  catch (error) { fail(error); }
}

// Portefeuille de suivi (Phase 5, lot 4) : LECTURE SEULE. Un montant par devise, l'essai signalé, jamais de somme entre devises.
// Ce n'est ni un compte bancaire ni de la monnaie électronique : le texte de réserve vient du serveur.
function walletBlock(w) {
  if (!w) return h("section", { class: "card pad stack" }, h("h2", null, "Mon portefeuille"), h("p", { class: "small muted" }, "Portefeuille momentanément indisponible. Réessayez plus tard."));
  const amounts = (rows, key) => (rows.length ? rows.map((r) => `${money(r[key], r.currency)}${r.test ? " (essai)" : ""}`).join(" + ") : "0");
  const card = (label, value) => h("div", { class: "card pad" }, h("p", { class: "small muted" }, label), h("strong", null, value));
  const nature = (e) => (e.type === "PAYOUT" ? "Versement" : e.amount < 0 ? "Commission reprise" : "Commission au solde");
  return h("section", { class: "card pad stack" },
    h("h2", null, "Mon portefeuille"),
    h("div", { style: STATS }, card(w.label, amounts(w.journal, "available")), card("Déjà payé", amounts(w.journal, "paid"))),
    h("p", { class: "small muted" }, w.note),
    h("p", { class: "small muted" }, "Une commission validée entre dans ce solde une fois inscrite par la plateforme au journal financier : le montant des commissions validées peut donc être plus élevé que le solde."),
    w.history.length
      ? h("details", null, h("summary", null, `Historique du solde (${w.history.length}${w.historyTruncated ? ", les plus récentes" : ""})`),
        h("div", { class: "stack" }, w.history.map((e) => h("article", { class: "card pad" },
          h("p", { class: "small" }, `${formatDate(e.occurredAt)} · ${nature(e)}${e.test ? " (essai)" : ""} · ${money(e.amount, e.currency)}`)))))
      : h("p", { class: "small muted" }, "Aucune écriture au solde pour le moment."));
}

function partnerSpace(d, open, wallet, payouts) {
  const p = d.partner;
  const link = `${location.origin}/?ref=${p.code}`;
  const copy = () => navigator.clipboard?.writeText(link).then(() => toast("Lien copié."), () => toast(link));
  const stat = (label, value) => h("div", { class: "card pad" }, h("p", { class: "small muted" }, label), h("strong", null, value));
  const list = (title, rows, empty) => h("section", { class: "stack" }, h("h2", null, title), rows.length ? h("div", { class: "stack" }, rows) : h("p", { class: "small muted" }, empty));
  return h("div", { class: "stack" },
    open ? null : h("p", { class: "card pad small" }, "Le programme est momentanément fermé : vos recommandations ne sont pas enregistrées pendant cette période."),
    h("section", { class: "card pad stack" },
      h("p", { class: "small muted" }, "Votre code"), h("p", null, h("strong", { style: "font-size:1.4em;letter-spacing:.08em" }, p.code)),
      h("div", { class: "row" }, input({ value: link, readonly: true, "aria-label": "Lien de recommandation" }), h("button", { class: "btn", type: "button", onClick: copy }, "Copier le lien"))),
    h("div", { style: STATS },
      stat("Propriétaires apportés", String(d.counts.owners)), stat("Agences apportées", String(d.counts.agencies)), stat("Dossiers en cours", String(d.counts.openFiles)),
      stat("Commissions en attente", sums(d.commissions.pending)), stat("Commissions validées", sums(d.commissions.validated)), stat("Commissions bloquées", sums(d.commissions.blocked))),
    walletBlock(wallet),
    payoutsBlock(payouts, apporteurPage),
    list("Commissions", d.commissionList.map((c) => h("article", { class: "card pad row-between" },
      h("div", null, h("strong", null, c.activityLabel), h("p", { class: "small muted" }, `${money(c.amount, c.currency)} · ${COMM_FR[c.status] ?? c.status} · ${formatDate(c.createdAt)}${c.note ? ` · ${c.note}` : ""}`)),
      ["BLOCKED", "CANCELLED"].includes(c.status) ? h("button", { class: "btn btn-small", type: "button", onClick: () => contest({ commissionId: c.id }) }, "Contester") : null)), "Aucune commission pour le moment."),
    list("Prospects attribués", d.attributions.map((a) => h("article", { class: "card pad" },
      h("p", { class: "small" }, `${ATTR_FR[a.status] ?? a.status} · ${ORIGIN_FR[a.origin] ?? a.origin} · depuis le ${formatDate(a.attributedAt)} · jusqu'au ${formatDate(a.validUntil)}`))), "Aucun prospect attribué."),
    d.disputes.length ? list("Contestations", d.disputes.map((x) => h("article", { class: "card pad" },
      h("p", { class: "small" }, `${x.commissionId ? "Commission" : "Revendication"} · ${DISPUTE_FR[x.status] ?? x.status} · ${formatDate(x.createdAt)}${x.decisionNote ? ` · ${x.decisionNote}` : ""}`))), "") : null,
    list("Historique", d.history.map((e) => h("article", { class: "card pad row-between" },
      h("p", { class: "small" }, `${formatDate(e.at)} · ${EVENT_FR[e.kind] ?? e.kind}${e.note ? ` · ${e.note}` : ""}`),
      e.kind === "CLAIM_REJECTED" ? h("button", { class: "btn btn-small", type: "button", onClick: () => contest({ claimId: e.id }) }, "Contester") : null)), "Aucun événement."));
}

export async function apporteurPage() {
  if (needLogin()) return;
  const [rules, me] = await Promise.all([api("/referral/rules"), api("/me/referral"), loadPlaces()]);
  const p = me.partner;
  // Portefeuille et retraits : seulement pour un apporteur actif ; une erreur ne bloque pas le reste de l'espace.
  const wallet = p?.status === "ACTIVE" ? await api("/me/wallet").catch(() => null) : null;
  const payouts = p?.status === "ACTIVE" ? await api("/me/payouts").catch(() => null) : null;
  const head = h("div", { class: "stack" }, h("h1", { class: "title" }, "Apporteurs d'affaires"),
    h("p", { class: "muted" }, "Recommandez la plateforme à des propriétaires et à des agences ; une commission est due seulement pour un résultat vérifié par l'équipe."));
  let body;
  if (p?.status === "ACTIVE") body = partnerSpace(me, me.open, wallet, payouts);
  else if (p && p.status !== "REJECTED") body = h("section", { class: "card pad stack" }, h("h2", null, PARTNER_FR[p.status]),
    h("p", { class: "small" }, p.status === "PENDING" ? "Vous recevrez une notification dès la décision de l'équipe." : (p.decisionNote || "Contactez l'équipe pour en savoir plus.")));
  else body = h("div", { class: "stack" },
    p ? h("p", { class: "card pad small" }, `${PARTNER_FR.REJECTED}${p.decisionNote ? ` : ${p.decisionNote}` : "."} Vous pouvez envoyer une nouvelle demande.`) : null,
    rules.open ? rulesBlock(rules) : h("p", { class: "card pad muted" }, "Les inscriptions d'apporteurs ne sont pas ouvertes pour le moment."),
    rules.open ? applyForm(rules, p) : null,
    rules.open && !p ? claimForm() : null);
  mount(app, h("div", { class: "stack" }, head, body));
}
