// Formulaire de contact du bas de page (Accueil, Annonces, Carte, Annonceurs).
// Le message est enregistré dans la même boîte que les formulaires de l'accueil (table ika_home_form_messages) : le personnel le lit et le traite
// dans l'Owner Center, sans nouvelle table. Un e-mail d'alerte part en plus si le fournisseur d'e-mail ET l'adresse de réception sont configurés.
import { randomUUID } from "node:crypto";
import { badRequest } from "../lib/errors.js";
import { brand } from "../lib/brand.js";

export const CONTACT_BLOCK_ID = "contact-bas-de-page";
export const NEEDS = ["Je cherche un bien", "Je veux vendre un bien", "Je veux louer un bien", "Je suis une agence ou un démarcheur", "Autre demande"];
const PHONE = /^\+?[0-9][0-9 .\-()]{5,19}$/;

export function createContactMessages({ db, sendEmail = null, to = "", logger = null }) {
  const clean = (v) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  return {
    /** Dépôt public. Le champ piège « website » rempli = robot : réponse « ok » sans rien enregistrer ni envoyer. */
    async submit({ name, phone, need, message, website } = {}) {
      if (clean(website)) return { ok: true };
      const n = clean(name), p = clean(phone), m = clean(message);
      const kind = NEEDS.includes(clean(need)) ? clean(need) : "Autre demande";
      if (!n || n.length > 80) throw badRequest("Indiquez votre nom (80 caractères maximum).");
      if (!PHONE.test(p)) throw badRequest("Indiquez un numéro de téléphone valide.");
      if (!m || m.length > 1000) throw badRequest("Écrivez votre message (1000 caractères maximum).");
      await db.query(
        "insert into ika_home_form_messages (id, block_id, block_title, name, contact, message) values ($1, $2, $3, $4, $5, $6)",
        [randomUUID(), CONTACT_BLOCK_ID, `Contact : ${kind}`, n, p, m],
      );
      // E-mail d'alerte : au mieux. Une panne du fournisseur ne doit jamais faire perdre le message, déjà enregistré.
      if (sendEmail && to) {
        try {
          await sendEmail({ to, subject: `${brand()} : nouveau message (${kind})`, text: [`Nom : ${n}`, `Téléphone : ${p}`, `Besoin : ${kind}`, "", m, "", "Message reçu par le formulaire de contact du site. Il est aussi dans l'Owner Center."].join("\n") });
        } catch (error) {
          logger?.error?.("contact_email_echec", { error: String(error?.message ?? error) });
        }
      }
      return { ok: true };
    },
  };
}
