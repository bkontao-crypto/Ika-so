import { campaignLocation } from "/js/components/campaign-location.js";
import { api, fail, formatDate, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";

const STATUS = {
  SUBMITTED: ["Reçue", "pending"], IN_REVIEW: ["En modération", "pending"],
  CHANGES_REQUESTED: ["Corrections demandées", "warning"], REJECTED: ["Refusée", "danger"],
  APPROVED: ["Approuvée", "success"], APPEALED: ["Recours en attente", "pending"],
  ESCALATED: ["Recours escaladé", "warning"], APPEAL_ACCEPTED: ["Recours accepté", "success"],
  APPEAL_REJECTED: ["Recours rejeté", "danger"], APPEAL_CHANGES_REQUESTED: ["Corrections après recours", "warning"],
};
const FORMATS = [["IMAGE", "Image publicitaire"], ["BANNER", "Bannière"], ["SPONSORED_POST", "Publication sponsorisée"], ["VIDEO", "Vidéo publicitaire"]];
const DESTINATIONS = [["INTERNAL", "Page interne"], ["EXTERNAL", "Lien HTTPS externe"], ["PHONE", "Téléphone"], ["WHATSAPP", "WhatsApp"]];
const PLACEMENTS = [["HOMEPAGE", "Accueil"], ["CITY", "Ville"], ["NEIGHBORHOOD", "Quartier"], ["CATEGORY", "Catégorie"], ["RECOMMENDATIONS", "Recommandations"]];
const dateValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};
const dateLabel = (value) => value ? formatDate(value) : "Non définie";
const field = (label, control, hint) => h("label", { class: "cmp-field" }, h("span", null, label), control, hint ? h("small", { class: "cmp-hint" }, hint) : null);
const select = (name, choices, value, placeholder, required = true) => h("select", { class: "input", name: name, required: required },
  ...(placeholder ? [h("option", { value: "", selected: !value }, placeholder)] : []),
  ...choices.map(([v, label]) => h("option", { value: v, selected: v === value }, label)));

function imageFileData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Lecture de l'image impossible."));
    reader.onerror = () => reject(new Error("Lecture de l'image impossible."));
    reader.readAsDataURL(file);
  });
}

async function uploadCampaignVideo(campaignId, file) {
  const response = await fetch(`/api/me/sponsored-campaigns/${encodeURIComponent(campaignId)}/media`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": file.type },
    body: file,
  });
  let result = null;
  try { result = await response.json(); } catch { /* réponse vide */ }
  if (!response.ok) throw new Error(result?.error || "Le téléversement de la vidéo a échoué.");
  return result;
}

function campaignForm({ listings, initial = {}, mode = "create", onSave, onCancel }) {
  const resubmitting = mode === "resubmit";
  const destination = initial.destination || { type: "INTERNAL", value: "#/annonces" };
  const form = h("form", { class: "cmp-form" });
  const name = h("input", { class: "input", name: "name", maxlength: "80", value: initial.name || "", required: !resubmitting, placeholder: "Ex. : Mise en avant d'une villa" });
  const objective = h("input", { class: "input", name: "objective", maxlength: "120", value: initial.objective || "", required: !resubmitting, placeholder: "Ex. : obtenir des demandes de visite" });
  const content = h("textarea", { class: "input", name: "content", rows: "3", maxlength: "500", value: initial.content || "", required: !resubmitting, placeholder: "Présentez votre produit ou service en quelques mots." });
  const imageFile = h("input", { class: "input", name: "imageFile", type: "file", accept: "image/jpeg,image/png,image/webp", required: false });
  const videoFile = resubmitting ? null : h("input", { class: "input", name: "videoFile", type: "file", accept: "video/mp4,video/webm", required: false });
  const imagePreview = h("img", { class: "cmp-image-preview", alt: "Image d'aperçu de la campagne", src: initial.imageUrl || "", hidden: !initial.imageUrl });
  const videoPreview = resubmitting ? null : h("video", { class: "cmp-image-preview", controls: true, muted: true, preload: "metadata", hidden: true });
  let videoPreviewUrl = null;
  imageFile.addEventListener("change", () => {
    const file = imageFile.files?.[0];
    imagePreview.hidden = true;
    imagePreview.removeAttribute("src");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      imageFile.value = "";
      fail(new Error("Choisissez une image JPEG, PNG ou WebP."));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      imageFile.value = "";
      fail(new Error("L'image ne doit pas dépasser 2 Mo."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        imagePreview.src = reader.result;
        imagePreview.hidden = false;
      }
    };
    reader.readAsDataURL(file);
  });
  videoFile?.addEventListener("change", () => {
    const file = videoFile.files?.[0];
    videoPreview.hidden = true;
    videoPreview.removeAttribute("src");
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    videoPreviewUrl = null;
    if (!file) return;
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      videoFile.value = "";
      fail(new Error("Choisissez une vidéo MP4 ou WebM."));
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      videoFile.value = "";
      fail(new Error("La vidéo ne doit pas dépasser 50 Mo."));
      return;
    }
    videoPreviewUrl = URL.createObjectURL(file);
    videoPreview.src = videoPreviewUrl;
    videoPreview.hidden = false;
  });
  const destinationType = select("destinationType", DESTINATIONS, destination.type || "INTERNAL");
  const destinationValue = h("input", { class: "input", name: "destinationValue", maxlength: "300", value: destination.value || "#/annonces", required: true, placeholder: "Ex. : #/annonces, https://… ou +223…" });
  destinationType.addEventListener("change", () => {
    const contact = ["PHONE", "WHATSAPP"].includes(destinationType.value);
    destinationValue.placeholder = contact ? "Ex. : +223XXXXXXXX (indicatif pays pour WhatsApp)" : "Ex. : #/annonces ou https://…";
    if (contact && (destinationValue.value.startsWith("#/") || /^https?:\/\//i.test(destinationValue.value))) destinationValue.value = "";
    if (!contact && /^\+?[0-9 ()-]{7,24}$/.test(destinationValue.value)) destinationValue.value = "";
  });
  const format = select("format", FORMATS, initial.format || "IMAGE");
  const listing = h("select", { class: "input", name: "listingId" },
    h("option", { value: "", selected: !initial.listingId }, "Aucune annonce liée"),
    ...listings.map((item) => h("option", { value: item.id, selected: item.id === initial.listingId }, (item.title || "Annonce sans titre") + " · " + (item.neighborhood || item.city || item.id))));
  const placement = select("placement", PLACEMENTS, initial.placement || (resubmitting ? "" : "HOMEPAGE"), resubmitting && !initial.placement ? "Conserver l'emplacement actuel" : null, !resubmitting);
  const country = h("input", { class: "input", name: "country", maxlength: "80", value: initial.country || "", placeholder: "Mali" });
  const city = h("input", { class: "input", name: "city", maxlength: "120", value: initial.city || "", placeholder: "Ville" });
  const commune = h("input", { class: "input", name: "commune", maxlength: "120", value: initial.commune || "", placeholder: "Commune" });
  const neighborhood = h("input", { class: "input", name: "neighborhood", maxlength: "120", value: initial.neighborhood || "", placeholder: "Quartier" });
  const audienceContexts = h("input", { class: "input", name: "audienceContexts", maxlength: "180", value: (initial.audience?.contexts || []).join(", "), placeholder: "HOMEPAGE, CATEGORY, RECOMMENDATIONS" });
  const audienceCategories = h("input", { class: "input", name: "audienceCategories", maxlength: "180", value: (initial.audience?.categories || []).join(", "), placeholder: "Vente, Location, Terrain" });
  const category = h("input", { class: "input", name: "category", maxlength: "80", value: initial.category || "", placeholder: "Catégorie immobilière" });
  const startsAt = h("input", { class: "input", name: "startsAt", type: "date", value: dateValue(initial.startsAt) });
  const endsAt = h("input", { class: "input", name: "endsAt", type: "date", value: dateValue(initial.endsAt) });
  const ctaLabel = h("input", { class: "input", name: "ctaLabel", maxlength: "30", value: initial.ctaLabel || "", placeholder: "Ex. : En savoir plus" });
  const submitButton = h("button", { class: "btn btn-primary", type: "submit" }, resubmitting ? "Envoyer la nouvelle version" : "Soumettre à la modération");

  form.append(
    h("div", { class: "cmp-form-grid cmp-form-basic" },
      field("Nom de la campagne", name),
      field("Objectif", objective),
      field("Image principale / poster", h("div", { class: "cmp-upload" }, imageFile, imagePreview), "Image JPEG, PNG ou WebP · 2 Mo maximum. Pour une vidéo, cette image sert d’aperçu avant lecture."),
      !resubmitting ? field("Vidéo publicitaire (facultatif)", h("div", { class: "cmp-upload" }, videoFile, videoPreview), "MP4 ou WebM · 50 Mo maximum. Une image poster est obligatoire pour accompagner la vidéo.") : null,
      field("Texte publicitaire", content),
      field("Destination", h("div", { class: "cmp-destination" }, destinationType, destinationValue), "Page interne, lien HTTPS, téléphone ou WhatsApp (indicatif pays requis pour WhatsApp).")),
    h("details", { class: "cmp-advanced" },
      h("summary", null, "Options avancées (facultatif)"),
      h("div", { class: "cmp-form-grid" },
        field("Format publicitaire", format),
        field("Annonce immobilière à mettre en avant", listing, "Utilisez cette option si vous souhaitez lier une annonce déjà publiée."),
        field("Emplacement souhaité", placement),
        field("Pays", country),
        field("Ville", city),
        field("Commune", commune),
        field("Quartier", neighborhood),
        field("Catégorie", category),
        field("Contextes de navigation", audienceContexts, "Facultatif : HOMEPAGE, BUY, RENT, LAND, MAP, DISCOVER, ADVERTISERS, PARTNERS, LISTING_DETAIL, CITY, NEIGHBORHOOD, CATEGORY, RECOMMENDATIONS."),
        field("Catégories consultées", audienceCategories, "Facultatif : ciblage selon la catégorie consultée, sans profilage personnel."),
        field("Début souhaité", startsAt),
        field("Fin souhaitée", endsAt),
        field("Libellé du bouton", ctaLabel))),
    h("div", { class: "cmp-form-notes" },
      h("p", null, "Votre campagne sera examinée avant toute diffusion. Le tarif sera communiqué après approbation ; aucun paiement n'est demandé ici."),
      h("p", null, "Formats disponibles : image, bannière, publication sponsorisée et vidéo MP4/WebM. Une vidéo est toujours accompagnée d’une image poster pour garantir un aperçu propre avant lecture. Les destinations page interne, HTTPS, téléphone et WhatsApp restent prises en charge.")),
    h("div", { class: "cmp-form-actions" },
      submitButton,
      onCancel ? h("button", { class: "btn", type: "button", onClick: onCancel }, "Annuler") : null));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = (key) => String(form.elements.namedItem(key)?.value ?? "").trim();
    const body = {};
    const file = form.elements.namedItem("imageFile")?.files?.[0];
    const selectedVideo = form.elements.namedItem("videoFile")?.files?.[0] ?? null;
    if (file) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
        fail(new Error("Choisissez une image JPEG, PNG ou WebP de 2 Mo maximum."));
        return;
      }
      try { body.imageData = await imageFileData(file); } catch (error) { fail(error); return; }
    }
    if (!resubmitting) {
      body.name = value("name"); body.objective = value("objective"); body.format = selectedVideo ? "VIDEO" : (value("format") || "IMAGE"); body.content = value("content");
      body.listingId = value("listingId") || null; body.placement = value("placement") || "HOMEPAGE";
      body.country = value("country") || null; body.city = value("city") || null; body.commune = value("commune") || null;
      body.neighborhood = value("neighborhood") || null; body.category = value("category") || null;
      body.audience = { contexts: value("audienceContexts").split(",").map((item) => item.trim().toUpperCase()).filter(Boolean),
        categories: value("audienceCategories").split(",").map((item) => item.trim()).filter(Boolean) };
      body.startsAt = value("startsAt") ? new Date(value("startsAt") + "T00:00:00.000Z").toISOString() : null;
      body.endsAt = value("endsAt") ? new Date(value("endsAt") + "T00:00:00.000Z").toISOString() : null;
      body.ctaLabel = value("ctaLabel") || null;
    } else {
      ["name", "objective", "format", "content", "listingId", "placement", "country", "city", "commune", "neighborhood", "category", "ctaLabel"].forEach((key) => {
        const v = value(key); if (v) body[key] = v;
      });
      if (value("startsAt")) body.startsAt = new Date(value("startsAt") + "T00:00:00.000Z").toISOString();
      if (value("endsAt")) body.endsAt = new Date(value("endsAt") + "T00:00:00.000Z").toISOString();
      body.audience = { contexts: value("audienceContexts").split(",").map((item) => item.trim().toUpperCase()).filter(Boolean),
        categories: value("audienceCategories").split(",").map((item) => item.trim()).filter(Boolean) };
    }
    body.videoRequired = Boolean(selectedVideo);
    body.destination = { type: value("destinationType"), value: value("destinationValue") };
    if (!resubmitting && selectedVideo && !file) {
      fail(new Error("Ajoutez une image poster : elle sera affichée avant la lecture de la vidéo."));
      return;
    }
    if (!resubmitting && value("format") === "VIDEO" && !selectedVideo) {
      fail(new Error("Sélectionnez une vidéo MP4 ou WebM pour le format Vidéo publicitaire."));
      return;
    }
    if (!resubmitting && !body.listingId && !body.imageData) {
      fail(new Error("Ajoutez une image ou liez une annonce publiée dans les options avancées."));
      return;
    }
    if (submitButton.disabled) return;
    submitButton.disabled = true;
    let submitted = false;
    try { const outcome = await onSave(body, selectedVideo); submitted = outcome?.submitted === true; } catch (error) { fail(error); } finally { submitButton.disabled = submitted; }
  });
  return form;
}

function historyPanel(rows) {
  if (!rows.length) return h("p", { class: "cmp-muted" }, "Aucun événement enregistré.");
  return h("ol", { class: "cmp-timeline" }, rows.map((item) => {
    const details = item.details || {};
    const meta = [details.objective ? "Objectif : " + details.objective : "", details.format ? "Format : " + details.format : "", details.destination?.type ? "Destination : " + details.destination.type : ""].filter(Boolean).join(" · ");
    return h("li", null, h("strong", null, String(item.event_type || "Événement").replaceAll("_", " ")),
      h("small", null, dateLabel(item.created_at)), item.reason ? h("p", null, item.reason) : null, meta ? h("p", { class: "cmp-muted" }, meta) : null);
  }));
}

function metricsPanel(data, campaignId, initialFrom, initialTo) {
  const number = (value) => Number(value || 0).toLocaleString("fr-FR");
  const period = `${String(data.period.from).slice(0, 10)} → ${String(data.period.to).slice(0, 10)}`;
  const kpis = [
    ["Impressions", data.impressions.total], ["Portée unique", data.impressions.uniqueReach],
    ["Clics", data.clicks.total], ["Liens externes", data.clicks.external],
    ["Téléphone", data.clicks.phone], ["WhatsApp", data.clicks.whatsapp],
    ["Contacts initiés", data.conversions.attributedContactClicks], ["Messages envoyés", data.conversions.messagesSent],
  ];
  const fromInput = h("input", { class: "input", type: "date", value: initialFrom });
  const toInput = h("input", { class: "input", type: "date", value: initialTo });
  let root;
  const query = () => {
    const params = new URLSearchParams();
    if (fromInput.value) params.set("from", fromInput.value);
    if (toInput.value) params.set("to", toInput.value);
    return params.toString();
  };
  const refresh = h("button", { class: "btn", type: "button", onClick: async () => {
    if (fromInput.value && toInput.value && fromInput.value > toInput.value) {
      fail(new Error("La date de début doit précéder la date de fin.")); return;
    }
    refresh.disabled = true;
    try {
      const data = await api(`/me/sponsored-campaigns/${encodeURIComponent(campaignId)}/metrics?${query()}`);
      root.replaceWith(metricsPanel(data, campaignId, fromInput.value, toInput.value));
    } catch (error) { fail(error); } finally { refresh.disabled = false; }
  } }, "Appliquer la période");
  const exportUrl = (format) => `/api/me/sponsored-campaigns/${encodeURIComponent(campaignId)}/metrics.${format}?${query()}`;
  const geography = data.geography?.length
    ? h("ul", { class: "cmp-metrics-list" }, data.geography.slice(0, 8).map((row) =>
      h("li", null, [row.country, row.city, row.commune, row.neighborhood].filter(Boolean).join(" · ") || "Zone non renseignée",
        h("strong", null, number(row.impressions) + " impressions"))))
    : h("p", { class: "cmp-muted" }, "Aucune donnée géographique sur cette période.");
  const daily = data.daily?.length
    ? h("ul", { class: "cmp-metrics-list" }, data.daily.slice(-7).map((row) =>
      h("li", null, String(row.day).slice(0, 10), h("strong", null, number(row.impressions) + " impressions · " + number(row.clicks) + " clics · " + number(row.contacts) + " contacts · " + number(row.messages) + " messages"))))
    : h("p", { class: "cmp-muted" }, "Aucune activité enregistrée sur cette période.");
  const financials = data.financials?.length
    ? h("ul", { class: "cmp-metrics-list" }, data.financials.map((row) =>
      h("li", null, row.currency, h("strong", null, number(row.paid) + " payés · " + number(row.refunded) + " remboursés · " + number(row.net) + " nets"))))
    : h("p", { class: "cmp-muted" }, "Aucun paiement confirmé sur cette campagne.");
  root = h("section", { class: "card pad cmp-metrics" },
    h("h4", null, "Performance · " + period),
    h("p", { class: "cmp-muted" }, "Généré le " + String(data.generatedAt).slice(0, 16).replace("T", " ") + " UTC"),
    h("div", { class: "cmp-metrics-filters" }, field("Du", fromInput), field("Au", toInput), refresh),
    h("div", { class: "cmp-metrics-exports" },
      h("a", { class: "btn", href: exportUrl("csv"), download: `ika-so-campagne-${campaignId}.csv` }, "Exporter CSV"),
      h("a", { class: "btn", href: exportUrl("xlsx"), download: `ika-so-campagne-${campaignId}.xlsx` }, "Exporter Excel"),
      h("a", { class: "btn", href: exportUrl("pdf"), download: `ika-so-campagne-${campaignId}.pdf` }, "Rapport PDF")),
    h("div", { class: "cmp-card-meta" }, kpis.map(([label, value]) => h("span", null, h("strong", null, number(value)), " " + label))),
    h("h5", null, "Répartition géographique"), geography,
    h("h5", null, "Activité récente"), daily,
    h("h5", null, "Finances · cumul de la campagne"), financials,
    h("p", { class: "cmp-muted" }, data.definitions.clicks),
    h("p", { class: "cmp-muted" }, data.definitions.conversions),
    h("p", { class: "cmp-muted" }, data.definitions.financials));
  return root;
}

export async function campaignsPage() {
  if (needLogin()) return;
  if (!document.querySelector('link[href="/css/campaigns.css"]')) {
    const link = document.createElement("link"); link.rel = "stylesheet"; link.href = "/css/campaigns.css"; document.head.append(link);
  }
  let rows;
  try { rows = await api("/me/sponsored-campaigns"); }
  catch (error) {
    mount(app, h("section", { class: "container cmp-page" },
      h("div", { class: "cmp-header" }, h("p", { class: "cmp-eyebrow" }, "ESPACE ANNONCEUR"), h("h1", null, "Mes campagnes publicitaires")),
      h("div", { class: "card pad stack" }, h("h2", null, "Accès à la publicité"),
        h("p", null, error?.message || "Votre compte ne peut pas encore accéder à ce service."),
        h("p", null, "Un compte actif et un numéro de téléphone vérifié sont nécessaires pour soumettre une campagne."),
        h("a", { class: "btn btn-primary", href: "#/profil?tab=parametres" }, "Vérifier mon compte"))));
    return;
  }
  const listings = await api("/me/listings").catch(() => []);
  const publishedListings = listings.filter((item) => item.status === "PUBLISHED");
  const sponsorProducts = await api("/orders/catalog/SPONSORED").catch(() => []);
  const campaignProducts = sponsorProducts.filter((product) => product.campaignSponsorship)
    .sort((left, right) => Number(left.durationDays) - Number(right.durationDays));

  async function payCampaignOrder(orderId) {
    const { instructions, paymentUrl } = await api(`/orders/${encodeURIComponent(orderId)}/pay`, { method: "POST", body: {} });
    if (paymentUrl) { toast("Redirection vers le paiement sécurisé…"); location.href = paymentUrl; return; }
    toast(instructions || "Consultez vos paiements pour terminer le règlement.");
    location.hash = "#/paiements";
  }
  const host = h("section", { class: "container cmp-page" });
  mount(app, host);

  async function refresh() {
    try { rows = await api("/me/sponsored-campaigns"); draw(); } catch (error) { fail(error); }
  }
  function campaignCard(row) {
    const state = STATUS[row.status] || [row.status || "État inconnu", "neutral"];
    const history = h("div", { class: "cmp-history", hidden: true });
    const metricsHost = h("div", { class: "cmp-metrics-host", hidden: true });
    const revisionHost = h("div", { class: "cmp-revision-host" });
    const paymentPanel = h("div", { class: "cmp-payment-panel" });
    const approved = ["APPROVED", "APPEAL_ACCEPTED"].includes(row.status);
    const canPurchase = approved && (
      (row.campaign_status === "DRAFT" && !row.order_id) ||
      (row.can_renew === true && (!row.order_id || row.order_status === "ACTIVATED"))
    );
    if (canPurchase && campaignProducts.length) {
      const duration = h("select", { class: "input", "aria-label": "Durée de diffusion" },
        ...campaignProducts.map((product) => h("option", { value: product.durationDays },
          `${product.durationDays} jours · ${Number(product.amount).toLocaleString("fr-FR")} ${product.currency === "XOF" ? "FCFA" : product.currency}`)));
      const priceNote = h("p", { class: "cmp-muted" });
      const conditionsNote = h("p", { class: "cmp-muted" });
      const acceptTerms = h("input", { type: "checkbox" });
      const termsLabel = h("label", { class: "cmp-terms" }, acceptTerms, " J'accepte les conditions de cette formule.");
      const selectedProduct = () => campaignProducts.find((product) => Number(product.durationDays) === Number(duration.value));
      const updatePrice = () => {
        const product = selectedProduct();
        priceNote.textContent = product
          ? `Montant calculé par le catalogue : ${Number(product.amount).toLocaleString("fr-FR")} ${product.currency === "XOF" ? "FCFA" : product.currency} pour ${product.durationDays} jours.`
          : "Aucune formule disponible.";
        conditionsNote.textContent = product?.conditions || "";
        termsLabel.hidden = !(Number(product?.termsVersion) > 0);
        acceptTerms.checked = false;
      };
      duration.addEventListener("change", updatePrice);
      updatePrice();
      const orderButton = h("button", { class: "btn btn-primary", type: "button", onClick: async () => {
        const product = selectedProduct();
        if (!product) return;
        if (Number(product.termsVersion) > 0 && !acceptTerms.checked) {
          toast("Acceptez les conditions de cette formule pour continuer.", true);
          return;
        }
        orderButton.disabled = true;
        try {
          const order = await api(`/me/sponsored-campaigns/${encodeURIComponent(row.campaign_id)}/sponsorship-order`, {
            method: "POST", body: { durationDays: Number(product.durationDays), termsVersion: product.termsVersion, acceptTerms: acceptTerms.checked },
          });
          await refresh();
          await payCampaignOrder(order.id);
        } catch (error) { orderButton.disabled = false; fail(error); }
      } }, "Créer la commande et payer");
      paymentPanel.append(h("strong", null, row.can_renew === true ? "Campagne expirée — choisissez une nouvelle durée" : "Campagne approuvée — choisissez votre durée"), duration, priceNote, conditionsNote, termsLabel, orderButton);
    } else if (canPurchase && !campaignProducts.length) {
      paymentPanel.append(h("p", { class: "cmp-muted" }, "Votre campagne est approuvée. Les formules tarifaires ne sont pas encore ouvertes par l'administration ; aucun paiement ne peut être lancé pour le moment."));
    } else if (row.order_id && ["PENDING", "PAYMENT_INITIATED"].includes(row.order_status)) {
      paymentPanel.append(
        h("p", null, `Paiement à effectuer : ${Number(row.order_amount).toLocaleString("fr-FR")} ${row.order_currency === "XOF" ? "FCFA" : row.order_currency} · commande ${row.order_reference || row.order_id}`),
        h("button", { class: "btn btn-primary", type: "button", onClick: () => payCampaignOrder(row.order_id).catch(fail) }, "Payer la campagne"));
    } else if (row.order_status === "ACTIVATED" && row.campaign_status === "ACTIVE") {
      paymentPanel.append(h("p", { class: "cmp-paid" }, "Paiement confirmé : votre campagne est en diffusion jusqu'au " + dateLabel(row.ends_at) + "."));
    }
    const creativeAssets = Array.isArray(row.creative_assets) ? row.creative_assets : [];
    const hasVideo = creativeAssets.some((url) => typeof url === "string" && /\.(mp4|webm)$/i.test(url));
    let videoRetryPanel = null;
    if (row.status === "SUBMITTED" && row.campaign_status === "DRAFT" && row.image_url && !hasVideo) {
      const retryFile = h("input", { class: "input", type: "file", accept: "video/mp4,video/webm" });
      const retryButton = h("button", { class: "btn", type: "button", onClick: async () => {
        const file = retryFile.files?.[0];
        if (!file) { toast("Choisissez une vidéo MP4 ou WebM.", true); return; }
        if (!["video/mp4", "video/webm"].includes(file.type) || file.size > 50 * 1024 * 1024) {
          toast("La vidéo doit être au format MP4 ou WebM et ne pas dépasser 50 Mo.", true);
          return;
        }
        retryButton.disabled = true;
        try {
          await uploadCampaignVideo(row.campaign_id, file);
          toast("Vidéo ajoutée à votre dossier de modération.");
          await refresh();
        } catch (error) { retryButton.disabled = false; fail(error); }
      } }, "Joindre la vidéo");
      videoRetryPanel = h("div", { class: "cmp-upload" },
        h("p", { class: "cmp-muted" }, "Votre campagne est soumise, mais aucune vidéo n'est encore associée. Vous pouvez l'ajouter ici sans créer une nouvelle campagne."),
        retryFile, retryButton);
    }
    const card = h("article", { class: "card cmp-card" },
      h("div", { class: "cmp-card-top" },
        h("div", null, h("h3", null, row.name || "Campagne sans nom"),
          h("p", { class: "cmp-muted" }, "Créée le " + dateLabel(row.created_at) + " · Version " + (row.revision || 1))),
        h("span", { class: "cmp-status " + state[1] }, state[0])),
      row.campaign_status === "ACTIVE" ? h("p", { class: "cmp-paid" }, "Diffusion active") :
        row.campaign_status === "ENDED" ? h("p", { class: "cmp-muted" }, "Diffusion terminée") : null,
      row.image_url ? h("img", { class: "cmp-card-image", src: row.image_url, alt: "Visuel de la campagne", loading: "lazy" }) : null,
      creativeAssets.filter((url) => typeof url === "string" && /\.(mp4|webm)$/i.test(url)).map((url) =>
        h("video", { class: "cmp-card-video", src: url, poster: row.image_url || undefined, controls: true, playsinline: true, preload: "metadata" })),
      videoRetryPanel,
      h("div", { class: "cmp-card-meta" }, h("span", null, "Début : " + dateLabel(row.starts_at)), h("span", null, "Fin : " + dateLabel(row.ends_at))),
      row.decision_reason ? h("p", { class: "cmp-reason" }, h("strong", null, "Décision : "), row.decision_reason) : null,
      row.appeal_decision_reason ? h("p", { class: "cmp-reason" }, h("strong", null, "Recours : "), row.appeal_decision_reason) : null,
      paymentPanel.childNodes?.length ? paymentPanel : null,
      h("div", { class: "cmp-actions" },
        h("button", { class: "btn", type: "button", onClick: async () => {
          if (!history.hidden) { history.hidden = true; return; }
          try { history.replaceChildren(historyPanel(await api(`/me/sponsored-campaigns/${encodeURIComponent(row.campaign_id)}/history`))); history.hidden = false; }
          catch (error) { fail(error); }
        } }, "Voir l'historique"),
        h("button", { class: "btn", type: "button", onClick: async (event) => {
          if (!metricsHost.hidden) { metricsHost.hidden = true; return; }
          const button = event.currentTarget; button.disabled = true;
          try {
            const to = new Date().toISOString().slice(0, 10);
            const from = new Date(Date.now() - 29 * 24 * 60 * 60_000).toISOString().slice(0, 10);
            const params = new URLSearchParams({ from, to });
            const data = await api(`/me/sponsored-campaigns/${encodeURIComponent(row.campaign_id)}/metrics?${params}`);
            metricsHost.replaceChildren(metricsPanel(data, row.campaign_id, from, to)); metricsHost.hidden = false;
          }
          catch (error) { fail(error); } finally { button.disabled = false; }
        } }, "Voir les statistiques"),
        row.campaign_status === "ACTIVE" && campaignLocation(row) ? h("a", { class: "btn", href: campaignLocation(row), title: "Une campagne est montrée au plus 3 fois par visiteur sur 24 heures." }, "Voir où elle s’affiche") : null,
        row.status === "REJECTED" ? h("button", { class: "btn", type: "button", onClick: async () => {
          const reason = window.prompt("Expliquez votre recours (5 caractères minimum) :");
          if (reason == null) return;
          if (reason.trim().length < 5) { fail(new Error("Le motif du recours doit contenir au moins cinq caractères.")); return; }
          try {
            await api(`/me/sponsored-campaign-cases/${encodeURIComponent(row.case_id)}/appeal`, { method: "POST", body: { reason: reason.trim() } });
            toast("Votre recours a été transmis. Le délai cible de traitement est de 48 heures."); await refresh();
          } catch (error) { fail(error); }
        } }, "Contester la décision") : null,
        ["CHANGES_REQUESTED", "APPEAL_CHANGES_REQUESTED", "APPROVED", "APPEAL_ACCEPTED"].includes(row.status) ? h("button", { class: "btn btn-primary", type: "button", onClick: async () => {
          try {
            const events = await api(`/me/sponsored-campaigns/${encodeURIComponent(row.campaign_id)}/history`);
            const latest = [...events].reverse().find((item) => ["SUBMITTED", "RESUBMITTED"].includes(item.event_type));
            const details = latest?.details || {};
            const form = campaignForm({
              listings: publishedListings, mode: "resubmit",
              initial: {
                name: row.name, objective: details.objective, format: details.format, destination: details.destination,
                content: row.content, imageUrl: row.image_url, listingId: row.listing_id, ctaLabel: row.cta_label,
                placement: row.sponsored_placement, country: row.sponsored_country, city: row.sponsored_city,
                commune: row.sponsored_commune, neighborhood: row.sponsored_neighborhood,
                category: row.sponsored_category, audience: details.audience,
                startsAt: row.starts_at, endsAt: row.ends_at,
              },
              onCancel: () => revisionHost.replaceChildren(),
              onSave: async (body) => {
                await api(`/me/sponsored-campaigns/${encodeURIComponent(row.campaign_id)}/resubmit`, { method: "POST", body: body });
                toast("Nouvelle version transmise à la modération."); await refresh();
              },
            });
            revisionHost.replaceChildren(h("div", { class: "cmp-revision-form" }, h("h4", null, "Nouvelle version"), form));
          } catch (error) { fail(error); }
        } }, "Modifier et resoumettre") : null),
      history, metricsHost, revisionHost);
    return card;
  }
  function draw() {
    const create = campaignForm({
      listings: publishedListings, mode: "create",
      onSave: async (body, videoFile) => {
        const created = await api("/me/sponsored-campaigns", { method: "POST", body: body });
        if (videoFile) {
          try { await uploadCampaignVideo(created.campaignId, videoFile); }
          catch (error) {
            toast("Campagne soumise, mais la vidéo n'a pas été jointe : " + error.message, true);
            await refresh();
            return { submitted: true };
          }
        }
        toast("Campagne soumise à la modération. Aucun paiement n'a été déclenché."); await refresh();
        return { submitted: true };
      },
    });
    const cards = rows.length ? rows.map(campaignCard) : [h("div", { class: "cmp-empty" },
      h("strong", null, "Aucune campagne pour le moment"),
      h("p", null, "Préparez votre première campagne : elle sera examinée avant toute proposition tarifaire."))];
    host.replaceChildren(
      h("header", { class: "cmp-header" }, h("p", { class: "cmp-eyebrow" }, "ESPACE ANNONCEUR"),
        h("h1", null, "Mes campagnes publicitaires"),
        h("p", null, "Soumettez une campagne, suivez sa modération, corrigez-la ou exercez un recours. La soumission ne déclenche aucun paiement.")),
      h("section", { class: "card cmp-create" },
        h("div", { class: "cmp-section-title" }, h("h2", null, "Créer une campagne"), h("span", { class: "cmp-tag" }, "Soumise à modération")), create),
      h("section", { class: "cmp-list-section" },
        h("div", { class: "cmp-section-title" }, h("h2", null, "Mes campagnes"), h("span", { class: "cmp-count" }, String(rows.length))),
        h("div", { class: "cmp-list" }, cards)));
  }
  draw();
}
