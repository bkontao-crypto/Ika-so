// Visites de vérification sur place. Routeur monté sous /api (server/app.js) ; les droits de l'équipe sont contrôlés par le service.
import { Router } from "express";
import { requireAuth } from "./guards.js";

export function buildInspectionRoutes({ inspections, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const rid = (req) => String(req.params.id ?? "").slice(0, 80);
  const noStore = (res) => res.setHeader("Cache-Control", "no-store");
  router.get("/listings/:id/inspection", async (req, res) => { noStore(res); res.json(await inspections.forListing(rid(req), req.user?.id ?? null)); });
  router.get("/listings/:id/inspection/photos/:fileId", async (req, res) => {
    const file = await inspections.photo(rid(req), String(req.params.fileId));
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", file.mime_type);
    res.end(file.content);
  });
  router.post("/listings/:id/inspection", auth, async (req, res) => {
    const userId = requireUser(req);
    limiter.hit(`inspection:${userId}`, 10, 24 * 60 * 60_000);
    res.status(201).json(await inspections.request(userId, rid(req)));
  });
  router.get("/staff/inspections", auth, async (req, res) => { noStore(res); res.json(await inspections.queue(requireUser(req))); });
  router.get("/staff/inspections/:id", auth, async (req, res) => { noStore(res); res.json(await inspections.sheet(requireUser(req), rid(req))); });
  router.post("/staff/inspections/:id/report", auth, async (req, res) => res.json(await inspections.submit(requireUser(req), rid(req), req.body ?? {})));
  router.post("/staff/inspections/:id/decision", auth, async (req, res) => res.json(await inspections.decide(requireUser(req), rid(req), req.body ?? {})));
  return router;
}
