// Réglages de facturation des notifications — réservé au Superadmin.
import { act, api, confirmDialog, fcfa, formDialog, h, panel, pill, table, toast } from "./ui.js";
import { mini, minis, page } from "./v-modules.js";

const CHANNEL_LABELS = { EMAIL: "E-mail", SMS: "SMS", WHATSAPP: "WhatsApp" };

export const notificationBillingView = (ctx) => page(ctx, {
  eyebrow: "GESTION ÉCONOMIQUE",
  title: "Facturation des notifications",
  desc: "Chaque e-mail, SMS ou message WhatsApp externe est facturé uniquement après un envoi confirmé. Les alertes internes et de sécurité restent gratuites.",
  load: () => api("/staff/notification-billing"),
  build(data, reload) {
    const prices = data.prices ?? [];
    return h("div", { class: "stack" },
      minis(
        mini("Envois facturés", String(data.usage?.sends ?? 0)),
        mini("Dépenses cumulées", fcfa(data.usage?.spentXof ?? 0)),
        mini("Canaux activés", String(prices.filter((p) => p.enabled).length) + " / 3"),
        mini("Envois à rapprocher", String(data.pendingReservations?.count ?? 0), fcfa(data.pendingReservations?.reservedXof ?? 0) + " réservés")
      ),
      panel("Tarifs par canal", "Les tarifs sont en FCFA. Un canal à zéro ou désactivé ne peut pas envoyer de notification payante.",
        table([
          { label: "Canal", render: (r) => h("b", null, CHANNEL_LABELS[r.channel] ?? r.channel) },
          { label: "Tarif", render: (r) => fcfa(r.priceXof) },
          { label: "État", render: (r) => r.enabled ? pill("ok", "Activé") : pill("neutral", "Désactivé") },
          { label: "Dernière modification", render: (r) => r.updatedAt ? new Date(r.updatedAt).toLocaleString("fr-FR") : "—" },
          { label: "", render: (r) => h("button", { class: "btn sm", type: "button", onClick: async () => {
            const v = await formDialog("Tarif — " + (CHANNEL_LABELS[r.channel] ?? r.channel), [
              { name: "priceXof", label: "Prix par envoi (FCFA)", type: "number", value: String(r.priceXof), required: true, hint: "Entier de 0 à 100 000. Un canal activé doit avoir un prix supérieur à zéro." },
              { name: "enabled", label: "Canal", type: "select", value: String(r.enabled), options: [{ value: "true", label: "Activé" }, { value: "false", label: "Désactivé" }] },
            ], { submit: "Enregistrer le tarif" });
            if (!v) return;
            const enabled = v.enabled === "true";
            const priceXof = Number(v.priceXof);
            const ok = await confirmDialog("Confirmer le tarif ?", (enabled ? "Le canal sera activé à " + fcfa(priceXof) + " par envoi." : "Le canal sera désactivé. Les préférences des utilisateurs seront conservées."), "Confirmer");
            if (ok) act(() => api("/staff/notification-billing/prices/" + r.channel.toLowerCase(), { method: "PUT", body: { priceXof, enabled } }), "Tarif mis à jour.", reload);
          } }, "Modifier") },
        ], prices, { emptyText: "Aucun canal configuré." })),
      panel("Crédit manuel exceptionnel", "À utiliser uniquement pour corriger une opération justifiée. Chaque crédit manuel est inscrit dans le journal d'audit.",
        h("button", { class: "btn", type: "button", onClick: async () => {
          const v = await formDialog("Créditer un portefeuille", [
            { name: "userId", label: "Identifiant du compte", required: true, max: 80 },
            { name: "amountXof", label: "Montant en FCFA", type: "number", required: true, hint: "1 à 1 000 000 FCFA." },
            { name: "reason", label: "Motif obligatoire", type: "textarea", required: true, max: 200 },
          ], { submit: "Préparer le crédit" });
          if (!v) return;
          const ok = await confirmDialog("Confirmer le crédit manuel ?", fcfa(Number(v.amountXof)) + " seront ajoutés au portefeuille du compte indiqué.", "Créditer");
          if (ok) act(() => api("/staff/notification-wallet/" + encodeURIComponent(v.userId) + "/credit", { method: "POST", body: { amountXof: Number(v.amountXof), reason: v.reason } }), "Portefeuille crédité.", reload);
        } }, "Crédit manuel — dépannage")
      )
    );
  },
});
