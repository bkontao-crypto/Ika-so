import { randomUUID } from "node:crypto";

const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = new Map([
  ["image/jpeg", ["jpg", (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff]],
  ["image/png", ["png", (b) => b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))]],
  ["image/webp", ["webp", (b) => b.length >= 12 && b.toString("ascii",0,4)==="RIFF" && b.toString("ascii",8,12)==="WEBP"]],
  ["application/pdf", ["pdf", (b) => b.subarray(0,5).toString("ascii")==="%PDF-"]],
  ["video/mp4", ["mp4", (b) => b.length >= 12 && b.toString("ascii",4,8)==="ftyp"]],
  ["video/webm", ["webm", (b) => b.length >= 4 && b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))]],
  ["audio/webm", ["webm", (b) => b.length >= 4 && b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))]],
  ["audio/mp4", ["m4a", (b) => b.length >= 12 && b.toString("ascii",4,8)==="ftyp"]],
  ["audio/mpeg", ["mp3", (b) => b.length >= 3 && (b.subarray(0,3).toString("ascii")==="ID3" || (b[0]===0xff && (b[1]&0xe0)===0xe0))]],
  ["audio/ogg", ["ogg", (b) => b.length >= 4 && b.toString("ascii",0,4)==="OggS"]],
  ["audio/wav", ["wav", (b) => b.length >= 12 && b.toString("ascii",0,4)==="RIFF" && b.toString("ascii",8,12)==="WAVE"]],
]);

const SAFE_SEGMENT = /^[A-Za-z0-9_-]{1,100}$/;
const BUCKETS = Object.freeze({
  publicMedia: "public-media",
  privateDocuments: "private-documents",
  messageAttachments: "message-attachments",
  campaignMedia: "campaign-media",
});

function normalizeUrl(value) {
  const url = new URL(String(value ?? ""));
  if (url.protocol !== "https:" && !["localhost","127.0.0.1"].includes(url.hostname)) {
    throw new Error("SUPABASE_URL doit utiliser HTTPS.");
  }
  return url.origin;
}

function validateKey(key) {
  if (typeof key !== "string" || key.length > 500 || key.startsWith("/") ||
      key.split("/").some((part) => !part || part === "." || part === ".." || !/^[A-Za-z0-9_.-]{1,120}$/.test(part))) {
    throw new Error("Chemin de fichier Supabase invalide.");
  }
}

export function createSupabaseFileStorage({
  supabaseUrl = process.env.SUPABASE_URL,
  serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY,
  fetchImpl = globalThis.fetch,
  maxBytes = DEFAULT_MAX_BYTES,
  buckets = BUCKETS,
} = {}) {
  if (!supabaseUrl || !serviceRoleKey) throw new Error("Supabase Storage non configuré.");
  if (typeof fetchImpl !== "function") throw new Error("Fetch indisponible.");
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error("Limite de fichier invalide.");
  const base = normalizeUrl(supabaseUrl);
  const headers = { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` };
  const bucketNames = new Set(Object.values(buckets));
  if ([...bucketNames].some((name) => !/^[a-z0-9][a-z0-9_-]{1,62}$/.test(name))) throw new Error("Configuration de bucket invalide.");
  const endpoint = (bucket, key = "") => {
    if (!bucketNames.has(bucket)) throw new Error("Bucket non autorisé par l'application.");
    if (key) validateKey(key);
    return `${base}/storage/v1/object/${encodeURIComponent(bucket)}${key ? "/" + key.split("/").map(encodeURIComponent).join("/") : ""}`;
  };
  async function request(url, init) {
    const response = await fetchImpl(url, init);
    if (!response.ok) {
      const error = new Error(`Supabase Storage HTTP ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    return response;
  }
  return Object.freeze({
    buckets,
    async upload({ bucket, folder, buffer, mimeType, maxFileBytes = maxBytes }) {
      if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > maxFileBytes) throw new Error("Fichier vide ou trop volumineux.");
      const type = String(mimeType ?? "").toLowerCase();
      const format = EXTENSIONS.get(type);
      if (!format || !format[1](buffer)) throw new Error("Format refusé ou contenu incompatible.");
      const parts = String(folder ?? "").split("/");
      if (!parts.length || parts.some((part) => !SAFE_SEGMENT.test(part))) throw new Error("Dossier de stockage invalide.");
      const objectKey = `${parts.join("/")}/${randomUUID()}.${format[0]}`;
      await request(endpoint(bucket, objectKey), {
        method: "POST",
        headers: { ...headers, "Content-Type": type, "x-upsert": "false" },
        body: buffer,
      });
      return Object.freeze({ bucket, objectKey, mimeType: type, fileSize: buffer.length });
    },
    async download({ bucket, objectKey }) {
      const response = await request(endpoint(bucket, objectKey), { method: "GET", headers });
      return Object.freeze({ buffer: Buffer.from(await response.arrayBuffer()), mimeType: response.headers.get("content-type")?.split(";")[0] ?? null });
    },
    async remove({ bucket, objectKey }) {
      await request(`${base}/storage/v1/object/${encodeURIComponent(bucket)}`, {
        method: "DELETE",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [objectKey] }),
      });
      return true;
    },
  });
}

export { BUCKETS as SUPABASE_FILE_BUCKETS };
