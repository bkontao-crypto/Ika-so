// Routes du moteur de répartition des revenus (TASK-011 étape 4). Montées dans server/app.js sous /api/staff/economy/split.
// La permission « economie.commissions » est revérifiée par le service à chaque appel. Aucune route ne supprime ni ne modifie une version :
// une version existante est figée (migration 107) ; on en crée une nouvelle puis on l'active.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { requireAuth } from "./guards.js";

const clean = (v, n = 80) => String(v ?? "").slice(0, n);
const intOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export function buildSplitRoutes({ split, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const hit = (userId) => limiter.hit(`split:${userId}`, 60, 60_000);
  const me = (req) => { const id = requireUser(req); hit(id); return id; };

  router.get("/", auth, async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(await split.list(me(req))); });

  router.put("/enabled", auth, async (req, res) => {
    const b = req.body ?? {};
    res.json(await split.setEnabled(me(req), b.enabled, { confirm: b.confirm === true }));
  });

  router.post("/rules", auth, async (req, res) => {
    const b = req.body ?? {};
    const conditions = {};
    for (const k of ["productCodes", "modules", "countries", "categories"]) if (Array.isArray(b.conditions?.[k]) && b.conditions[k].length) conditions[k] = b.conditions[k].map((x) => clean(x, 40)).slice(0, 20);
    const row = await split.createVersion(me(req), {
      ruleKey: clean(b.ruleKey, 40), beneficiary: clean(b.beneficiary, 80), kind: clean(b.kind, 10), bps: intOrNull(b.bps) ?? undefined, amount: intOrNull(b.amount) ?? undefined,
      currency: b.currency ? clean(b.currency, 3).toUpperCase() : undefined, priority: intOrNull(b.priority) ?? 0, cap: intOrNull(b.cap), threshold: intOrNull(b.threshold), conditions,
    });
    res.status(201).json({ rule: { ruleKey: row.rule_key, version: row.version, active: row.active } });
  });

  router.post("/rules/:key/versions/:version/activate", auth, async (req, res) => {
    const row = await split.activate(me(req), clean(req.params.key, 40), Number(req.params.version));
    res.json({ rule: { ruleKey: row.rule_key, version: row.version, active: row.active } });
  });

  router.post("/rules/:key/deactivate", auth, async (req, res) => { res.json(await split.deactivate(me(req), clean(req.params.key, 40))); });

  router.post("/simulate", auth, async (req, res) => {
    const b = req.body ?? {};
    res.json(await split.simulate(me(req), { amount: b.amount, currency: clean(b.currency, 3), productCode: clean(b.productCode, 40), module: clean(b.module, 40), country: clean(b.country, 2), category: clean(b.category, 40), ruleKey: clean(b.ruleKey, 40), version: b.version }));
  });

  return router;
}
