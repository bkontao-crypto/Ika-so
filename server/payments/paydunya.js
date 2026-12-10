/**
 * PayDunya (agrégateur mobile money). INACTIF tant que PAYMENT_PROVIDER n'est pas « paydunya ».
 * D'après la documentation publique (developers.paydunya.com) : création POST /checkout-invoice/create, callback (IPN)
 * en formulaire avec `data[hash]` = SHA-512 de la clé maître, puis confirmation GET /checkout-invoice/confirm/<token>.
 * On vérifie le hash ET on redemande le statut au fournisseur : seule la confirmation décide.
 * ⚠ Jamais exécuté contre le vrai service : testé avec un faux réseau. Voir docs/fournisseurs.md.
 */
import { createHash } from "node:crypto";
import { sameHash } from "../lib/security.js";
import { brand } from "../lib/brand.js";
import { request } from "../lib/http-client.js";
import { validateAmountXof } from "../lib/provider-validation.js";

const HOSTS = { test: "https://app.paydunya.com/sandbox-api/v1", live: "https://app.paydunya.com/api/v1" };

const CREATE_FAILED = "Le paiement n'a pas pu être créé chez le fournisseur.";
const CONFIRM_FAILED = "confirmation impossible";

/** Lit les champs « data[invoice][token] » d'un formulaire PHP. */
export function readIpn(rawBody) {
  const form = new URLSearchParams(String(rawBody ?? ""));
  const out = {};
  for (const [key, value] of form) {
    const m = /^data\[([^\]]+)\](?:\[([^\]]+)\])?/.exec(key);
    if (!m) continue;
    if (m[2]) (out[m[1]] ??= {})[m[2]] = value; else out[m[1]] = value;
  }
  return out;
}

export function createPaydunyaProvider({ masterKey, privateKey, token, mode = "test", publicUrl, storeName = null, fetchImpl = fetch }) {
  const base = HOSTS[mode === "live" ? "live" : "test"];
  const headers = { "Content-Type": "application/json", "PAYDUNYA-MASTER-KEY": masterKey, "PAYDUNYA-PRIVATE-KEY": privateKey, "PAYDUNYA-TOKEN": token };
  const masterHash = createHash("sha512").update(masterKey).digest("hex");

  /** Appel tolérant : renvoie { data } ou { data: null } sans lever, pour garder les messages métier. */
  const call = async (path, { method = "GET", body } = {}) => {
    try {
      const { data } = await request(`${base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        timeoutMs: 15_000,
        retries: method === "GET" ? 2 : 0,
        provider: "paydunya",
        fetchImpl,
      });
      return { data };
    } catch {
      return { data: null };
    }
  };

  return {
    name: "paydunya",
    async createCheckout(payment) {
      const amount = validateAmountXof(payment.amountXof, { min: 100 });
      if (!amount.ok) throw new Error(amount.reason);
      const { data } = await call("/checkout-invoice/create", {
        method: "POST",
        body: {
          invoice: { total_amount: amount.amount, description: String(payment.label ?? brand()).slice(0, 120), customer: payment.customer ? { name: payment.customer.name ?? "", email: payment.customer.email ?? "", phone: payment.customer.phone ?? "" } : undefined },
          store: { name: storeName || brand() },
          custom_data: { payment_id: payment.id },
          actions: { return_url: `${publicUrl}/#/paiements`, cancel_url: `${publicUrl}/#/paiements`, callback_url: `${publicUrl}/api/payments/webhook` },
        },
      });
      if (data?.response_code !== "00" || !data?.token) throw new Error(CREATE_FAILED);
      return { providerRef: String(data.token), instructions: "Vous allez être redirigé vers la page de paiement sécurisée de PayDunya.", paymentUrl: String(data.response_text) };
    },
    async parseWebhook(rawBody) {
      const ipn = readIpn(rawBody);
      const tok = String(ipn.invoice?.token ?? "");
      if (!tok || !sameHash(String(ipn.hash ?? ""), masterHash)) throw new Error("hash invalide");
      const { data } = await call(`/checkout-invoice/confirm/${encodeURIComponent(tok)}`);
      if (data?.response_code !== "00" || !data?.status) throw new Error(CONFIRM_FAILED);
      if (data.status === "pending") return { ignore: true };
      const paid = data.status === "completed";
      return { eventId: `${tok}:${data.status}`, providerRef: tok, status: paid ? "PAID" : "FAILED", amountXof: Number(data.invoice?.total_amount) };
    },
  };
}

export { CREATE_FAILED as PAYDUNYA_CREATE_FAILED };
