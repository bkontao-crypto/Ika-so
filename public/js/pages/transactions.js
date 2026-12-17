// TASK-015 — espace propriétaire / agence : les dossiers restent accessibles uniquement à leurs deux parties.
import { api, fail, formatDate, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";
import { brand } from "../core/brand.js";

const STATUS = {
  DECLARED: ["Déclarée", "pending"], UNDER_REVIEW: ["En vérification", "info"],
  AWAITING_DOCUMENT: ["Justificatif attendu", "pending"], VALIDATED: ["Validée", "success"],
  DISPUTED: ["Contestée", "danger"], CANCELLED: ["Annulée", "neutral"],
};
const KIND = { CONTRACT: "Contrat", RECEIPT: "Reçu", IDENTITY: "Identité", OTHER: "Autre" };
// Dossier « clôturé » = validé ou annulé ; tous les autres statuts sont « en cours » (y compris contesté).
const CLOSED = ["VALIDATED", "CANCELLED"];
const FILTERS = [["all", "Tous"], ["open", "En cours"], ["closed", "Clôturés"]];
const money = (n, currency = "XOF") => `${new Intl.NumberFormat("fr-FR").format(Number(n) || 0)} ${currency}`;
const dateTime = (v) => v ? new Date(v).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "Non renseignée";
const statusBadge = (value) => { const [label, tone] = STATUS[value] ?? [value || "Inconnu", "neutral"]; return h("span", { class: `tx-badge ${tone}` }, label); };
const text = (value, fallback = "—") => value == null || value === "" ? fallback : String(value);

export async function transactionsPage() {
  if (needLogin()) return;
  const root = h("div", { class: "tx-page" });
  const notice = h("div", { class: "tx-notice" },
    h("strong", null, "Suivi déclaratif des transactions"),
    h("p", null, `Les montants et dates sont déclarés par les parties. Une validation du dossier par ${brand()} ne constitue pas une certification foncière ni une garantie juridique du bien.`),
    h("p", null, "Aucune commission n'est calculée ou exigible à ce stade. Aucun paiement du prix du bien, acompte ou séquestre n'est traité ici."),
    h("p", null, "Pour une agence, cet écran ne montre que les dossiers auxquels le compte connecté participe directement. L'accès global aux dossiers des agents n'est pas ouvert sans rattachement d'équipe et permission dédiés."));
  const list = h("div", { class: "tx-list" });
  const detail = h("section", { id: "tx-detail", class: "tx-detail", hidden: true, "aria-live": "polite" });
  // Compteurs de la bannière : calculés à partir des dossiers réellement chargés (0 tant que rien n'est chargé).
  const kpiActive = h("span", { class: "tx-kpi-val" }, "0");
  const kpiClosed = h("span", { class: "tx-kpi-val" }, "0");
  const kpi = (valueNode, label) => h("div", { class: "tx-kpi" }, valueNode, h("span", { class: "tx-kpi-lbl" }, label));
  // Filtre et cartes : redessinés seuls au changement de filtre (le formulaire de déclaration garde sa saisie).
  const pillsBox = h("div", { class: "tx-pills", role: "group", "aria-label": "Filtrer les dossiers" });
  const cardsBox = h("div", { class: "tx-cards" });
  let dossiers = [];
  let listings = [];
  let filter = "all";
  let activeDetailTrigger = null;

  const reload = async () => {
    list.replaceChildren(h("div", { class: "tx-loading" }, "Chargement de vos dossiers…"));
    try {
      const [mine, ownListings] = await Promise.all([api("/me/transactions"), api("/me/listings")]);
      dossiers = Array.isArray(mine) ? mine : [];
      listings = Array.isArray(ownListings) ? ownListings : [];
      draw();
    } catch (error) {
      list.replaceChildren(h("div", { class: "tx-error" }, error.message || "Impossible de charger vos dossiers.",
        h("button", { class: "btn", type: "button", onClick: reload }, "Réessayer")));
    }
  };

  function declareCard() {
    return h("section", { class: "tx-card tx-declare" },
      h("div", null,
        h("h2", null, "Déclarer une transaction"),
        h("p", null, "Vous pourrez ouvrir un dossier depuis une annonce qui vous appartient lorsqu'elle est publiée ou clôturée."),
        h("p", { class: "tx-status-note" }, "Aucune annonce éligible n'est disponible sur ce compte.")),
      h("button", { class: "btn", type: "button", disabled: true }, "+ Ouvrir un dossier de transaction"));
  }

  function emptyState() {
    const icon = h("span", { class: "tx-empty-icon", "aria-hidden": "true" }, "⌂");
    if (dossiers.length) {
      return h("div", { class: "tx-empty" }, icon, h("h2", null, "Aucun dossier dans cette catégorie"),
        h("p", null, "Changez de filtre pour voir vos autres dossiers."));
    }
    return h("div", { class: "tx-empty" }, icon,
      h("h2", null, "Aucun dossier pour le moment"),
      h("p", null, "Les dossiers que vous créez ou auxquels vous êtes associé apparaîtront ici."),
      h("a", { class: "btn btn-primary tx-cta", href: "#/publier" }, "+ Publier une annonce"));
  }

  function drawCards() {
    pillsBox.replaceChildren(...FILTERS.map(([key, label]) => h("button", {
      class: `tx-pill${filter === key ? " active" : ""}`, type: "button", "aria-pressed": String(filter === key),
      onClick: () => { filter = key; drawCards(); },
    }, label)));
    const shown = dossiers.filter((d) => filter === "all" || (filter === "closed") === CLOSED.includes(d.status));
    cardsBox.replaceChildren(...(shown.length ? shown.map(card) : [emptyState()]));
  }

  function draw() {
    const eligible = listings.filter((l) => ["PUBLISHED", "SOLD", "RENTED", "ARCHIVED"].includes(l.status));
    const create = eligible.length ? createForm(eligible) : declareCard();
    const closed = dossiers.filter((d) => CLOSED.includes(d.status)).length;
    kpiActive.textContent = String(dossiers.length - closed);
    kpiClosed.textContent = String(closed);
    drawCards();
    list.replaceChildren(h("div", { class: "tx-info-grid" }, notice, create), h("section", { class: "tx-section" },
      h("div", { class: "tx-section-head" }, h("div", null, h("span", { class: "tx-eyebrow" }, "ESPACE IMMOBILIER"),
        h("h2", null, `Mes dossiers (${dossiers.length})`),
        h("p", { class: "tx-muted" }, "Dossiers de vente et de location auxquels votre compte participe.")),
      h("div", { class: "tx-controls" }, pillsBox,
        h("button", { class: "btn", type: "button", onClick: reload }, "↻ Actualiser"))),
      cardsBox));
  }

  function createForm(eligible) {
    const listingSelect = h("select", { class: "tx-field", name: "listingId", required: true },
      h("option", { value: "" }, "Choisir une annonce"),
      eligible.map((l) => h("option", { value: l.id }, `${text(l.title, "Annonce sans titre")} · ${text(l.transactionType, "Type non précisé")} · ${l.id}`)));
    const party = h("input", { class: "tx-field", name: "counterpartyId", required: true, maxlength: 80, autocomplete: "off", placeholder: "Identifiant du compte de l'autre partie" });
    const amount = h("input", { class: "tx-field", name: "declaredAmount", type: "number", min: "1", step: "1", required: true, inputmode: "numeric", placeholder: "Ex. 250000" });
    const currency = h("input", { class: "tx-field", name: "currency", value: "XOF", maxlength: 3, required: true, autocomplete: "off" });
    const date = h("input", { class: "tx-field", name: "concludedAt", type: "date" });
    const form = h("form", { class: "tx-form" },
      h("label", { class: "tx-control" }, h("span", null, "Annonce d'origine"), listingSelect),
      h("label", { class: "tx-control" }, h("span", null, "Identifiant du locataire / acheteur"), party),
      h("p", { class: "tx-help" }, `L'autre partie doit vous communiquer son identifiant de compte ${brand()}. Le serveur vérifiera que ce compte existe.`),
      h("div", { class: "tx-form-grid" },
        h("label", { class: "tx-control" }, h("span", null, "Montant déclaré"), amount),
        h("label", { class: "tx-control" }, h("span", null, "Devise (code ISO)"), currency)),
      h("label", { class: "tx-control" }, h("span", null, "Date de conclusion (facultatif)"), date),
      h("button", { class: "btn btn-primary", type: "submit" }, "Créer le dossier"));
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const selected = eligible.find((l) => l.id === listingSelect.value);
      const type = selected?.transactionType === "Location" ? "LOCATION" : selected?.transactionType === "Vente" ? "VENTE" : null;
      if (!selected || !type) { fail(new Error("Choisissez une annonce dont le type Vente ou Location est renseigné.")); return; }
      const value = Number(amount.value);
      if (!Number.isSafeInteger(value) || value <= 0) { fail(new Error("Le montant doit être un entier positif.")); return; }
      if (!/^[A-Z]{3}$/.test(currency.value.trim().toUpperCase())) { fail(new Error("Saisissez un code de devise valide, par exemple XOF.")); return; }
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      try {
        await api("/me/transactions", { method: "POST", body: {
          type, listingId: selected.id, counterpartyId: party.value.trim(),
          declaredAmount: value, currency: currency.value.trim().toUpperCase(), concludedAt: date.value || null,
        } });
        toast("Dossier créé. L'autre partie pourra le consulter et confirmer sa déclaration.");
        await reload();
      } catch (error) { fail(error); }
      finally { submit.disabled = false; }
    });
    return h("section", { class: "tx-card" },
      h("div", { class: "tx-section-head" }, h("div", null, h("span", { class: "tx-eyebrow" }, "NOUVEAU DOSSIER"),
        h("h2", null, "Déclarer une vente ou une location"),
        h("p", { class: "tx-muted" }, "Le dossier est rattaché à l'annonce d'origine et partagé uniquement avec les deux parties."))),
      form);
  }

  function card(item) {
    const who = "Dossier auquel votre compte participe";
    return h("article", { class: "tx-card tx-dossier" },
      h("div", { class: "tx-card-top" }, h("div", null,
        h("span", { class: "tx-eyebrow" }, item.type === "LOCATION" ? "LOCATION" : "VENTE"),
        h("h3", null, `Dossier ${String(item.id).slice(0, 8).toUpperCase()}`)),
      statusBadge(item.status)),
      h("div", { class: "tx-amount" }, money(item.declaredAmount, item.currency)),
      h("div", { class: "tx-meta" }, h("span", null, `Annonce : ${item.listingId}`), h("span", null, `Créé le ${dateTime(item.history?.[0]?.created_at ?? item.history?.[0]?.createdAt)}`)),
      h("p", { class: "tx-muted" }, who),
      h("button", { class: "btn btn-outline", type: "button", "aria-controls": "tx-detail", "aria-expanded": "false", onClick: (event) => openDetail(item.id, event.currentTarget) }, "Ouvrir le dossier"));
  }

  async function openDetail(id, trigger = null) {
    if (trigger) {
      if (activeDetailTrigger && activeDetailTrigger !== trigger) activeDetailTrigger.setAttribute("aria-expanded", "false");
      activeDetailTrigger = trigger;
      trigger.disabled = true;
      trigger.setAttribute("aria-expanded", "true");
      trigger.setAttribute("aria-busy", "true");
    }
    detail.hidden = false;
    detail.replaceChildren(h("div", { class: "tx-loading", role: "status" }, "Chargement du dossier…"));
    try {
      // Le défilement est facultatif : une WebView qui ne prend pas en charge
      // scrollIntoView ne doit jamais empêcher la lecture du dossier.
      if (typeof detail.scrollIntoView === "function") {
        try { detail.scrollIntoView({ behavior: "smooth", block: "start" }); }
        catch { detail.scrollIntoView(); }
      }
      const item = await api(`/me/transactions/${encodeURIComponent(id)}`);
      const confirmations = h("div", { class: "tx-confirm-grid" },
        confirmation("Propriétaire / vendeur", item.ownerConfirmed),
        confirmation("Locataire / acheteur", item.counterpartyConfirmed));
      const proofs = item.proofs?.length ? h("ul", { class: "tx-proof-list" }, item.proofs.map((p) =>
        h("li", null, h("span", null, `${KIND[p.kind] ?? p.kind} · ${text(p.original_name ?? p.originalName, "Justificatif")}`),
          h("a", { href: `/api/me/transactions/${encodeURIComponent(id)}/proofs/${encodeURIComponent(p.id)}`, class: "tx-link" }, "Télécharger"))))
        : h("p", { class: "tx-muted" }, "Aucun justificatif ajouté.");
      const history = item.history?.length ? h("ol", { class: "tx-history" }, item.history.map((e) => {
        const nextStatus = e.to_status ?? e.toStatus;
        return h("li", null, h("strong", null, STATUS[nextStatus]?.[0] ?? nextStatus),
          h("time", null, dateTime(e.created_at ?? e.createdAt)), e.note ? h("p", null, e.note) : null);
      }))
        : h("p", { class: "tx-muted" }, "Aucun historique disponible.");
      const proofForm = ["VALIDATED", "CANCELLED"].includes(item.status) ? null : proofUploader(id);
      const confirmButton = item.canConfirm && !["VALIDATED", "CANCELLED"].includes(item.status) ? h("button", { class: "btn btn-primary", type: "button", onClick: async (event) => {
        event.currentTarget.disabled = true;
        try { await api(`/me/transactions/${encodeURIComponent(id)}/confirm`, { method: "POST", body: {} }); toast("Votre confirmation a été enregistrée."); await reload(); await openDetail(id); }
        catch (error) { fail(error); event.currentTarget.disabled = false; }
      } }, "Confirmer ma déclaration") : null;
      detail.replaceChildren(
        h("div", { class: "tx-detail-head" }, h("div", null, h("span", { class: "tx-eyebrow" }, "DOSSIER IMMOBILIER"),
          h("h2", null, `${item.type === "LOCATION" ? "Location" : "Vente"} · ${money(item.declaredAmount, item.currency)}`),
          h("p", { class: "tx-muted" }, `Référence ${item.id}`)), statusBadge(item.status),
          h("button", { class: "tx-close", type: "button", "aria-label": "Fermer le dossier", onClick: () => { detail.hidden = true; activeDetailTrigger?.setAttribute("aria-expanded", "false"); activeDetailTrigger = null; } }, "×")),
        h("div", { class: "tx-detail-grid" },
          detailBlock("Annonce d'origine", item.listingId),
          detailBlock("Propriétaire / vendeur", item.ownerId),
          detailBlock("Locataire / acheteur", item.counterpartyId),
          detailBlock("Date de conclusion", item.concludedAt ? formatDate(item.concludedAt) : "Non renseignée")),
        h("section", { class: "tx-subcard" }, h("h3", null, "Confirmations des parties"), confirmations, confirmButton),
        h("section", { class: "tx-subcard" }, h("h3", null, "Justificatifs privés"), proofs, proofForm),
        h("section", { class: "tx-subcard" }, h("h3", null, "Historique du dossier"), history),
        h("section", { class: "tx-legal" }, h("strong", null, "Commissions : en attente de validation juridique"),
          h("p", null, `Statut : ${text(item.commission?.status, "PENDING")} · Taux : non défini · Montant : non calculé. Aucun montant n'est dû ni payable.`)));
    } catch (error) {
      detail.replaceChildren(
        h("div", { class: "tx-error", role: "alert" }, error.message || "Dossier inaccessible."),
        h("button", { class: "btn", type: "button", onClick: () => openDetail(id, trigger) }, "Réessayer"),
      );
    } finally {
      if (trigger) {
        trigger.disabled = false;
        trigger.removeAttribute("aria-busy");
      }
    }
  }

  function confirmation(label, confirmed) {
    return h("div", { class: `tx-confirm ${confirmed ? "done" : ""}` },
      h("span", { "aria-hidden": "true" }, confirmed ? "✓" : "○"),
      h("div", null, h("strong", null, label), h("small", null, confirmed ? "Confirmation enregistrée" : "En attente de confirmation")));
  }
  function detailBlock(label, value) {
    return h("div", { class: "tx-detail-field" }, h("small", null, label), h("strong", null, text(value)));
  }
  function proofUploader(id) {
    const file = h("input", { type: "file", accept: "application/pdf,image/jpeg,image/png,image/webp", class: "tx-file", "aria-label": "Choisir un justificatif" });
    const kind = h("select", { class: "tx-field", "aria-label": "Type de justificatif" },
      [["CONTRACT", "Contrat"], ["RECEIPT", "Reçu"], ["IDENTITY", "Identité"], ["OTHER", "Autre"]].map(([v, l]) => h("option", { value: v }, l)));
    const button = h("button", { class: "btn btn-outline", type: "button" }, "Ajouter le justificatif");
    button.addEventListener("click", async () => {
      const selected = file.files?.[0];
      if (!selected) { fail(new Error("Choisissez un fichier.")); return; }
      if (selected.size > 2 * 1024 * 1024) { fail(new Error("Le fichier dépasse la limite de 2 Mo.")); return; }
      const reader = new FileReader();
      button.disabled = true;
      reader.onerror = () => { fail(new Error("Lecture du fichier impossible.")); button.disabled = false; };
      reader.onload = async () => {
        try {
          await api(`/me/transactions/${encodeURIComponent(id)}/proofs`, { method: "POST", body: {
            dataUrl: String(reader.result), kind: kind.value, originalName: selected.name,
          } });
          toast("Justificatif ajouté en accès privé.");
          await reload(); await openDetail(id);
        } catch (error) { fail(error); button.disabled = false; }
      };
      reader.readAsDataURL(selected);
    });
    return h("div", { class: "tx-upload" }, h("p", { class: "tx-muted" }, "PDF, JPEG, PNG ou WebP · 2 Mo maximum. Le fichier est privé et accessible uniquement aux parties autorisées et au personnel habilité."),
      kind, file, button);
  }

  root.append(h("header", { class: "tx-hero" },
    h("div", { class: "tx-hero-text" }, h("span", { class: "tx-eyebrow" }, "ESPACE PROPRIÉTAIRE & AGENCE"),
      h("h1", null, "Mes transactions immobilières"),
      h("p", null, "Déclarez et suivez les dossiers de vente ou de location liés à vos annonces.")),
    h("div", { class: "tx-kpis" }, kpi(kpiActive, "Dossiers actifs"), kpi(kpiClosed, "Clôturés"))),
    list, detail);
  mount(app, root);
  await reload();
}
