import { api, fail, formatDate, h, toast } from "/js/dom.js";

/** Offre distincte de la mise à la une des annonces : visibilité du profil professionnel certifié. */
export async function partnerBoostCard() {
  let data;
  try { data = await api("/me/partner-boost/products"); }
  catch { return null; }
  if (!data?.eligible) return null;
  const products = Array.isArray(data.products) ? data.products : [];
  const current = data.currentUntil && new Date(data.currentUntil) > new Date();
  const select = h("select", { class: "input", "aria-label": "Formule de mise en avant professionnelle" },
    ...products.map((p) => h("option", { value: p.code }, `${p.name} · ${Number(p.amount).toLocaleString("fr-FR")} ${p.currency === "XOF" ? "FCFA" : p.currency} · ${p.durationDays} jours`)));
  const button = h("button", { class: "btn btn-primary", type: "button", disabled: products.length === 0 }, "Mettre mon profil en avant");
  const card = h("section", { class: "card pad stack partner-boost-card" },
    h("div", { class: "row-between" }, h("h2", null, "Mise en avant de mon profil"), h("span", { class: "pill pill-gold" }, "Offre professionnelle")),
    current ? h("p", { class: "small" }, `Votre profil est mis en avant jusqu'au ${formatDate(data.currentUntil)}. Un nouvel achat prolonge cette date.`) : h("p", { class: "small muted" }, "Augmentez la visibilité de votre profil dans l'espace Partenaires boostés et dans le fil mobile."),
    products.length ? h("div", { class: "stack" },
      h("label", { class: "small", for: "partner-boost-product" }, "Formule disponible"),
      select,
      h("p", { class: "small muted" }, "La diffusion commence uniquement après confirmation du paiement. Les formules et leurs prix sont configurés par l'équipe."),
      button)
      : h("p", { class: "small muted" }, "Aucune formule n'est actuellement ouverte. Les tarifs doivent être configurés et activés par l'équipe."));
  button.addEventListener?.("click", () => {});
  button.onclick = async () => {
    if (!select.value || button.disabled) return;
    button.disabled = true;
    try {
      const product = products.find((p) => p.code === select.value);
      const order = await api("/me/partner-boost/orders", { method: "POST", body: { productCode: product.code, termsVersion: product.termsVersion } });
      try {
        const payment = await api(`/orders/${encodeURIComponent(order.id)}/pay`, { method: "POST" });
        if (payment.paymentUrl) { location.href = payment.paymentUrl; return; }
        toast(payment.instructions || "Commande créée. Retrouvez-la dans Paiements pour continuer.");
        location.hash = "#/paiements";
      } catch (error) {
        toast("Commande créée. Le paiement n'a pas pu démarrer ; retrouvez la commande dans Paiements.");
        location.hash = "#/paiements";
      }
    } catch (error) { fail(error); }
    finally { button.disabled = false; }
  };
  return card;
}
