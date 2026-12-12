// Routes des portefeuilles de suivi (Phase 5, lot 4, TASK-012 étape 1) : LECTURE SEULE. Montées dans server/app.js.
//  - /api/me/wallet : le portefeuille de l'apporteur connecté ;
//  - /api/staff/economy/wallets : tous les portefeuilles, puis un portefeuille (permission « economie.commissions » revérifiée par le service).
// Aucune route d'écriture, de correction, de suppression ni de retrait : un solde ne se modifie jamais directement.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { requireAuth } from "./guards.js";

export function buildWalletRoutes({ wallets, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  router.get("/", auth, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`wallet:${userId}`, 60, 60_000);
    res.setHeader("Cache-Control", "no-store");
    res.json(await wallets.mine(userId));
  });
  return router;
}

export function buildStaffWalletRoutes({ wallets, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const me = (req) => { const id = requireUser(req); limiter.hit(`wallet:${id}`, 60, 60_000); return id; };
  router.get("/", auth, async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await wallets.listForStaff(staffId));
  });
  router.get("/:partnerId", auth, async (req, res) => {
    const staffId = me(req);
    res.setHeader("Cache-Control", "no-store");
    res.json(await wallets.forStaff(staffId, req.params.partnerId));
  });
  return router;
}
