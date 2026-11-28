// Commandes commerciales (Phase 2) : créer, lire les siennes, annuler. Le prix, la devise et les conditions viennent du catalogue côté serveur
// (server/services/orders.js) : tout montant envoyé par le navigateur est ignoré. Le Monetization Manager décide d'abord (fermé par défaut).
import { Router } from "express";
import { conflict } from "../lib/errors.js";

export function buildOrderRoutes({ orders, accounts, requireUser, limiter }) {
  const router = Router();
  const oid = (req) => String(req.params.id ?? "").slice(0, 80);

  router.get("/", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await orders.listMine(requireUser(req)));
  });

  router.get("/:id", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await orders.get(oid(req), requireUser(req)));
  });

  router.post("/", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`order:${userId}`, 20, 60 * 60_000);
    await accounts.requireActive(userId);
    const { productCode, quantity, termsVersion } = req.body ?? {};
    res.status(201).json(await orders.createOrder(userId, { productCode, quantity: quantity === undefined ? 1 : quantity, termsVersion: termsVersion ?? null }));
  });

  // Annulation par le client : seulement tant que la commande est un brouillon. Une commande déjà engagée (paiement lancé ou payé)
  // ne s'annule pas d'un clic : un paiement peut encore être confirmé par le fournisseur (cas traité avec le raccord des paiements).
  router.post("/:id/cancel", async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`order:${userId}`, 20, 60 * 60_000);
    const order = await orders.get(oid(req), userId); // propriétaire seulement : la commande d'autrui est « introuvable »
    if (order.status !== "DRAFT") throw conflict("Cette commande est déjà engagée : elle ne peut plus être annulée ici.");
    res.json(await orders.transition(order.id, "CANCELLED", userId, "Annulée par le client"));
  });

  return router;
}
