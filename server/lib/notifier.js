import { brand } from "./brand.js";
/**
 * Alertes hors du site (e-mail, SMS). DÉSACTIVÉ par défaut à deux niveaux :
 *  1. côté serveur : un fournisseur doit être configuré (EMAIL_PROVIDER / SMS_PROVIDER) ;
 *  2. côté personne : elle doit l'avoir activé elle-même (ika_notify_prefs), avec la date du consentement.
 * Règles de confidentialité : jamais le texte d'un message privé ni un numéro de téléphone dans un e-mail ou un SMS ;
 * seulement « vous avez un nouveau message » et un lien. Un e-mail rappelle comment se désinscrire.
 * Limites : 1 e-mail par heure et par type d'alerte et par personne ; 5 SMS par jour et par personne, réservés aux messages, visites et décisions Premium.
 */
const EMAIL_KINDS = new Set(["MESSAGE", "VISIT_REQUEST", "VISIT_ANSWER", "SEARCH_MATCH", "SEARCH_DIGEST", "LISTING_APPROVED", "LISTING_REJECTED", "LISTING_CORRECTION", "LISTING_SUSPENDED", "ADVERTISER_APPLICATION", "TEAM_REQUEST", "AGENCY_SUBSCRIPTION", "CRM_LEAD", "PAYMENT"]);
const SMS_KINDS = new Set(["MESSAGE", "VISIT_REQUEST", "VISIT_ANSWER", "PREMIUM", "AGENCY_SUBSCRIPTION"]); // PREMIUM = décision finale sur un dossier Premium
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const SMS_PER_DAY = 5;

function logChannelFailure(logger, event, error) {
  // Ne jamais journaliser le message brut du fournisseur : il peut contenir un e-mail,
  // un numéro ou un fragment du contenu privé. Seuls les codes normalisés sont admis.
  const rawCode = typeof error?.code === "string" ? error.code : "";
  const errorCode = /^[A-Z0-9_]{1,40}$/.test(rawCode) ? rawCode : "PROVIDER_ERROR";
  try {
    logger?.warn(event, { error_code: errorCode });
  } catch {
    // La journalisation ne doit jamais interrompre les autres canaux.
  }
}

const subjects = () => ({
  MESSAGE: "Nouveau message sur " + brand(), VISIT_REQUEST: "Nouvelle demande de visite sur " + brand(), VISIT_ANSWER: "Réponse à votre demande de visite",
  SEARCH_MATCH: "Une annonce correspond à votre recherche", SEARCH_DIGEST: "Votre résumé d'annonces " + brand(),
  LISTING_APPROVED: "Votre annonce est en ligne", LISTING_REJECTED: "Votre annonce a été refusée", LISTING_CORRECTION: "Votre annonce est à corriger", LISTING_SUSPENDED: "Votre annonce est suspendue",
  ADVERTISER_APPLICATION: "Nouvelle demande annonceur à examiner", TEAM_REQUEST: "Invitation à rejoindre une équipe sur " + brand(),
  AGENCY_SUBSCRIPTION: "Échéance de votre abonnement agence — " + brand(),
  CRM_LEAD: "Contact à traiter dans votre CRM — " + brand(), PAYMENT: "Paiement confirmé — " + brand(),
});

/** WhatsApp : `sendWhatsapp(numéro)` envoie le modèle approuvé (null = non configuré) ; `whatsappOn()` lit le réglage du superadmin (faux par défaut). */
export function createNotifier({ db, config, sendEmail = null, sendSms = null, sendWhatsapp = null, whatsappOn = async () => false, logger = null, now = () => Date.now(), billing = null, quota = null }) {
  const sentEmail = new Map(); // `${userId}:${kind}` -> dernière heure d'envoi
  const sentSms = new Map();   // userId -> [réservations { at }]
  const base = config.publicUrl || "";
  async function sendPaid(userId, channel, send) {
    if (!billing) { const result = await send(); return !result?.skipped; }
    const reservation = await billing.reserve(userId, channel);
    if (!reservation.reserved) return false;
    let result;
    try {
      result = await send();
    } catch (error) {
      await billing.settle(reservation.id, false).catch(() => undefined);
      throw error;
    }
    if (result?.skipped) {
      await billing.settle(reservation.id, false);
      return false;
    }
    // Si le fournisseur a accepté le message mais que le débit DB échoue, conserver la limite
    // anti-doublon : la réservation reste bloquée jusqu'au rapprochement Superadmin.
    try {
      await billing.settle(reservation.id, true);
    } catch (error) {
      const settlementError = error instanceof Error ? error : new Error("Échec du débit après envoi confirmé.");
      settlementError.notificationAccepted = true;
      throw settlementError;
    }
    return true;
  }

  /** Fonction branchée sur `ctx.notifiers` : (userId, { kind, title, body, link }). Ne lève jamais. */
  async function deliver(userId, note, { channel: onlyChannel = null } = {}) {
    try {
      if (!sendEmail && !sendSms && !sendWhatsapp) return { skipped: "aucun canal" };
      const rows = await db.query(
        `select u.email, p.phone, p.phone_verified_at, p.phone_channel, n.email_enabled, n.sms_enabled, n.whatsapp_enabled
         from ika_users u left join ika_profiles p on p.user_id = u.id left join ika_notify_prefs n on n.user_id = u.id
         where u.id = $1 and u.deleted_at is null`, [userId]);
      const u = rows[0];
      if (!u) return { skipped: "inconnu" };
      const out = {};
      const origin = base.replace(/\/+$/, "");
      const rawLink = String(note.link ?? "");
      const link = origin
        ? (rawLink.startsWith("#") ? `${origin}/${rawLink}` : rawLink.startsWith("/") ? `${origin}${rawLink}` : origin)
        : "";
      if (sendEmail && (!onlyChannel || onlyChannel === "EMAIL") && u.email && u.email_enabled && EMAIL_KINDS.has(note.kind)) {
        const key = userId + ":" + note.kind;
        const reservation = quota ? await quota.reserve(userId, "EMAIL", note.kind) : null;
        const reservationAt = now();
        const allowed = quota ? reservation?.reserved === true : now() - (sentEmail.get(key) ?? 0) >= HOUR;
        if (allowed) {
          if (!quota) sentEmail.set(key, reservationAt);
          try {
            const sent = await sendPaid(userId, "EMAIL", () => sendEmail({
              to: u.email, subject: subjects()[note.kind] ?? brand(),
              text: `Bonjour,\\n\\n${note.kind === "MESSAGE" ? ("Vous avez un nouveau message sur " + brand() + ".") : note.title}\\n\\nOuvrez ${brand()} pour le lire : ${link}\\n\\n—\\nVous recevez cet e-mail parce que vous avez activé les alertes par e-mail. Pour ne plus en recevoir, décochez l'option dans « Mon profil » > « Alertes hors du site ».`,
            }));
            if (sent) out.email = true;
            else {
              if (quota) await quota.release(reservation);
              else if (sentEmail.get(key) === reservationAt) sentEmail.delete(key);
            }
          } catch (error) {
            if (!error?.notificationAccepted) {
              if (quota) await quota.release(reservation).catch(() => undefined);
              else if (sentEmail.get(key) === reservationAt) sentEmail.delete(key);
            }
            logChannelFailure(logger, "alerte_email_echec", error);
            out.error = true;
          }
        }
      }
      if (sendSms && (!onlyChannel || onlyChannel === "SMS") && u.sms_enabled && SMS_KINDS.has(note.kind) && u.phone && u.phone_verified_at && u.phone_channel === "SMS") {
        const recent = (sentSms.get(userId) ?? []).filter((entry) => now() - entry.at < DAY);
        const reservation = quota ? await quota.reserve(userId, "SMS", note.kind) : { reserved: recent.length < SMS_PER_DAY, userId, at: now() };
        if (reservation?.reserved) {
          if (!quota) sentSms.set(userId, [...recent, reservation]);
          try {
            const sent = await sendPaid(userId, "SMS", () => sendSms(u.phone, note.kind === "MESSAGE" ? brand() + " : vous avez un nouveau message. Ouvrez l'application pour le lire." : note.kind === "PREMIUM" ? brand() + " : la décision sur votre dossier Premium est disponible. Ouvrez l'application pour la consulter." : note.kind === "AGENCY_SUBSCRIPTION" ? brand() + " : une mise à jour de votre abonnement agence est disponible. Ouvrez l'application." : brand() + " : vous avez une nouvelle notification. Ouvrez l'application."));
            if (sent) out.sms = true;
            else {
              if (quota) await quota.release(reservation);
              else sentSms.set(userId, (sentSms.get(userId) ?? []).filter((entry) => entry !== reservation));
            }
          } catch (error) {
            if (!error?.notificationAccepted) {
              if (quota) await quota.release(reservation).catch(() => undefined);
              else sentSms.set(userId, (sentSms.get(userId) ?? []).filter((entry) => entry !== reservation));
            }
            logChannelFailure(logger, "alerte_sms_echec", error);
            out.error = true;
          }
        }
      }
      // WhatsApp : uniquement la décision finale Premium, si le superadmin l'a activé, si la personne a consenti et si son numéro est confirmé.
      if (sendWhatsapp && (!onlyChannel || onlyChannel === "WHATSAPP") && note.kind === "PREMIUM" && u.whatsapp_enabled && u.phone && u.phone_verified_at) {
        try {
          if (await whatsappOn()) {
            const sent = await sendPaid(userId, "WHATSAPP", () => sendWhatsapp(u.phone, note.kind));
            if (sent) out.whatsapp = true;
          }
        } catch (error) {
          logChannelFailure(logger, "alerte_whatsapp_echec", error);
          out.error = true;
        }
      }
      return out;
    } catch (error) {
      logChannelFailure(logger, "alerte_hors_site_echec", error);
      return { error: true };
    }
  }

  async function getPrefs(userId) {
    const r = (await db.query("select email_enabled, sms_enabled, whatsapp_enabled, consent_at from ika_notify_prefs where user_id = $1", [userId]))[0];
    const wallet = billing ? await billing.wallet(userId) : null;
    return { emailAvailable: Boolean(sendEmail), smsAvailable: Boolean(sendSms), whatsappAvailable: Boolean(sendWhatsapp) && await whatsappOn(), whatsapp: Boolean(r?.whatsapp_enabled), email: Boolean(r?.email_enabled), sms: Boolean(r?.sms_enabled), consentAt: r?.consent_at ?? null, wallet };
  }

  /** La personne choisit. Activer un canal qui n'est pas disponible côté serveur est refusé (pas de faux consentement). */
  async function setPrefs(userId, { email, sms, whatsapp }) {
    if ((email === true && !sendEmail) || (sms === true && !sendSms) || (whatsapp === true && !(sendWhatsapp && await whatsappOn()))) {
      const e = new Error("Ce canal n'est pas encore disponible."); e.status = 409; throw e;
    }
    if (billing) {
      const current = (await db.query("select email_enabled, sms_enabled, whatsapp_enabled from ika_notify_prefs where user_id = $1", [userId]))[0] ?? {};
      const newlyEnabled = [
        [email, current.email_enabled === true, "EMAIL"],
        [sms, current.sms_enabled === true, "SMS"],
        [whatsapp, current.whatsapp_enabled === true, "WHATSAPP"],
      ].filter(([enabled, wasEnabled]) => enabled === true && !wasEnabled).map(([, , channel]) => channel);
      const enabledAfterUpdate = [[email, "EMAIL"], [sms, "SMS"], [whatsapp, "WHATSAPP"]]
        .filter(([enabled]) => enabled === true).map(([, channel]) => channel);
      // Vérifier un envoi sur tous les canaux actifs après la modification.
      if (newlyEnabled.length && !(await billing.canChargeMany(userId, enabledAfterUpdate))) {
        const e = new Error("Rechargez votre portefeuille et vérifiez les tarifs : le solde ne couvre pas tous les canaux à activer."); e.status = 409; throw e;
      }
    }
    await db.query(
      `insert into ika_notify_prefs (user_id, email_enabled, sms_enabled, whatsapp_enabled, consent_at, updated_at) values ($1, $2, $3, $4, case when $2 or $3 or $4 then now() end, now())
       on conflict (user_id) do update set email_enabled = $2, sms_enabled = $3, whatsapp_enabled = $4,
         consent_at = case when $2 or $3 or $4 then coalesce(case when ika_notify_prefs.email_enabled or ika_notify_prefs.sms_enabled or ika_notify_prefs.whatsapp_enabled then ika_notify_prefs.consent_at end, now()) else null end, updated_at = now()`,
      [userId, email === true, sms === true, whatsapp === true]);
    return getPrefs(userId);
  }
  return { deliver, getPrefs, setPrefs };
}
