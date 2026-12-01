// Routes des retraits (Phase 5, lot 5, TASK-014 étape 1) : demandes et contrôle du solde. Montées dans server/app.js.
//  - /api/me/payouts : l'apporteur connecté (lecture, moyen de paiement, demande, annulation de sa propre demande) ;
//  - /api/staff/economy/payouts : l'équipe (liste : « economie.retraits » ; interrupteur et seuils : Superadmin, « economie.modules »).
// Aucune route de validation, d'exécution ni de versement (étape 2). Les droits sont revérifiés par le service à chaque appel.
import { Router } from "express";

export function buildPayoutRoutes({ payouts, requireUser, limiter }) {
  const router = Router();
  const me = (req, cost = 60) => { const id = requireUser(req); limiter.hit(`payouts:${id}`, cost, 60_000); return id; };
  const write = (req) => { const id = me(req); limiter.hit(`payouts-write:${id}`, 30, 60_000); return id; };
  router.get("/", async (req, res) => {
    const userId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.mine(userId));
  });
  router.put("/method", async (req, res) => {
    const userId = write(req);
    res.json(await payouts.setMethod(userId, req.body ?? {}));
  });
  router.post("/requests", async (req, res) => {
    const userId = write(req);
    res.status(201).json(await payouts.request(userId, req.body ?? {}));
  });
  router.post("/requests/:id/cancel", async (req, res) => {
    const userId = write(req);
    res.json(await payouts.cancel(userId, req.params.id, { note: req.body?.note ?? "" }));
  });
  return router;
}

export function buildStaffPayoutRoutes({ payouts, requireUser, limiter }) {
  const router = Router();
  const me = (req) => { const id = requireUser(req); limiter.hit(`payouts:${id}`, 60, 60_000); return id; };
  router.get("/", async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.listForStaff(staffId, { status: req.query.status ?? "" }));
  });
  router.get("/settings", async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.settings(staffId));
  });
  router.put("/settings/switch", async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setEnabled(staffId, req.body?.enabled, { confirm: req.body?.confirm === true }));
  });
  router.put("/settings/limits/:currency", async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setLimit(staffId, req.params.currency, req.body ?? {}, { confirm: req.body?.confirm === true }));
  });
  return router;
}
