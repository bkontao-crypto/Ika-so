// TASK-015 — API des dossiers de transactions. Les justificatifs restent privés ; aucune écriture financière.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { forbidden } from "../lib/errors.js";
import { requireAuth } from "./guards.js";

export function buildTransactionRoutes({ transactions, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const user = (req, cost = 60) => {
    const id = requireUser(req);
    limiter.hit(`transactions:${id}`, cost, 60_000);
    return id;
  };
  const write = (req) => {
    const id = user(req, 30);
    limiter.hit(`transactions-write:${id}`, 20, 60_000);
    return id;
  };

  router.get("/", auth, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await transactions.mine(user(req)));
  });
  router.post("/", auth, async (req, res) => {
    res.status(201).json(await transactions.create(write(req), req.body ?? {}));
  });
  router.get("/:id", auth, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await transactions.get(user(req), req.params.id));
  });
  router.post("/:id/confirm", auth, async (req, res) => {
    res.json(await transactions.confirm(write(req), req.params.id));
  });
  router.post("/:id/proofs", auth, async (req, res) => {
    res.status(201).json(await transactions.addProof(write(req), req.params.id, req.body ?? {}));
  });
  router.get("/:id/proofs/:proofId", auth, async (req, res) => {
    const file = await transactions.readProof(user(req), req.params.id, req.params.proofId);
    if (!file) return res.status(404).json({ error: "Justificatif introuvable." });
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.mime_type);
    res.setHeader("Content-Disposition", `attachment; filename="justificatif"`);
    res.end(file.content);
  });
  return router;
}

export function buildStaffTransactionRoutes({ transactions, requireUser, limiter, ownerDelegations = null }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  // P1-c : les dossiers de transactions ont leur propre module. Sans cette garde, la seule barrière
  // était `trust.proof_review`, que la délégation du module `trust` conférait — déléguer « Confiance »
  // ouvrait donc les dossiers financiers. Le module `transactions` est désormais exigé en plus.
  const gate = async (req) => {
    const userId = requireUser(req);
    if (ownerDelegations && !(await ownerDelegations.canAccess(userId, "transactions"))) {
      throw forbidden("Accès refusé à ce module.", "MODULE_NOT_DELEGATED");
    }
    return userId;
  };
  router.get("/", auth, async (req, res) => {
    const userId = await gate(req);
    limiter.hit(`transactions-staff:${userId}`, 60, 60_000);
    res.setHeader("Cache-Control", "no-store");
    res.json(await transactions.listForStaff(userId, String(req.query.status ?? "")));
  });
  router.post("/:id/status", auth, async (req, res) => {
    const userId = await gate(req);
    limiter.hit(`transactions-staff:${userId}`, 20, 60_000);
    res.json(await transactions.transition(userId, req.params.id, req.body ?? {}));
  });
  return router;
}
