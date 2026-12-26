import { api, daysLeft, fail, formatPrice, h, mount, readProofFile, toast } from "/js/dom.js";
import { S, app, clearSession, refreshSession } from "/js/core/state.js";
import { go, needLogin } from "/js/core/router.js";
import { listingCard } from "/js/components/listing-card.js";
import { field, passwordField } from "/js/components/ui.js";
import { linkBar } from "/js/components/profile-tabs.js";
import { mfaSecurityCard } from "/js/components/mfa-security.js";
import { brand, brandSlug } from "../core/brand.js";

const STATUS_LABEL = { CORRECTION: "À corriger", SUSPENDED: "Suspendue", PENDING: "En attente", SCHEDULED: "Programmée", PUBLISHED: "En ligne", REJECTED: "Refusée", SOLD: "Vendue", RENTED: "Louée", ARCHIVED: "Archivée", EXPIRED: "Expirée", DRAFT: "Brouillon" };
const DAY = 86_400_000;
const dayStr = (ms) => new Date(ms).toISOString().slice(0, 10); // jours UTC = jours du Mali (UTC+0)
const CONFIRM = {
  SOLD: "Confirmez-vous que ce bien a été vendu ?",
  RENTED: "Confirmez-vous que ce bien a été loué ?",
  ARCHIVED: "Archiver cette annonce ? Elle ne sera plus visible publiquement et restera dans vos archives.",
  RENEW: "Confirmez-vous la nouvelle date d'expiration ?",
};

/** Consentement explicite à la newsletter (facultatif, non précoché, retirable à tout moment). */
function newsletterCard() {
  const box = h("input", { type: "checkbox", disabled: true, onChange: async (e) => {
    try { await api("/me/newsletter", { method: "PUT", body: { subscribed: e.target.checked } }); toast(e.target.checked ? "Abonnement à la newsletter enregistré." : "Désabonnement enregistré."); }
    catch (error) { e.target.checked = !e.target.checked; fail(error); }
  } });
  api("/me/newsletter").then((r) => { box.checked = r.subscribed === true; box.disabled = false; }).catch(() => {});
  return h("article", { class: "card pad stack" },
    h("h2", null, "Newsletter"),
    h("p", { class: "small muted" }, "Facultatif. " + brand() + " ne vous envoie la newsletter que si vous la demandez ici, et vous pouvez l'arrêter à tout moment."),
    h("label", { class: "row" }, box, h("span", null, "Je veux recevoir la newsletter d'" + brand() + " par e-mail")));
}

/** Accès au centre de contrôle des annonceurs Premium certifiés (ou explication de ce qui manque). */
function centreCard(access) {
  if (!access) return null;
  if (access.eligible) return h("article", { class: "card pad stack" }, h("h2", null, "Centre de contrôle Premium"),
    h("p", { class: "small muted" }, `${access.unlimited ? "Premium actif sans limite de durée" : `Premium actif jusqu'au ${new Date(access.premiumUntil).toLocaleDateString("fr-FR")}`}. Statistiques, carte de vos annonces, messages, alertes et échéances.`),
    h("a", { class: "btn btn-gold", href: "#/centre" }, "Ouvrir le centre de contrôle"));
  if (access.premium && !access.certified) return h("article", { class: "card pad stack" }, h("h2", null, "Mon espace"),
    h("p", { class: "small muted" }, "Premium payé mais profil non certifié (agence vérifiée ou titre foncier contrôlé requis)."),
    h("a", { class: "btn", href: "#/profil" }, "Compléter la certification"));
  return h("article", { class: "card pad stack" }, h("h2", null, "Mon espace"),
    h("p", { class: "small muted" }, "Vos annonces, messages et visites au même endroit, avec un aperçu de ce que Premium débloque."),
    h("a", { class: "btn btn-primary", href: "#/centre" }, "Ouvrir mon espace"));
}

export async function minePage() {
  if (needLogin()) return;
  // Vendu / Louée / Archiver / Prolonger : confirmation avant validation ; les règles (30 jours au plus…) sont revérifiées par le serveur.
  async function act(id, outcome, extra = {}) {
    if (CONFIRM[outcome] && !window.confirm(CONFIRM[outcome])) return;
    try { await api(`/listings/${encodeURIComponent(id)}/outcome`, { method: "POST", body: { outcome, ...extra } }); toast("Annonce mise à jour."); minePage(); } catch (error) { fail(error); }
  }
  const items = await api("/me/listings");
  const maxExt = Math.min(Number((await api("/me/expiry-alerts").catch(() => ({}))).maxExtensionDays) || 30, 30);
  const proofs = await api("/me/proofs").catch(() => []);
  const featured = await api("/me/featured-requests").catch(() => []);
  // Prolongation : le propriétaire choisit une nouvelle date de fin, 30 jours au plus à partir d'aujourd'hui.
  function extendParts(item) {
    if (!["PUBLISHED", "EXPIRED"].includes(item.status)) return [];
    const date = h("input", { class: "input", type: "date", "aria-label": "Nouvelle date de fin", min: dayStr(Date.now() + DAY), max: dayStr(Date.now() + maxExt * DAY), value: dayStr(Date.now() + maxExt * DAY) });
    const box = h("div", { class: "card pad stack", style: "width:100%" },
      h("strong", null, "Prolonger la publication"),
      h("p", { class: "small muted" }, `Choisissez la nouvelle date de fin : ${maxExt} jours au maximum à partir d'aujourd'hui.`),
      date,
      h("div", { class: "row" },
        h("button", { class: "btn btn-primary", type: "button", onClick: () => act(item.id, "RENEW", { until: date.value }) }, "Valider la nouvelle date"),
        h("button", { class: "btn", type: "button", onClick: () => { box.hidden = true; } }, "Annuler")));
    box.hidden = true;
    return [h("button", { class: "btn btn-small", type: "button", onClick: () => { box.hidden = !box.hidden; } }, "Prolonger"), box];
  }
  // Mise à la une sans formule payante : demande gratuite envoyée directement à l'équipe (aucun paiement).
  function featuredParts(item) {
    if (item.status !== "PUBLISHED" || offers.length) return [];
    if (item.featured) return [h("span", { class: "small muted" }, "Cette annonce est déjà à la une.")];
    if (featured.some((r) => r.listingId === item.id && r.status === "PENDING")) {
      return [h("span", { class: "small muted" }, "Demande de mise à la une envoyée : en attente de l'équipe.")];
    }
    const textarea = h("textarea", { class: "input", rows: 3, maxlength: 500, placeholder: "Ce que vous voulez mettre en avant (facultatif)" });
    const send = async () => {
      try {
        await api("/me/featured-requests", { method: "POST", body: { listingId: item.id, message: textarea.value.trim() } });
        toast("Demande envoyée à l'équipe " + brand() + ".");
        minePage();
      } catch (error) { fail(error); }
    };
    const box = h("div", { class: "card pad stack", style: "width:100%" },
      h("strong", null, "Demander la mise à la une"),
      h("p", { class: "small muted" }, "Votre demande part directement à l'équipe " + brand() + ", qui vous répondra. Elle est gratuite."),
      textarea,
      h("div", { class: "row" },
        h("button", { class: "btn btn-primary", type: "button", onClick: send }, "Envoyer la demande"),
        h("button", { class: "btn", type: "button", onClick: () => { box.hidden = true; } }, "Annuler")));
    box.hidden = true;
    return [h("button", { class: "btn btn-small btn-gold", type: "button", onClick: () => { box.hidden = !box.hidden; } }, "Demander la mise à la une"), box];
  }
  const PROOF = { PENDING: "pièce en cours de contrôle", ACCEPTED: "pièce acceptée", REFUSED: "pièce refusée" };
  async function sendProof(kind, listingId, file) {
    if (!file) return;
    try {
      await api("/me/proofs", { method: "POST", body: { kind, listingId, fileData: await readProofFile(file) } });
      toast("Pièce envoyée. Une personne de l'équipe la contrôlera.");
      minePage();
    } catch (error) { fail(error); }
  }
  const offers = (await api("/offers").catch(() => ({ offers: [] }))).offers.filter((o) => o.kind !== "PREMIUM");
  async function boost(listingId) {
    const choice = offers.length === 1 ? offers[0] : offers.find((o) => window.confirm(`${o.label} : ${o.priceXof.toLocaleString("fr-FR")} FCFA ? (OK = choisir, Annuler = voir la suivante)`));
    if (!choice) return;
    try {
      const { instructions, paymentUrl } = await api("/payments/checkout", { method: "POST", body: { offerCode: choice.code, listingId } });
      if (paymentUrl) { toast("Redirection vers la page de paiement…"); location.href = paymentUrl; return; }
      toast(instructions);
      location.hash = "#/paiements";
    } catch (error) { fail(error); }
  }
  const ui = await import("/js/components/espace.js"); ui.loadCss();
  const premiumBlock = ui.premiumCard(await api("/me/center/access").catch(() => null), "compte");
  mount(app,
    premiumBlock,
    h("div", { class: "row-between" },
      h("div", null, h("h1", { class: "title" }, "Mes annonces"), h("p", { class: "muted small" }, "Le motif de refus s'affiche ici, sans détour.")),
      h("div", { class: "row" }, offers.length ? h("a", { class: "btn", href: "#/paiements" }, "Mes paiements") : null, h("a", { class: "btn", href: "#/formules" }, "Formules"), h("a", { class: "btn btn-gold", href: "#/publier" }, "Nouvelle annonce"))),
    items.length ? null : h("p", { class: "card pad muted" }, "Vous n'avez pas encore déposé d'annonce."),
    h("ul", { class: "stack" }, items.map((item) => {
      const left = item.expiresAt ? daysLeft(item.expiresAt) : null;
      const expired = item.status === "EXPIRED" || (item.status === "PUBLISHED" && left != null && left <= 0);
      const markable = ["PUBLISHED", "EXPIRED"].includes(item.status);
      const statusLabel = item.status === "ARCHIVED" && item.archivedMode === "AUTO" ? "Archivée automatiquement" : STATUS_LABEL[item.status] ?? item.status;
      const btn = (label, onClick, cls = "") => h("button", { class: `btn btn-small ${cls}`, type: "button", onClick }, label);
      return h("li", { class: "card list-item" },
        h("img", { src: item.imageUrl, alt: "" }),
        h("div", { class: "grow" },
          h("span", { class: "pill pill-gold" }, expired ? "Expirée" : statusLabel),
          h("h2", null, item.title),
          h("p", { class: "small muted" }, `${formatPrice(item.price, item.transactionType)} · ${item.neighborhood}`),
          expired ? h("p", { class: "small" }, "Plus visible : la date de fin de publication est passée. Prolongez (30 jours au plus), marquez-la ou archivez-la ; sans action, elle sera archivée automatiquement.")
            : item.status === "PUBLISHED" && left != null && left <= 7 ? h("p", { class: "small" }, `Visible encore ${left} jour(s).`) : null,
          item.status === "SCHEDULED" ? h("p", { class: "small" }, "Validée : elle sera visible à sa date de début.") : null,
          item.moderationNote ? h("p", { class: "small" }, `Motif : ${item.moderationNote}`) : null,
          item.documentVerified ? h("p", { class: "small" }, "Titre foncier contrôlé par l'équipe") : null,
          proofs.filter((p) => p.listingId === item.id).slice(0, 1).map((p) => h("p", { class: "small" }, `Justificatif : ${PROOF[p.status]}${p.note ? ` — ${p.note}` : ""}`))),
        h("div", { class: "row" },
          item.status === "PUBLISHED" ? h("a", { class: "btn btn-small", href: `#/annonce/${encodeURIComponent(item.id)}` }, "Aperçu") : null,
          item.status !== "ARCHIVED" ? h("a", { class: "btn btn-small", href: `#/localiser/${encodeURIComponent(item.id)}` }, "Localiser") : null,
          ["PUBLISHED", "REJECTED", "CORRECTION", "EXPIRED", "PENDING"].includes(item.status) ? h("a", { class: "btn btn-small", href: `#/modifier/${encodeURIComponent(item.id)}` }, "Modifier") : null,
          item.status === "PUBLISHED" && offers.length ? btn("Mettre à la une", () => boost(item.id), "btn-gold") : null,
          ...featuredParts(item),
          ...extendParts(item),
          markable ? btn(item.transactionType === "Location" ? "Marquer loué" : "Marquer vendu", () => act(item.id, item.transactionType === "Location" ? "RENTED" : "SOLD")) : null,
          ["REJECTED", "CORRECTION", "EXPIRED"].includes(item.status) ? btn("Renvoyer", () => act(item.id, "RESUBMIT"), "btn-primary") : null,
          ["PUBLISHED", "PENDING"].includes(item.status) && !item.documentVerified
            ? h("label", { class: "btn btn-small" }, "Joindre un justificatif", h("input", { class: "sr-only", type: "file", accept: "image/*,application/pdf", "aria-label": `Justificatif pour ${item.title}`, onChange: (e) => sendProof("DOCUMENT_FONCIER", item.id, e.target.files?.[0]) })) : null,
          !["ARCHIVED", "SUSPENDED"].includes(item.status) ? btn("Archiver", () => act(item.id, "ARCHIVED"), "btn-quiet") : null));
    })));
}

export async function favoritesPage() {
  if (needLogin()) return;
  const items = await api("/me/favorites");
  const pubs = await api("/me/publication-favorites").catch(() => []);
  const favorites = new Set(items.map((i) => i.id));
  const pubCard = (p) => h("article", { class: "card pad stack" }, h("strong", null, p.author.name), h("p", { class: "muted" }, p.content.length > 200 ? `${p.content.slice(0, 200)}…` : p.content),
    h("div", { class: "row" }, h("a", { class: "btn btn-small", href: `#/decouvrir?p=${encodeURIComponent(p.id)}` }, "Voir la publication"),
      h("button", { class: "btn btn-small btn-quiet", type: "button", onClick: async (e) => { try { await api(`/discover/${encodeURIComponent(p.id)}/favorite`, { method: "POST", body: {} }); e.target.closest("article").remove(); toast("Retirée de vos favoris."); } catch (error) { fail(error); } } }, "Retirer")));
  mount(app, h("h1", { class: "title" }, "Favoris"),
    items.length ? h("div", { class: "listing-grid" }, items.map((i) => listingCard(i, favorites))) : (pubs.length ? null : h("p", { class: "card pad muted" }, "Aucun favori pour le moment.")),
    pubs.length ? h("section", { class: "stack" }, h("h2", null, "Publications de Découvrir"), pubs.map(pubCard)) : null);
}

/** Réglages du compte (rôles, accès, alertes, données…) : contenu de l'onglet « Paramètres & Confidentialité » du profil. */
// embedded : utilisé dans « Mon profil » qui affiche déjà identité, rôle et lien du profil public (pas de doublon).
export async function accountSettings(refresh = () => {}, { embedded = false } = {}) {
  await refreshSession();
  const m = S.meta;
  const prefs = await api("/me/notify-prefs").catch(() => null);
  const access = await api("/me/center/access").catch(() => null);
  // Compte déjà annonceur (demande approuvée, même règle que la publication côté serveur) : la carte « Devenir annonceur » disparaît.
  const apps = await api("/me/advertiser-applications").catch(() => []);
  const required = (await api("/config/advertiser").catch(() => ({ applicationRequired: true }))).applicationRequired !== false;
  const isAdvertiser = !required || (Array.isArray(apps) && apps.some((a) => a.status === "APPROVED"));
  let premiumBlock = null;
  if (access && !embedded) { const ui = await import("/js/components/espace.js"); ui.loadCss(); premiumBlock = ui.premiumCard(access, "compte"); }
  // Le profil canonique possède déjà le contrôle de consentement ; ne pas relire ni afficher un doublon en mode intégré.
  const stats = embedded ? null : await api("/me/analytics-consent").catch(() => null);
  const saveStats = async (accepted) => { try { await api("/me/analytics-consent", { method: "PUT", body: { accepted } }); toast(accepted ? "Statistiques autorisées." : "Statistiques refusées."); refresh(); } catch (error) { fail(error); } };
  const savePrefs = async (body) => { try { await api("/me/notify-prefs", { method: "PUT", body }); toast("Préférences enregistrées."); refresh(); } catch (error) { fail(error); } };
  const status = { ACTIVE: "Actif", RESTRICTED: "Restreint", BANNED: "Bloqué" }[m.accountStatus] ?? m.accountStatus;
  const agencyStatusLabel = {
    VERIFIED: "Agence vérifiée",
    PENDING_DOCUMENTS: "Demande approuvée — RCCM attendu",
    PENDING_APPROVAL: m.agencyProofAccepted ? "RCCM accepté — demande en cours de validation" : "Demande Agence en cours d'examen",
    DECLARED: "Agence déclarée — en attente de vérification",
    REJECTED: "Demande Agence refusée",
  }[m.agencyStatus] ?? "Agence — en attente de vérification";

  // Profil unique : tous les rôles et accès dans une seule vue
  const roles = [];
  roles.push(h("span", { class: "pill" }, m.displayRole || "Annonceur"));
  if (m.staffRole && m.staffRole !== "USER") roles.push(h("span", { class: "pill pill-dark" }, m.staffRole));
  if (access?.premium) roles.push(h("span", { class: "pill pill-gold" }, "Premium"));
  if (access?.certified) roles.push(h("span", { class: "pill pill-green" }, "Certifié"));

  const hasOwnerCenter = m.staffRole === "SUPERADMIN";
  const accessLinks = [];
  // Un seul accès Owner pour le SUPERADMIN : le bouton principal remplace le doublon staff.
  if (m.staffRole && m.staffRole !== "USER" && !hasOwnerCenter) {
    accessLinks.push({ label: `Centre de contrôle staff${m.pendingCount ? ` (${m.pendingCount})` : ""}`, href: "/owner" });
  }
  if (access?.eligible) {
    accessLinks.push({ label: "Centre Premium", href: "#/centre" });
  } else if (access?.premium) {
    accessLinks.push({ label: "Compléter la certification", href: "#/profil" });
  }
  if (access?.premium || m.staffRole !== "USER") {
    accessLinks.push({ label: "Annonces sponsorisées", href: "#/partenaires" });
  }

  return h("div", { class: "stack" },
    embedded ? null : h("div", { class: "row", style: "flex-wrap:wrap;gap:8px;margin:12px 0" }, roles),
    hasOwnerCenter ? h("a", { class: "btn btn-primary acc-owner-cta", href: "/owner" },
      h("span", null, "Owner Control Center"),
      h("span", { "aria-hidden": "true" }, "→")) : null,
    accessLinks.length ? linkBar({ label: "Accès du compte", items: accessLinks, wrap: true }).node : null,
    h("div", { class: "grid" },
      embedded ? null : h("article", { class: "card pad stack" },
        h("p", { class: "small muted" }, "Identité"), h("h2", null, m.fullName || S.user.name), h("p", { class: "muted" }, S.user.email),
        h("p", null, `Rôle affiché : ${m.displayRole || "—"}`),
        h("p", null, m.phoneVerified ? `Numéro confirmé : ${m.phone}${m.verifiedBySms ? " (SMS)" : ""}` : "Numéro pas encore vérifié.")),
      h("article", { class: "card pad stack acc-head" },
        h("p", { class: "acc-eyebrow" }, "Compte & permissions"),
        h("div", { class: "acc-details" },
          h("div", { class: "acc-detail" },
            h("span", { class: "acc-detail-label" }, "État"),
            h("span", { class: `acc-state acc-state-${({ ACTIVE: "active", RESTRICTED: "restricted", BANNED: "banned" })[m.accountStatus] || "neutral"}` }, status)),
          m.staffRole && m.staffRole !== "USER" ? h("div", { class: "acc-detail" },
            h("span", { class: "acc-detail-label" }, "Équipe"),
            h("strong", { class: "acc-detail-value" }, ({ SUPERADMIN: "Superadmin", ADMIN: "Administrateur", MODERATOR: "Modérateur" })[m.staffRole] || m.staffRole)) : null,
          h("div", { class: "acc-detail" },
            h("span", { class: "acc-detail-label" }, "Compte"),
            h("strong", { class: "acc-detail-value" }, access?.premium
              ? `Premium actif${access.premiumUntil ? ` jusqu'au ${new Date(access.premiumUntil).toLocaleDateString("fr-FR")}` : ""}`
              : (m.displayRole || "Standard")))),
        m.statusReason ? h("p", { class: "small" }, `Motif : ${m.statusReason}`) : null)),
    m.displayRole && /agence|agent/i.test(m.displayRole) ? h("article", { class: "card pad stack" },
      h("h2", null, "Statut de l'agence"),
      h("p", { class: m.agencyVerified ? "pill pill-green" : "pill" }, agencyStatusLabel),
      m.agencyVerified
        ? h("p", { class: "small muted" }, "Les fonctionnalités réservées aux agences vérifiées sont activées.")
        : h("p", { class: "small muted" }, "Les fonctionnalités professionnelles Agence restent bloquées jusqu'à l'approbation de la demande et l'acceptation du RCCM."),
      !m.agencyProofAccepted ? h("label", { class: "btn" }, "Envoyer le RCCM", h("input", { class: "sr-only", type: "file", accept: "image/*,application/pdf", "aria-label": "Registre de commerce", onChange: async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try { await api("/me/proofs", { method: "POST", body: { kind: "AGENCE", fileData: await readProofFile(file) } }); toast("Pièce envoyée."); } catch (error) { fail(error); }
      } })) : null) : null,
    prefs && (prefs.emailAvailable || prefs.smsAvailable || prefs.whatsappAvailable) ? h("article", { class: "card pad stack" },
      h("h2", null, "Alertes hors du site"),
      h("p", { class: "small muted" }, "Les alertes externes sont facturées à l'envoi réussi. Les notifications dans l'application et les alertes de sécurité essentielles restent gratuites."),
      prefs.wallet ? h("div", { class: "card pad stack" },
        h("strong", null, "Portefeuille de notifications"),
        h("p", { class: "title" }, Number(prefs.wallet.availableXof || 0).toLocaleString("fr-FR") + " FCFA disponibles"),
        h("p", { class: "small muted" }, (prefs.wallet.prices || []).map((p) => p.channel.toUpperCase() + " : " + (p.enabled ? Number(p.priceXof).toLocaleString("fr-FR") + " FCFA / envoi" : "indisponible")).join(" · ")),
        (prefs.wallet.history || []).length ? h("ul", { class: "small muted" }, prefs.wallet.history.slice(0, 5).map((entry) => h("li", null, entry.description + " — " + (entry.amountXof > 0 ? "+" : "") + Number(entry.amountXof).toLocaleString("fr-FR") + " FCFA"))) : null,
        h("form", { class: "row wrap", onSubmit: async (e) => {
          e.preventDefault();
          const amountXof = Number(new FormData(e.target).get("amountXof"));
          try {
            const out = await api("/notification-wallet/checkout", { method: "POST", body: { amountXof } });
            if (out.paymentUrl) window.location.assign(out.paymentUrl);
            else if (out.instructions) toast(typeof out.instructions === "string" ? out.instructions : JSON.stringify(out.instructions));
            else toast("Paiement en attente. Vous pouvez le retrouver dans vos paiements.");
          } catch (error) { fail(error); }
        }},
          h("input", { type: "number", name: "amountXof", min: 500, max: 1000000, step: 100, required: true, placeholder: "Montant en FCFA" }),
          h("button", { class: "btn btn-small", type: "submit" }, "Recharger le portefeuille")
        )
      ) : null,
      prefs.emailAvailable ? h("label", { class: "row" }, h("input", { type: "checkbox", checked: prefs.email, disabled: !prefs.email && !(prefs.wallet?.prices || []).some((p) => p.channel === "email" && p.enabled && prefs.wallet.availableXof >= p.priceXof), onChange: (e) => savePrefs({ email: e.target.checked, sms: prefs.sms, whatsapp: prefs.whatsapp }) }), h("span", null, "Me prévenir par e-mail (tarif par envoi affiché ci-dessus)")) : null,
      prefs.smsAvailable ? h("label", { class: "row" }, h("input", { type: "checkbox", checked: prefs.sms, disabled: !prefs.sms && (!m.phoneVerified || !(prefs.wallet?.prices || []).some((p) => p.channel === "sms" && p.enabled && prefs.wallet.availableXof >= p.priceXof)), onChange: (e) => savePrefs({ email: prefs.email, sms: e.target.checked, whatsapp: prefs.whatsapp }) }), h("span", null, m.phoneVerified ? "Me prévenir par SMS (messages et visites, 5 par jour au plus)" : "Me prévenir par SMS (vérifiez d'abord votre numéro)")) : null,
      prefs.whatsappAvailable ? h("label", { class: "row" }, h("input", { type: "checkbox", checked: prefs.whatsapp, disabled: !prefs.whatsapp && (!m.phoneVerified || !(prefs.wallet?.prices || []).some((p) => p.channel === "whatsapp" && p.enabled && prefs.wallet.availableXof >= p.priceXof)), onChange: (e) => savePrefs({ email: prefs.email, sms: prefs.sms, whatsapp: e.target.checked }) }), h("span", null, m.phoneVerified ? "Me prévenir par WhatsApp (seulement la décision sur mon dossier Premium)" : "Me prévenir par WhatsApp (vérifiez d'abord votre numéro)")) : null) : null,
    stats ? h("article", { class: "card pad stack" },
      h("h2", null, "Statistiques d'usage"),
      h("p", { class: "small muted" }, "Facultatif. " + brand() + " peut compter certaines actions (annonces vues, favoris, contacts) pour s'améliorer. Ni votre adresse IP, ni vos messages, ni votre numéro ne sont enregistrés. Refuser ne change rien à votre usage ; si vous refusez, vos actions restent comptées sans votre nom."),
      h("label", { class: "row" }, h("input", { type: "checkbox", checked: stats.accepted === true, onChange: (e) => saveStats(e.target.checked) }), h("span", null, stats.accepted === true ? "Autorisées" : "Refusées"))) : null,
    premiumBlock,
    centreCard(access),
    isAdvertiser ? null : h("article", { class: "card pad stack" },
      h("h2", null, "Devenir annonceur"),
      h("p", { class: "small muted" }, "Demandez gratuitement le statut d'annonceur particulier, ou créez une demande pour une agence immobilière."),
      h("div", { class: "row" },
        h("a", { class: "btn btn-primary", href: "#/devenir-annonceur?type=particulier" }, "Annonceur particulier (gratuit)"),
        h("a", { class: "btn", href: "#/devenir-annonceur?type=agence" }, "Devenir agence"))),
    mfaSecurityCard(),
    newsletterCard(),
    h("article", { class: "card pad stack" },
      h("h2", null, "Mes données"),
      h("p", { class: "small muted" }, "Vous pouvez télécharger une copie de vos données ou supprimer votre compte (Loi n° 2013-015, art. 12 et 13)."),
      h("a", { class: "btn", href: "/api/me/export", download: `mes-donnees-${brandSlug()}.json` }, "Télécharger mes données"),
      h("details", { class: "stack" },
        h("summary", { class: "btn" }, "Supprimer mon compte"),
        h("p", { class: "small" }, "Vos annonces, messages, favoris et pièces envoyées seront effacés. Les paiements déjà faits restent dans la comptabilité, sans votre nom. Cette action est définitive."),
        h("form", { class: "stack", onSubmit: async (e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          try { await api("/me/delete", { method: "POST", body: { password: f.get("password"), confirm: f.get("confirm") } }); clearSession(); toast("Compte supprimé."); go("/"); } catch (error) { fail(error); }
        } },
          m.authMethods?.password === false
            ? h("p", { class: "small muted" }, "Compte Google : reconnectez-vous avec Google puis confirmez dans les 10 minutes.")
            : passwordField("Mot de passe", h("input", { class: "input", name: "password", type: "password", autocomplete: "current-password", required: true })),
          field("Tapez SUPPRIMER pour confirmer", h("input", { class: "input", name: "confirm", autocomplete: "off", required: true })),
          h("button", { class: "btn btn-dark", type: "submit" }, "Supprimer définitivement")))),
    linkBar({ label: "Raccourcis du compte", items: [
      { label: "Mes favoris", href: "#/favoris" },
      { label: "Mes réclamations", href: "#/reclamations" },
      { label: "Espace agence", href: "#/agence" },
      { label: "Se déconnecter", danger: true, onClick: async () => { await api("/auth/logout", { method: "POST", body: {} }); clearSession(); toast("Déconnecté."); go("/"); } },
    ] }).node);
}
