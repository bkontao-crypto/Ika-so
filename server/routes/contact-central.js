// Routes de la gestion centralisée des contacts : /api/contact-central. Montées dans server/app.js avant les autres routes.
// Réglages : Superadmin seulement. Boîte commune : comptes désignés seulement. Les deux contrôles sont faits côté serveur par les services.
// F-2 (audit) : la session est exigée sur la ligne de route (`auth`).
import { Router } from "express";
import { requireAuth } from "./guards.js";

export function buildContactCentralRoutes({ contactCentral, desk = null, modules = null, requireUser, limiter }) {
  const router = Router();
  const auth = requireAuth(requireUser);
  router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    limiter.hit(`contact-central:${req.ip}`, 60, 60_000);
    next();
  });
  // Réglage courant : interrupteur général, quatre catégories, mode par défaut, coordonnées d'IKA SÔ, destinataires désignés.
  router.get("/", auth, async (req, res) => res.json(await contactCentral.getSettings(requireUser(req))));
  // Remplace le réglage complet après validation ; l'ancien et le nouvel état sont journalisés.
  router.put("/", auth, async (req, res) => res.json(await contactCentral.saveSettings(requireUser(req), req.body)));

  // Mode de contact d'une annonce (méthodes ajoutées à `contactCentral` par server/services/index.js) :
  // Superadmin ou administrateur habilité (membre de la boîte commune), contrôlé par le service.
  if (contactCentral.getListingContact) {
    router.get("/listings/:id", auth, async (req, res) => res.json(await contactCentral.getListingContact(requireUser(req), req.params.id)));
    router.put("/listings/:id", auth, async (req, res) => res.json(await contactCentral.setListingContact(requireUser(req), req.params.id, { mode: req.body?.mode, customPhone: req.body?.customPhone, customWhatsapp: req.body?.customWhatsapp })));
  }

  if (desk) {
    // Boîte commune : conversations des contacts centralisés, partagées entre les comptes désignés.
    router.get("/inbox", auth, async (req, res) => res.json(await desk.deskThreads(requireUser(req))));
    router.get("/inbox/:id", auth, async (req, res) => res.json(await desk.deskThread(requireUser(req), req.params.id)));
    // Interrupteur « Messagerie » : seul l'envoi est fermé ; la lecture de la boîte reste ouverte.
    const messagingGate = async (_req, _res, next) => { await modules?.assertOpen("messaging"); next(); };
    router.post("/inbox/:id/reply", auth, messagingGate, async (req, res) => res.json(await desk.deskReply(requireUser(req), req.params.id, req.body?.body)));
    // Demandes de visite centralisées (méthodes ajoutées à `desk` par server/services/index.js).
    if (desk.deskVisits) {
      router.get("/visits", auth, async (req, res) => res.json(await desk.deskVisits(requireUser(req))));
      router.post("/visits/:id/answer", auth, async (req, res) => res.json(await desk.deskAnswerVisit(requireUser(req), req.params.id, { accept: req.body?.accept === true, note: req.body?.note })));
    }
  }
  return router;
}
