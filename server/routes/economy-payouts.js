// Routes des retraits (Phase 5, lot 5, TASK-014 étapes 1 et 2). Montées dans server/app.js.
//  - /api/me/payouts : l'apporteur connecté (lecture, moyen de paiement, demande, annulation de sa propre demande) ;
//  - /api/staff/economy/payouts : l'équipe (liste, historique, vérification du moyen de paiement, validation, rejet, exécution manuelle,
//    échec : « economie.retraits » ; interrupteurs, seuils et seconde validation : Superadmin, « economie.modules »).
// Aucun appel à un fournisseur de paiement (mode via l'API : étape 4). Les droits, la confirmation et les états sont revérifiés par le service
// à chaque appel ; les routes ne font que relayer.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`), en plus du helper interne qui résout l'identifiant et limite le débit.
import { Router } from "express";
import { requireAuth } from "./guards.js";

export function buildPayoutRoutes({ payouts, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const me = (req, cost = 60) => { const id = requireUser(req); limiter.hit(`payouts:${id}`, cost, 60_000); return id; };
  const write = (req) => { const id = me(req); limiter.hit(`payouts-write:${id}`, 30, 60_000); return id; };
  router.get("/", auth, async (req, res) => {
    const userId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.mine(userId));
  });
  router.put("/method", auth, async (req, res) => {
    const userId = write(req);
    res.json(await payouts.setMethod(userId, req.body ?? {}));
  });
  router.post("/requests", auth, async (req, res) => {
    const userId = write(req);
    res.status(201).json(await payouts.request(userId, req.body ?? {}));
  });
  router.post("/requests/:id/cancel", auth, async (req, res) => {
    const userId = write(req);
    res.json(await payouts.cancel(userId, req.params.id, { note: req.body?.note ?? "" }));
  });
  return router;
}

export function buildStaffPayoutRoutes({ payouts, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const me = (req) => { const id = requireUser(req); limiter.hit(`payouts:${id}`, 60, 60_000); return id; };
  // Décisions financières : limite plus basse que la lecture (une décision = une action humaine).
  const decide = (req) => { const id = me(req); limiter.hit(`payouts-decide:${id}`, 30, 60_000); return id; };
  const body = (req) => req.body ?? {};
  router.get("/", auth, async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.listForStaff(staffId, { status: req.query.status ?? "" }));
  });
  router.get("/settings", auth, async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.settings(staffId));
  });
  router.put("/settings/switch", auth, async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setEnabled(staffId, req.body?.enabled, { confirm: req.body?.confirm === true }));
  });
  router.put("/settings/manual", auth, async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setManualEnabled(staffId, req.body?.enabled, { confirm: req.body?.confirm === true }));
  });
  router.put("/settings/provider", auth, async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setProviderEnabled(staffId, req.body?.enabled, { confirm: req.body?.confirm === true }));
  });
  router.put("/settings/limits/:currency", auth, async (req, res) => {
    const staffId = me(req);
    res.json(await payouts.setLimit(staffId, req.params.currency, req.body ?? {}, { confirm: req.body?.confirm === true }));
  });
  // Étape 2 : vérification du moyen de paiement, validation, exécution manuelle.
  router.post("/methods/:partnerId/verify", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.verifyMethod(staffId, req.params.partnerId, body(req)));
  });
  router.get("/:id/history", auth, async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await payouts.history(staffId, req.params.id));
  });
  router.post("/:id/approve", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.approve(staffId, req.params.id, body(req)));
  });
  router.post("/:id/second-approve", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.secondApprove(staffId, req.params.id, body(req)));
  });
  router.post("/:id/reject", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.reject(staffId, req.params.id, body(req)));
  });
  router.post("/:id/execute", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.execute(staffId, req.params.id, body(req)));
  });
  router.post("/:id/provider-execute", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.executeProvider(staffId, req.params.id, body(req)));
  });
  router.post("/:id/provider-check", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.checkProviderStatus(staffId, req.params.id, body(req)));
  });
  router.post("/:id/fail", auth, async (req, res) => {
    const staffId = decide(req);
    res.json(await payouts.markFailed(staffId, req.params.id, body(req)));
  });
  return router;
}
