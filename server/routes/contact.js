// Route publique du formulaire de contact : POST /api/contact. Limitée par adresse et globalement ; aucune session n'est exigée.
import { Router } from "express";

export function buildContactRoutes({ contact, limiter }) {
  const router = Router();
  router.post("/", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    limiter.hit(`contact:${req.ip}`, 5, 60 * 60_000);
    limiter.hit("contact:all", 200, 60 * 60_000);
    res.status(201).json(await contact.submit(req.body ?? {}));
  });
  return router;
}
