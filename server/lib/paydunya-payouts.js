import { createHash, timingSafeEqual } from "node:crypto";
// Client PayDunya PUSH pour les déboursements. Aucun retry automatique : un timeout peut cacher une opération acceptée.
const PATHS = Object.freeze({
  create: "/get-invoice",
  submit: "/submit-invoice",
  status: "/check-status",
});
const clean = (value) => String(value ?? "").trim();
const validToken = (value) => /^[A-Za-z0-9_-]{8,100}$/.test(clean(value));
const validRef = (value) => /^[A-Za-z0-9][A-Za-z0-9._-]{3,79}$/.test(clean(value));

export function normalizePayDunyaStatus(value) {
  const status = clean(value).toUpperCase();
  if (status === "CREATED" || status === "PENDING" || status === "SUCCESS" || status === "FAILED") return status;
  return "UNKNOWN";
}

export function parsePayDunyaFee(value) {
  if (value === undefined || value === null || value === "") return 0;
  const text = clean(value);
  if (!/^\d+(?:\.0+)?$/.test(text)) throw new Error("Frais PayDunya illisibles : vérification manuelle requise.");
  const amount = Number(text);
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("Frais PayDunya hors limites.");
  return amount;
}

export function createPayDunyaPayoutProvider({ masterKey = "", privateKey = "", token = "", apiBaseUrl = "", callbackUrl = "", fetchImpl = globalThis.fetch } = {}) {
  const base = clean(apiBaseUrl).replace(/\/+$/, "");
  let allowedBase = false;
  try {
    const url = new URL(base);
    allowedBase = url.protocol === "https:" && url.hostname === "app.paydunya.com" &&
      /^\/api\/v2\/disburse$/.test(url.pathname) && !url.search && !url.hash;
  } catch { /* non configuré */ }
  const configured = Boolean(clean(masterKey) && clean(privateKey) && clean(token) && allowedBase && clean(callbackUrl).startsWith("https://") && typeof fetchImpl === "function");

  async function post(path, payload) {
    if (!configured) throw new Error("PayDunya déboursement non configuré : aucune requête envoyée.");
    const response = await fetchImpl(`${base}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "PAYDUNYA-MASTER-KEY": clean(masterKey),
        "PAYDUNYA-PRIVATE-KEY": clean(privateKey),
        "PAYDUNYA-TOKEN": clean(token),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    let data;
    try { data = await response.json(); } catch { throw new Error("Réponse PayDunya non JSON : statut à vérifier avant toute nouvelle tentative."); }
    if (!response.ok || String(data?.response_code ?? "") !== "00") {
      const code = clean(data?.response_code) || String(response.status);
      throw new Error(`PayDunya a refusé la requête (code ${code}) : statut à vérifier avant toute nouvelle tentative.`);
    }
    return data;
  }

  return Object.freeze({
    configured,
    verifyCallbackHash(value) {
      const received = Buffer.from(clean(value), "hex");
      const expected = createHash("sha512").update(clean(masterKey)).digest();
      return received.length === expected.length && timingSafeEqual(received, expected);
    },
    async createInvoice({ phone, amount }) {
      const number = clean(phone).replace(/^\+223/, "");
      if (!/^\d{8}$/.test(number)) throw new Error("Numéro Orange Money Mali invalide.");
      if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Montant XOF invalide.");
      const data = await post(PATHS.create, {
        account_alias: number, amount, withdraw_mode: "orange-money-mali", callback_url: clean(callbackUrl),
      });
      if (!validToken(data.disburse_token)) throw new Error("PayDunya n'a pas retourné de jeton de déboursement valide.");
      return { token: clean(data.disburse_token), responseCode: clean(data.response_code) };
    },
    async submitInvoice({ token: invoiceToken, reference }) {
      if (!validToken(invoiceToken) || !validRef(reference)) throw new Error("Identifiants de soumission PayDunya invalides.");
      const data = await post(PATHS.submit, { disburse_invoice: clean(invoiceToken), disburse_id: clean(reference) });
      return {
        status: normalizePayDunyaStatus(data.status ?? (data.provider_ref ? "SUCCESS" : "PENDING")),
        transactionId: clean(data.transaction_id) || null,
        providerReference: clean(data.provider_ref) || null,
      };
    },
    async checkStatus({ token: invoiceToken }) {
      if (!validToken(invoiceToken)) throw new Error("Jeton PayDunya invalide.");
      const data = await post(PATHS.status, { disburse_invoice: clean(invoiceToken) });
      return {
        status: normalizePayDunyaStatus(data.status),
        transactionId: clean(data.transaction_id) || null,
        providerReference: clean(data.disburse_tx_id ?? data.provider_ref) || null,
        fee: parsePayDunyaFee(data.fees),
        amount: clean(data.amount),
      };
    },
  });
}
