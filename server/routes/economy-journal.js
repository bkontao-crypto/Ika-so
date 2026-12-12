// Routes du journal financier (Phase 5, lot 2) : LECTURE SEULE. Montées dans server/app.js sous /api/staff/economy/journal.
// Aucune route d'écriture, de correction, de suppression ni d'export. La permission « economie.revenus » est revérifiée par le service à chaque appel.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { requireAuth } from "./guards.js";

const clean = (v, n = 80) => String(v ?? "").slice(0, n);

export function buildJournalRoutes({ journal, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const hit = (userId) => limiter.hit(`journal:${userId}`, 60, 60_000);
  const filters = (q) => ({ type: clean(q.type, 40), currency: clean(q.currency, 10), origin: clean(q.origin, 20), from: clean(q.from, 40), to: clean(q.to, 40), paymentId: clean(q.paymentId), orderId: clean(q.orderId) });

  router.get("/", auth, async (req, res) => {
    const staffId = requireUser(req);
    hit(staffId);
    const q = req.query ?? {};
    res.setHeader("Cache-Control", "no-store");
    res.json(await journal.list(staffId, { ...filters(q), cursor: clean(q.cursor, 120), limit: clean(q.limit, 5) }));
  });

  router.get("/totals", auth, async (req, res) => {
    const staffId = requireUser(req);
    hit(staffId);
    res.setHeader("Cache-Control", "no-store");
    res.json(await journal.totals(staffId, filters(req.query ?? {})));
  });

  return router;
}
