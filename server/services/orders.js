import { newId } from "../lib/security.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";
import { ORDER_STATUSES, canTransition, lineAmount } from "../lib/orders.js";

const num = (v) => Number(v);
const view = (o, items = []) => ({
  id: o.id, userId: o.user_id, status: o.status, country: o.country_code, currency: o.currency, total: num(o.total_amount),
  createdAt: o.created_at, statusChangedAt: o.status_changed_at,
  items: items.map((i) => ({ id: i.id, productCode: i.product_code, name: i.name, module: i.module_code, pricingMode: i.pricing_mode,
    unitAmount: num(i.unit_amount), quantity: i.quantity, currency: i.currency, lineAmount: num(i.line_amount), conditions: i.conditions, termsVersion: i.terms_version })),
});

/**
 * Commandes commerciales (Phase 2). Le prix et les conditions sont COPIÉS du catalogue au moment de la commande :
 * jamais lus depuis le navigateur, jamais modifiés ensuite par un changement du produit. Le Monetization Manager décide d'abord (fermé par défaut).
 */
export function createOrders({ db, monetization }) {
  async function items(orderId) {
    return db.query("select * from ika_order_items where order_id = $1 order by id", [orderId]);
  }

  async function createOrder(userId, { productCode, quantity = 1, termsVersion = null } = {}) {
    if (typeof productCode !== "string" || !productCode) throw badRequest("Produit obligatoire.");
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) throw badRequest("Quantité invalide.");
    const [p] = await db.query("select * from ika_commercial_products where code = $1", [productCode]);
    if (!p) throw notFound("Produit commercial introuvable.");
    if (p.pricing_mode === "PERCENT") throw badRequest("Ce produit est une commission : il ne se commande pas directement.");
    // L'acceptation des conditions vient du client (version affichée) ; le Monetization Manager la compare à la version en vigueur.
    await monetization.assertAllowed(userId, { module: p.module_code, productCode, country: p.country_code, termsVersion });
    const amount = lineAmount({ pricingMode: p.pricing_mode, unitAmount: num(p.amount), quantity });
    const orderId = newId("ord");
    return db.transaction(async (tx) => {
      const [o] = await tx.query(
        "insert into ika_commercial_orders (id, user_id, country_code, currency, total_amount) values ($1, $2, $3, $4, $5) returning *",
        [orderId, userId, p.country_code, p.currency, amount]);
      const [it] = await tx.query(
        `insert into ika_order_items (id, order_id, product_id, product_code, name, module_code, pricing_mode, unit_amount, rate_bp, duration_days,
           quantity, currency, line_amount, conditions, terms_version) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning *`,
        [newId("oit"), orderId, p.id, p.code, p.name, p.module_code, p.pricing_mode, p.amount, p.rate_bp, p.duration_days, quantity, p.currency, amount, p.conditions, p.terms_version]);
      await tx.query("insert into ika_order_events (id, order_id, from_status, to_status, actor_id) values ($1, $2, null, 'DRAFT', $3)", [newId("oev"), orderId, userId]);
      return view(o, [it]);
    });
  }

  /** Changement de statut, décidé par le serveur : transition autorisée seulement, et atomique (deux appels simultanés ne passent pas tous les deux). */
  async function transition(orderId, to, actorId = null, note = "") {
    if (!ORDER_STATUSES.includes(to)) throw badRequest("Statut inconnu.");
    return db.transaction(async (tx) => {
      const [cur] = await tx.query("select status from ika_commercial_orders where id = $1 for update", [orderId]);
      if (!cur) throw notFound("Commande introuvable.");
      if (!canTransition(cur.status, to)) throw conflict(`Transition refusée : ${cur.status} → ${to}.`);
      const [o] = await tx.query(
        "update ika_commercial_orders set status = $2, status_changed_at = now(), updated_at = now() where id = $1 returning *", [orderId, to]);
      await tx.query("insert into ika_order_events (id, order_id, from_status, to_status, actor_id, note) values ($1, $2, $3, $4, $5, $6)",
        [newId("oev"), orderId, cur.status, to, actorId, String(note).slice(0, 500)]);
      return view(o, await tx.query("select * from ika_order_items where order_id = $1 order by id", [orderId]));
    });
  }

  /** Lecture réservée au propriétaire de la commande : une commande d'autrui est « introuvable ». */
  async function get(orderId, userId) {
    const [o] = await db.query("select * from ika_commercial_orders where id = $1 and user_id = $2", [orderId, userId]);
    if (!o) throw notFound("Commande introuvable.");
    return view(o, await items(orderId));
  }

  async function listMine(userId) {
    const rows = await db.query("select * from ika_commercial_orders where user_id = $1 order by created_at desc limit 100", [userId]);
    return rows.map((o) => view(o));
  }

  return { createOrder, transition, get, listMine };
}
