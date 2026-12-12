// Planning des visites : GET /api/me/visits (liste complète, remplace celle d'engagement.js) et les actions reporter / répondre / archiver.
// Les routes existantes (answer, cancel) restent servies par routes/index.js : ce routeur ne répond qu'aux chemins ci-dessous.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { requireAuth } from "./guards.js";

export function buildVisitRoutes({ planning, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const rid = (req) => String(req.params.id ?? "").slice(0, 80);
  const act = (name) => async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`visit-plan:${userId}`, 60, 60 * 60_000);
    res.json(await planning[name](userId, rid(req), req.body ?? {}));
  };
  router.get("/", auth, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await planning.list(requireUser(req)));
  });
  router.post("/:id/reschedule", auth, act("reschedule"));
  router.post("/:id/respond", auth, act("respond"));
  router.post("/:id/archive", auth, act("archive"));
  return router;
}
