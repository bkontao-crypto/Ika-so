import { randomUUID } from "node:crypto";

const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FORMATS = new Map([
  ["image/jpeg", { extension: "jpg", valid: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff }],
  ["image/png", { extension: "png", valid: (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: "webp", valid: (b) => b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" }],
  ["video/mp4", { extension: "mp4", valid: (b) => b.length >= 12 && b.toString("ascii", 4, 8) === "ftyp" }],
  ["video/webm", { extension: "webm", valid: (b) => b.length >= 4 && b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) }],
]);

function normalizeBaseUrl(value) {
  const url = new URL(String(value ?? ""));
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("SUPABASE_URL doit utiliser HTTPS.");
  }
  return url.origin;
}

const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
const FILE_NAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/i;

function validateOwner(ownerId, campaignId) {
  if (!SAFE_ID_RE.test(String(ownerId ?? "")) || !SAFE_ID_RE.test(String(campaignId ?? "")) ||
      String(ownerId).includes("..") || String(campaignId).includes("..")) {
    throw new Error("Identifiant annonceur ou campagne invalide.");
  }
}

function validateObjectKey(objectKey, ownerId, campaignId = null) {
  if (typeof objectKey !== "string" || objectKey.length > 300 || objectKey.includes("..") || objectKey.startsWith("/")) {
    throw new Error("Référence de fichier invalide.");
  }
  const parts = objectKey.split("/");
  if (parts.length !== 4 || parts[0] !== "campaigns" || parts[1] !== ownerId ||
      !SAFE_ID_RE.test(parts[1]) || !SAFE_ID_RE.test(parts[2]) ||
      (campaignId != null && parts[2] !== campaignId) || !FILE_NAME_RE.test(parts[3])) {
    throw new Error("Ce fichier n'appartient pas à cet annonceur ou à cette campagne.");
  }
}

function inspectFile(buffer, mimeType, maxBytes) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > maxBytes) {
    throw new Error(`Fichier vide ou supérieur à la limite autorisée (${Math.floor(maxBytes / 1024 / 1024)} Mo).`);
  }
  const format = FORMATS.get(String(mimeType ?? "").toLowerCase());
  if (!format || !format.valid(buffer)) {
    throw new Error("Format refusé ou contenu incompatible. Formats acceptés : JPEG, PNG, WebP, MP4 et WebM.");
  }
  return format;
}

/**
 * Adaptateur serveur pour un bucket Supabase Storage PRIVÉ.
 * La clé service-role ne doit jamais quitter le serveur ni être envoyée au navigateur.
 * Le bucket doit être créé manuellement avant activation de l'intégration.
 */
export function createSupabaseMediaStorage({
  supabaseUrl,
  serviceRoleKey,
  bucket = "campaign-media",
  maxBytes = DEFAULT_MAX_BYTES,
  fetchImpl = globalThis.fetch,
}) {
  if (!supabaseUrl || !serviceRoleKey) throw new Error("Supabase Storage non configuré.");
  if (!/^[a-z0-9][a-z0-9_-]{1,62}$/i.test(String(bucket))) throw new Error("Nom de bucket invalide.");
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error("Limite de fichier invalide.");
  if (typeof fetchImpl !== "function") throw new Error("Fetch indisponible pour Supabase Storage.");

  const baseUrl = normalizeBaseUrl(supabaseUrl);
  const endpoint = `${baseUrl}/storage/v1/object/${encodeURIComponent(bucket)}`;
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
  const encodeKey = (key) => key.split("/").map(encodeURIComponent).join("/");

  async function request(url, init) {
    const response = await fetchImpl(url, init);
    if (!response.ok) {
      // Ne pas propager le corps fournisseur : il peut contenir des détails internes.
      const error = new Error(`Supabase Storage a répondu HTTP ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    return response;
  }

  return Object.freeze({
    async upload({ ownerId, campaignId, buffer, mimeType }) {
      validateOwner(ownerId, campaignId);
      const normalizedMime = String(mimeType ?? "").toLowerCase();
      const format = inspectFile(buffer, normalizedMime, maxBytes);
      const objectKey = `campaigns/${ownerId}/${campaignId}/${randomUUID()}.${format.extension}`;
      await request(`${endpoint}/${encodeKey(objectKey)}`, {
        method: "POST",
        headers: { ...headers, "Content-Type": normalizedMime, "x-upsert": "false" },
        body: buffer,
      });
      return Object.freeze({ objectKey, mimeType: normalizedMime, fileSize: buffer.length });
    },

    async download({ ownerId, campaignId = null, objectKey }) {
      validateObjectKey(objectKey, ownerId, campaignId);
      const response = await request(`${endpoint}/${encodeKey(objectKey)}`, {
        method: "GET",
        headers,
      });
      return Object.freeze({
        buffer: Buffer.from(await response.arrayBuffer()),
        mimeType: response.headers.get("content-type")?.split(";")[0] ?? null,
      });
    },

    async remove({ ownerId, campaignId = null, objectKey }) {
      validateObjectKey(objectKey, ownerId, campaignId);
      await request(endpoint, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [objectKey] }),
      });
      return true;
    },
  });
}

export function createSupabaseMediaStorageFromEnv(options = {}) {
  return createSupabaseMediaStorage({
    supabaseUrl: process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    bucket: process.env.SUPABASE_CAMPAIGN_MEDIA_BUCKET || "campaign-media",
    maxBytes: options.maxBytes ?? Number(process.env.SUPABASE_CAMPAIGN_MEDIA_MAX_BYTES || DEFAULT_MAX_BYTES),
    ...options,
  });
}
