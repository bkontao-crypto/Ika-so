// Planning des visites : GET /api/me/visits (liste complète, remplace celle d'engagement.js) et les actions reporter / répondre / archiver.
// Les routes existantes (answer, cancel) restent servies par routes/index.js : ce routeur ne répond qu'aux chemins ci-dessous.
import { Router } from "express";

export function buildVisitRoutes({ planning, requireUser, limiter }) {
  const router = Router();
  const rid = (req) => String(req.params.id ?? "").slice(0, 80);
  const act = (name) => async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`visit-plan:${userId}`, 60, 60 * 60_000);
    res.json(await planning[name](userId, rid(req), req.body ?? {}));
  };
  router.get("/", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(await planning.list(requireUser(req)));
  });
  router.post("/:id/reschedule", act("reschedule"));
  router.post("/:id/respond", act("respond"));
  router.post("/:id/archive", act("archive"));
  return router;
}
