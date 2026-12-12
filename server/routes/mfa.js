// Routes MFA : /api/mfa/*. Montées dans server/app.js avant les autres routes.
// /pending, /login et /cancel fonctionnent avec une session « en attente » (req.mfaPendingUserId) ; les autres exigent une session vérifiée.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`) partout où le handler appelle
// `requireUser` sans condition. /pending, /login, /cancel et /send-code en sont exclus : ils doivent
// fonctionner avec une session en attente de vérification, donc avant que `req.user` n'existe.
import { Router } from "express";
import { badRequest } from "../lib/errors.js";
import { requireAuth } from "./guards.js";

export function buildMfaRoutes({ mfa, accounts, requireUser, limiter, clearSession }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  const code = (req) => String(req.body?.code ?? "").slice(0, 40);

  router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store"); // secrets et codes de secours : jamais mis en cache
    limiter.hit(`mfa:${req.ip}`, 30, 60_000);
    next();
  });

  // Y a-t-il une vérification MFA à faire pour la session en cours ?
  router.get("/pending", async (req, res) => res.json({ pending: Boolean(req.mfaPendingUserId), ...(req.mfaPendingUserId ? await mfa.service.pendingInfo(req.mfaPendingUserId) : {}) }));

  // Envoie un code par e-mail ou SMS (méthodes « EMAIL » et « SMS ») : session en attente de vérification, ou session connectée (activation, renouvellement, désactivation).
  router.post("/send-code", async (req, res) => res.json(await mfa.service.sendCode(req.mfaPendingUserId || requireUser(req))));

  // Termine la connexion : le code (appli ou secours) rend la session pleinement valide.
  router.post("/login", async (req, res) => {
    if (!req.mfaPendingUserId) throw badRequest("Aucune vérification en attente.");
    const result = await mfa.service.verify(req.mfaPendingUserId, code(req));
    await mfa.sessions.markVerified(req.sessionToken);
    res.json(result);
  });

  // Abandon : ferme la session en attente.
  router.post("/cancel", async (req, res) => {
    if (!req.mfaPendingUserId) throw badRequest("Aucune vérification en attente.");
    await accounts.logout(req.sessionToken);
    clearSession(res);
    res.json({ ok: true });
  });

  // Réglage « MFA obligatoire » : Superadmin seulement (Superadmin dès l'activation ; Admin et Modérateurs après 14 jours).
  router.get("/required", auth, async (req, res) => {
    await accounts.requireStaff(requireUser(req), "SUPERADMIN");
    res.json(await mfa.service.requirement());
  });
  router.put("/required", auth, async (req, res) => {
    const userId = requireUser(req);
    await accounts.requireStaff(userId, "SUPERADMIN");
    if (typeof req.body?.required !== "boolean") throw badRequest("Indiquez required : true ou false.");
    res.json(await mfa.service.setRequired(userId, req.body.required));
  });

  // Emplacements Superadmin (principal, secondaire) : lecture seule, Superadmin seulement.
  router.get("/superadmins", auth, async (req, res) => {
    await accounts.requireStaff(requireUser(req), "SUPERADMIN");
    res.json(await mfa.service.superadminSlots());
  });

  router.get("/status", auth, async (req, res) => res.json(await mfa.service.status(requireUser(req))));

  router.post("/begin", auth, async (req, res) => res.json(await mfa.service.begin(requireUser(req), String(req.body?.method ?? "APP").toUpperCase())));

  router.post("/confirm", auth, async (req, res) => {
    const result = await mfa.service.confirm(requireUser(req), code(req));
    await mfa.sessions.markVerified(req.sessionToken); // la session qui active la MFA n'a pas à ressaisir un code
    res.json(result);
  });

  router.post("/backup-codes", auth, async (req, res) => res.json(await mfa.service.regenerateBackupCodes(requireUser(req), code(req))));

  router.post("/disable", auth, async (req, res) => res.json(await mfa.service.disable(requireUser(req), code(req))));

  return router;
}
