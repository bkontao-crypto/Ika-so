// Formules payantes du catalogue (publication, mise en avant, abonnement). Le navigateur n'envoie que le code du produit, le pays,
// la version des conditions acceptée et l'annonce visée : prix, durée et droit d'achat sont décidés par le serveur.
import { api, fail, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";

const SECTIONS = [
  { module: "PUBLICATION", title: "Publication d'annonces", help: "Un crédit permet de déposer une annonce au-delà de votre quota gratuit. La durée commence quand l'annonce est publiée, après validation." },
  { module: "SPONSORED", title: "Mise en avant", help: "Place « à la une » pour une annonce publiée. Ce n'est pas un badge de vérification.", needsListing: true },
  { module: "SUBSCRIPTIONS", title: "Abonnements et formules agence", help: "Premium reste indépendant. Les agences éligibles voient leurs formules Standard, Professionnelle et Entreprise avec une durée de 1, 3, 6 ou 12 mois." },
];
const price = (n, currency) => (n === 0 ? "Gratuit" : `${Number(n).toLocaleString("fr-FR")} ${currency === "XOF" ? "FCFA" : currency}`);

export async function formulesPage() {
  if (needLogin()) return;
  const [catalogs, credits, orders, listings] = await Promise.all([
    Promise.all(SECTIONS.map((s) => api(`/orders/catalog/${s.module}`))),
    api("/me/publication-credits"),
    api("/me/orders"),
    api("/me/listings"),
  ]);
  const published = listings.filter((l) => l.status === "PUBLISHED");
  const [agencySubscription, campaigns] = await Promise.all([
    api("/me/agency-subscription").catch(() => null),
    api("/me/campaigns").catch(() => []),
  ]);
  const sponsorProducts = catalogs[1].filter((p) => p.campaignSponsorship);

  /** Paie une commande en attente : redirection vers le fournisseur, ou consignes affichées dans « Paiements ». */
  async function pay(orderId) {
    const { instructions, paymentUrl } = await api(`/orders/${encodeURIComponent(orderId)}/pay`, { method: "POST", body: {} });
    if (paymentUrl) { toast("Redirection vers la page de paiement…"); location.href = paymentUrl; return; }
    toast(instructions);
    location.hash = "#/paiements";
  }

  function productCard(p, section) {
    const accept = p.termsVersion > 0 ? h("input", { type: "checkbox" }) : null;
    const select = section.needsListing && published.length
      ? h("select", { class: "input", "aria-label": "Annonce à mettre en avant" }, published.map((l) => h("option", { value: l.id }, l.title)))
      : null;
    const monthsSelect = p.durationMonthsOptions?.length
      ? h("select", { class: "input", "aria-label": "Durée de l'abonnement agence" }, p.durationMonthsOptions.map((n) => h("option", { value: n }, `${n} mois`)))
      : null;
    const totalNode = monthsSelect ? h("p", { class: "small" }, `Total pour 1 mois : ${price(p.amount, p.currency)}`) : null;
    if (monthsSelect) monthsSelect.addEventListener("change", () => {
      totalNode.textContent = `Total pour ${monthsSelect.value} mois : ${price(Number(p.amount) * Number(monthsSelect.value), p.currency)}`;
    });
    const blocked = section.needsListing && !published.length;
    const button = h("button", { class: "btn btn-primary", type: "button", disabled: blocked }, p.amount === 0 ? "Obtenir" : "Acheter");
    button.addEventListener("click", async () => {
      if (accept && !accept.checked) { toast("Acceptez les conditions de cette formule pour continuer.", true); return; }
      button.disabled = true;
      try {
        const order = await api("/orders", { method: "POST", body: {
          productCode: p.code, country: p.country, termsVersion: p.termsVersion,
          ...(monthsSelect ? { durationMonths: Number(monthsSelect.value) } : {}),
          ...(select ? { target: { type: "listing", id: select.value } } : {}),
        } });
        if (["PENDING", "PAYMENT_INITIATED", "FAILED"].includes(order.status)) { await pay(order.id); return; }
        toast(`Commande ${order.reference} : ${order.statusLabel}.`);
        formulesPage();
      } catch (error) { button.disabled = false; fail(error); }
    });
    return h("article", { class: "card pad stack" },
      h("h3", null, p.name),
      h("p", null, h("strong", null, price(p.amount, p.currency)), monthsSelect ? " / mois" : p.durationDays ? ` · ${p.durationDays} jours` : ""),
      monthsSelect,
      totalNode,
      (p.module === "PUBLICATION" || p.module === "SUBSCRIPTIONS") && p.quantity ? h("p", { class: "small" }, `${p.quantity} annonce${p.quantity > 1 ? "s" : ""} ${p.module === "SUBSCRIPTIONS" ? "en plus du quota gratuit" : "par achat"}`) : null,
      p.description ? h("p", { class: "small muted" }, p.description) : null,
      p.conditions ? h("details", null, h("summary", null, "Conditions"), h("p", { class: "small" }, p.conditions)) : null,
      accept ? h("label", { class: "row small" }, accept, " J'accepte les conditions de cette formule") : null,
      select,
      blocked ? h("p", { class: "small muted" }, "Il faut d'abord une annonce publiée.") : null,
      button);
  }

  const offered = SECTIONS.map((s, i) => ({
    ...s, products: catalogs[i].filter((p) => !p.campaignSponsorship),
  })).filter((s) => s.products.length);
  const waiting = orders.filter((o) => ["PENDING", "FAILED"].includes(o.status));

  function campaignPanel() {
    if (!sponsorProducts.length && !campaigns.length) return null;
    const name = h("input", { class: "input", placeholder: "Nom de la campagne", maxlength: 80 });
    const content = h("textarea", { class: "input", placeholder: "Message court de présentation (facultatif)", rows: 3, maxlength: 500 });
    const placement = h("select", { class: "input", "aria-label": "Emplacement principal" }, [
      h("option", { value: "HOMEPAGE" }, "Accueil"),
      h("option", { value: "CITY" }, "Ville"),
      h("option", { value: "NEIGHBORHOOD" }, "Quartier"),
      h("option", { value: "CATEGORY" }, "Catégorie"),
      h("option", { value: "RECOMMENDATIONS" }, "Recommandations"),
    ]);
    const city = h("input", { class: "input", placeholder: "Ville (si nécessaire)", maxlength: 120 });
    const neighborhood = h("input", { class: "input", placeholder: "Quartier (si nécessaire)", maxlength: 120 });
    const category = h("select", { class: "input", "aria-label": "Catégorie de diffusion" }, [
      h("option", { value: "" }, "Choisir une catégorie"),
      ...["Maison", "Appartement", "Terrain", "Studio", "Local commercial", "Bureau"].map((x) => h("option", { value: x }, x)),
    ]);
    const listing = published.length
      ? h("select", { class: "input", "aria-label": "Annonce à présenter" }, published.map((l) => h("option", { value: l.id }, l.title)))
      : null;
    const duration = h("select", { class: "input", "aria-label": "Durée du sponsoring" }, sponsorProducts
      .sort((a, b) => a.durationDays - b.durationDays)
      .map((p) => h("option", { value: p.durationDays }, `${p.durationDays} jours · ${price(p.amount, p.currency)}`)));
    const create = h("button", { class: "btn btn-primary", type: "button", disabled: !published.length || !sponsorProducts.length }, "Créer et commander le sponsoring");
    create.addEventListener("click", async () => {
      if (!name.value.trim()) { toast("Donnez un nom à votre campagne.", true); return; }
      if (!listing) { toast("Publiez d'abord une annonce visible pour la présenter.", true); return; }
      create.disabled = true;
      try {
        const campaign = await api("/me/campaigns", { method: "POST", body: {
          name: name.value, content: content.value, placement: placement.value,
          city: city.value, neighborhood: neighborhood.value, category: category.value,
          listingId: listing.value,
        } });
        const order = await api(`/me/campaigns/${encodeURIComponent(campaign.id)}/sponsorship-order`, {
          method: "POST", body: { durationDays: Number(duration.value) },
        });
        await pay(order.id);
      } catch (error) { create.disabled = false; fail(error); }
    });
    const campaignCards = campaigns.map((campaign) => {
      const pending = campaign.pendingOrderId
        ? h("button", { class: "btn btn-small btn-primary", type: "button", onClick: () => pay(campaign.pendingOrderId).catch(fail) }, "Régler la commande")
        : null;
      const sponsorAgain = !campaign.orderId && !campaign.pendingOrderId && campaign.status === "DRAFT" && sponsorProducts.length
        ? (() => {
          const choice = h("select", { class: "input", "aria-label": "Durée du sponsoring" }, sponsorProducts
            .sort((a, b) => a.durationDays - b.durationDays)
            .map((p) => h("option", { value: p.durationDays }, `${p.durationDays} jours · ${price(p.amount, p.currency)}`)));
          const button = h("button", { class: "btn btn-small", type: "button" }, "Commander");
          button.addEventListener("click", async () => {
            button.disabled = true;
            try {
              const order = await api(`/me/campaigns/${encodeURIComponent(campaign.id)}/sponsorship-order`, {
                method: "POST", body: { durationDays: Number(choice.value) },
              });
              await pay(order.id);
            } catch (error) { button.disabled = false; fail(error); }
          });
          return h("div", { class: "row" }, choice, button);
        })()
        : null;
      return h("article", { class: "card pad row-between" },
        h("div", null, h("strong", null, campaign.name),
          h("p", { class: "small muted" }, `${campaign.placement || "Emplacement"} · ${campaign.status}`),
          campaign.orderId ? h("p", { class: "small" }, "Paiement confirmé ; en attente de validation de diffusion.") : null,
          campaign.endsAt ? h("p", { class: "small muted" }, `Fin : ${new Date(campaign.endsAt).toLocaleDateString("fr-FR")}`) : null),
        h("div", { class: "row" }, pending, sponsorAgain));
    });
    return h("section", { class: "stack" },
      h("h2", null, "Campagnes sponsorisées"),
      h("p", { class: "small muted" }, "Une campagne utilise un seul emplacement principal. La diffusion commence après paiement confirmé et validation du Superadmin ; les impressions sont réparties équitablement."),
      sponsorProducts.length
        ? h("div", { class: "card pad stack" },
            h("h3", null, "Créer une campagne"),
            name, content, placement, city, neighborhood, category,
            listing,
            !published.length ? h("p", { class: "small muted" }, "Aucune annonce publiée et visible : publiez d'abord une annonce pour pouvoir créer une campagne.") : null,
            duration, create)
        : h("p", { class: "card pad muted" }, "Les durées de sponsoring ne sont pas encore activées par le Superadmin."),
      campaignCards.length ? h("div", { class: "stack" }, h("h3", null, "Mes campagnes"), ...campaignCards) : null);
  }

  mount(app, h("div", { class: "stack" },
    h("div", { class: "row-between" }, h("h1", { class: "title" }, "Mes formules et promotions"), h("a", { class: "btn", href: "#/paiements" }, "Mes paiements")),
    credits.free || credits.used
      ? h("p", { class: "card pad" }, `Crédits de publication disponibles : ${credits.free} (utilisés : ${credits.used}).`, " ", credits.free ? h("a", { class: "text-link", href: "#/publier" }, "Publier une annonce →") : null)
      : null,
    campaignPanel(),
    agencySubscription?.current
      ? h("section", { class: "card pad stack" },
          h("h2", null, "Mon abonnement agence"),
          h("p", null, h("strong", null, agencySubscription.current.planLabel), ` · ${agencySubscription.current.status}`),
          h("p", { class: "small muted" }, `Valable jusqu'au ${new Date(agencySubscription.current.endsAt).toLocaleDateString("fr-FR")}`),
          h("p", { class: "small" }, agencySubscription.current.benefitsAvailable ? "Vos avantages sont actifs." : "Les avantages de votre formule sont suspendus."),
          agencySubscription.current.benefits?.listingCap !== undefined ? h("p", { class: "small" }, `Quota agence configuré : ${agencySubscription.current.benefits.listingCap} annonces.`) : null)
      : null,
    waiting.length ? h("section", { class: "stack" }, h("h2", null, "Commandes à régler"), waiting.map((o) => h("article", { class: "card pad row-between" },
      h("div", null, h("strong", null, o.items.map((i) => i.name).join(", ")), h("p", { class: "small muted" }, `${o.reference} · ${price(o.total, o.currency)} · ${o.statusLabel}`)),
      h("div", { class: "row" },
        h("button", { class: "btn btn-small btn-primary", type: "button", onClick: () => pay(o.id).catch(fail) }, "Payer"),
        h("button", { class: "btn btn-small", type: "button", onClick: () => api(`/orders/${encodeURIComponent(o.id)}/cancel`, { method: "POST", body: {} }).then(formulesPage).catch(fail) }, "Annuler"))))) : null,
    offered.length
      ? offered.map((s) => h("section", { class: "stack" }, h("h2", null, s.title), h("p", { class: "small muted" }, s.help), h("div", { class: "grid" }, s.products.map((p) => productCard(p, s)))))
      : h("p", { class: "card pad muted" }, "Aucune formule payante n'est proposée à votre compte pour le moment.")));
}
