import { createHmac } from "node:crypto";
import { sameHash as safeEqual } from "../lib/security.js";
import { createCinetpayProvider } from "./cinetpay.js";
import { createPaydunyaProvider } from "./paydunya.js";

/**
 * Un fournisseur de paiement = deux fonctions. Le vrai agrégateur mobile money sera ajouté ici
 * (décision du propriétaire) sans toucher au reste : il suffit de respecter ce contrat.
 *   createCheckout(payment) -> { providerRef, instructions, paymentUrl? }
 *   parseWebhook(rawBody, headers) -> { eventId, providerRef, status: "PAID"|"FAILED"|"REFUNDED", amountXof, refundRef? } ; lève une erreur si la signature est fausse
 */
export const sign = (secret, raw) => createHmac("sha256", secret).update(raw).digest("hex");

/** Fournisseur de démonstration : aucun argent réel. Refusé en production par `selectProvider`. */
export function createFakeProvider({ secret }) {
  return {
    name: "fake",
    async createCheckout(payment) {
      return { providerRef: `fake_${payment.id}`, instructions: "Paiement de démonstration : aucun argent n'est prélevé." };
    },
    parseWebhook(rawBody, headers) {
      const given = String(headers["x-ika-signature"] ?? "");
      if (!secret || !safeEqual(given, sign(secret, rawBody))) throw new Error("signature invalide");
      const body = JSON.parse(rawBody);
      const status = body.status === "PAID" ? "PAID" : body.status === "REFUNDED" ? "REFUNDED" : "FAILED";
      return { eventId: String(body.eventId ?? ""), providerRef: String(body.providerRef ?? ""), status, amountXof: Number(body.amountXof), refundRef: String(body.refundRef ?? "") };
    },
  };
}

/**
 * Registre des fournisseurs connus. Chaque entrée décrit :
 *  - `required` : les clés de configuration indispensables (chemin dans config.payments) ;
 *  - `create`   : la fabrique de l'adaptateur.
 * Ajouter un agrégateur = ajouter une entrée ici, sans modifier `selectProvider`.
 */
export const PAYMENT_PROVIDERS = Object.freeze({
  cinetpay: {
    label: "CinetPay",
    required: ["cinetpay.apiKey", "cinetpay.siteId"],
    create: (p, { publicUrl, fetchImpl }) =>
      createCinetpayProvider({ apiKey: p.cinetpay.apiKey, siteId: p.cinetpay.siteId, publicUrl, channels: p.channels, fetchImpl }),
  },
  paydunya: {
    label: "PayDunya",
    required: ["paydunya.masterKey", "paydunya.privateKey", "paydunya.token"],
    create: (p, { publicUrl, fetchImpl }) => createPaydunyaProvider({ ...p.paydunya, publicUrl, fetchImpl }),
  },
});

/** Lit un chemin « a.b » dans un objet. */
const readPath = (object, path) => path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), object);

/**
 * État de chaque fournisseur, SANS jamais exposer une valeur de clé.
 * Sert au diagnostic (`/api/health` détaillé, `npm run check-env`) et aux tests.
 * @returns {{ provider: string, label: string, configured: boolean, missing: string[] }[]}
 */
export function describePaymentProviders(config) {
  const p = config.payments ?? {};
  return Object.entries(PAYMENT_PROVIDERS).map(([name, def]) => {
    const missing = def.required.filter((path) => !readPath(p, path));
    return { provider: name, label: def.label, configured: missing.length === 0, missing };
  });
}

/**
 * Choisit le fournisseur selon la configuration. Retourne null : paiements désactivés.
 * Un agrégateur réel n'est activé que si TOUTES ses clés sont posées et si PUBLIC_URL est une adresse https (en production).
 */
export function selectProvider(config, fetchImpl = fetch) {
  const p = config.payments;
  if (p.provider === "fake" && !config.production && p.webhookSecret) return createFakeProvider({ secret: p.webhookSecret });
  const httpsOk = config.publicUrl && (!config.production || config.publicUrl.startsWith("https://"));
  if (!httpsOk) return null;
  const def = PAYMENT_PROVIDERS[p.provider];
  if (!def) return null;
  const missing = def.required.filter((path) => !readPath(p, path));
  if (missing.length) return null;
  return def.create(p, { publicUrl: config.publicUrl, fetchImpl });
}
