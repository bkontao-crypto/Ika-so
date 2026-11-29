// Formules payantes du catalogue (publication, mise en avant, abonnement). Le navigateur n'envoie que le code du produit, le pays,
// la version des conditions acceptée et l'annonce visée : prix, durée et droit d'achat sont décidés par le serveur.
import { api, fail, h, mount, toast } from "/js/dom.js";
import { app } from "/js/core/state.js";
import { needLogin } from "/js/core/router.js";

const SECTIONS = [
  { module: "PUBLICATION", title: "Publication d'annonces", help: "Un crédit permet de déposer une annonce au-delà de votre quota gratuit. La durée commence quand l'annonce est publiée, après validation." },
  { module: "SPONSORED", title: "Mise en avant", help: "Place « à la une » pour une annonce publiée. Ce n'est pas un badge de vérification.", needsListing: true },
  { module: "SUBSCRIPTIONS", title: "Abonnements", help: "Statut Premium de votre compte pour la durée indiquée." },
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
    const blocked = section.needsListing && !published.length;
    const button = h("button", { class: "btn btn-primary", type: "button", disabled: blocked }, p.amount === 0 ? "Obtenir" : "Acheter");
    button.addEventListener("click", async () => {
      if (accept && !accept.checked) { toast("Acceptez les conditions de cette formule pour continuer.", true); return; }
      button.disabled = true;
      try {
        const order = await api("/orders", { method: "POST", body: {
          productCode: p.code, country: p.country, termsVersion: p.termsVersion,
          ...(select ? { target: { type: "listing", id: select.value } } : {}),
        } });
        if (["PENDING", "PAYMENT_INITIATED", "FAILED"].includes(order.status)) { await pay(order.id); return; }
        toast(`Commande ${order.reference} : ${order.statusLabel}.`);
        formulesPage();
      } catch (error) { button.disabled = false; fail(error); }
    });
    return h("article", { class: "card pad stack" },
      h("h3", null, p.name),
      h("p", null, h("strong", null, price(p.amount, p.currency)), p.durationDays ? ` · ${p.durationDays} jours` : ""),
      (p.module === "PUBLICATION" || p.module === "SUBSCRIPTIONS") && p.quantity ? h("p", { class: "small" }, `${p.quantity} annonce${p.quantity > 1 ? "s" : ""} ${p.module === "SUBSCRIPTIONS" ? "en plus du quota gratuit" : "par achat"}`) : null,
      p.description ? h("p", { class: "small muted" }, p.description) : null,
      p.conditions ? h("details", null, h("summary", null, "Conditions"), h("p", { class: "small" }, p.conditions)) : null,
      accept ? h("label", { class: "row small" }, accept, " J'accepte les conditions de cette formule") : null,
      select,
      blocked ? h("p", { class: "small muted" }, "Il faut d'abord une annonce publiée.") : null,
      button);
  }

  const offered = SECTIONS.map((s, i) => ({ ...s, products: catalogs[i] })).filter((s) => s.products.length);
  const waiting = orders.filter((o) => ["PENDING", "FAILED"].includes(o.status));

  mount(app, h("div", { class: "stack" },
    h("div", { class: "row-between" }, h("h1", { class: "title" }, "Formules"), h("a", { class: "btn", href: "#/paiements" }, "Mes paiements")),
    credits.free || credits.used
      ? h("p", { class: "card pad" }, `Crédits de publication disponibles : ${credits.free} (utilisés : ${credits.used}).`, " ", credits.free ? h("a", { class: "text-link", href: "#/publier" }, "Publier une annonce →") : null)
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
