/**
 * Client HTTP commun aux fournisseurs tiers (paiement, SMS, WhatsApp, e-mail).
 *
 * Pourquoi une couche commune : chaque adaptateur refaisait `fetch` + `AbortSignal.timeout`
 * à sa façon. Résultat : WhatsApp n'avait AUCUN délai maximal (une requête bloquée figeait la
 * réponse), et une panne réseau remontait au visiteur sous la forme brute
 * « TypeError: fetch failed ». Ici, toute panne devient une `ProviderError` avec un code
 * machine stable et un message français lisible, sans jamais contenir de secret.
 *
 * Règles :
 *  - un délai maximal est TOUJOURS posé (aucune requête ne peut pendre indéfiniment) ;
 *  - les reprises (retry) ne concernent que les appels idempotents (GET) et les statuts
 *    429 / 5xx : on ne rejoue JAMAIS un POST d'envoi (SMS, message, paiement) de peur de
 *    doubler l'effet ;
 *  - le message d'erreur ne contient ni clé, ni jeton, ni corps de requête.
 */

/** Codes stables, utilisables par le client et par les journaux. */
export const PROVIDER_CODES = Object.freeze({
  NOT_CONFIGURED: "PROVIDER_NOT_CONFIGURED",
  TIMEOUT: "PROVIDER_TIMEOUT",
  NETWORK: "PROVIDER_NETWORK",
  HTTP: "PROVIDER_HTTP",
  BAD_RESPONSE: "PROVIDER_BAD_RESPONSE",
  REJECTED: "PROVIDER_REJECTED",
});

export class ProviderError extends Error {
  constructor(code, message, { status = null, retryable = false, provider = null, cause = null } = {}) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.provider = provider;
    if (cause) this.cause = cause;
  }
}

/** Message générique par famille : jamais de détail technique côté visiteur. */
const MESSAGES = {
  [PROVIDER_CODES.TIMEOUT]: "Le service externe ne répond pas. Réessayez dans un instant.",
  [PROVIDER_CODES.NETWORK]: "Le service externe est momentanément injoignable. Réessayez dans un instant.",
  [PROVIDER_CODES.HTTP]: "Le service externe a refusé la demande. Réessayez plus tard.",
  [PROVIDER_CODES.BAD_RESPONSE]: "Le service externe a renvoyé une réponse inattendue.",
};

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Vrai pour un statut qu'il est raisonnable de rejouer (débit limité, panne passagère). */
export const isRetryableStatus = (status) => status === 429 || (status >= 500 && status <= 599);

/**
 * Appelle une URL et renvoie { ok, status, data, text }.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {string} [options.method]        GET par défaut.
 * @param {object} [options.headers]
 * @param {string|URLSearchParams} [options.body]
 * @param {number} [options.timeoutMs]     Délai maximal (défaut 10 000 ms).
 * @param {number} [options.retries]       Reprises ; forcé à 0 pour toute méthode non GET.
 * @param {boolean} [options.expectJson]   true (défaut) : une réponse non JSON est une erreur.
 * @param {string} [options.provider]      Nom du fournisseur, pour les journaux.
 * @param {Function} [options.fetchImpl]   Injectable pour les tests.
 * @param {Function} [options.sleep]       Injectable pour les tests (pas d'attente réelle).
 */
export async function request(url, options = {}) {
  const {
    method = "GET",
    headers = {},
    body,
    timeoutMs = 10_000,
    expectJson = true,
    provider = null,
    fetchImpl = fetch,
    sleep = defaultSleep,
  } = options;

  // Une méthode non GET n'est JAMAIS rejouée, même si l'appelant demande des reprises :
  // rejouer un envoi (SMS, message, paiement) peut le facturer ou le livrer deux fois.
  const retries = method === "GET" ? (options.retries ?? 2) : 0;
  const attempts = Math.max(0, Number(retries) || 0) + 1;
  let lastError = null;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(Math.max(1_000, Number(timeoutMs) || 10_000)),
      });
    } catch (error) {
      // AbortSignal.timeout lève un DOMException nommé « TimeoutError » (ou « AbortError »).
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      lastError = new ProviderError(
        timedOut ? PROVIDER_CODES.TIMEOUT : PROVIDER_CODES.NETWORK,
        timedOut ? MESSAGES[PROVIDER_CODES.TIMEOUT] : MESSAGES[PROVIDER_CODES.NETWORK],
        { retryable: true, provider, cause: error },
      );
      if (attempt < attempts) {
        await sleep(Math.min(2_000, 200 * 2 ** (attempt - 1)));
        continue;
      }
      throw lastError;
    }

    // Lecture tolérante : un vrai `Response` expose text() ; certains doubles de test
    // n'exposent que json(). On accepte les deux sans jamais lever.
    let text = "";
    let data = null;
    if (typeof response.text === "function") {
      text = await response.text().catch(() => "");
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }
      }
    } else if (typeof response.json === "function") {
      data = await response.json().catch(() => null);
      text = data === null ? "" : JSON.stringify(data);
    }

    if (!response.ok) {
      const retryable = isRetryableStatus(response.status);
      lastError = new ProviderError(PROVIDER_CODES.HTTP, MESSAGES[PROVIDER_CODES.HTTP], {
        status: response.status,
        retryable,
        provider,
      });
      if (retryable && attempt < attempts) {
        await sleep(Math.min(2_000, 200 * 2 ** (attempt - 1)));
        continue;
      }
      throw lastError;
    }

    if (expectJson && data === null) {
      throw new ProviderError(PROVIDER_CODES.BAD_RESPONSE, MESSAGES[PROVIDER_CODES.BAD_RESPONSE], {
        status: response.status,
        provider,
      });
    }

    return { ok: true, status: response.status, data, text };
  }

  throw lastError ?? new ProviderError(PROVIDER_CODES.NETWORK, MESSAGES[PROVIDER_CODES.NETWORK], { provider });
}

/** Raccourci JSON : envoie un corps JSON et attend du JSON. */
export function requestJson(url, { body, headers = {}, ...rest } = {}) {
  return request(url, {
    ...rest,
    method: rest.method ?? "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Vrai si l'erreur vient d'un fournisseur (et non d'un bug interne). */
export const isProviderError = (error) => error instanceof ProviderError;
