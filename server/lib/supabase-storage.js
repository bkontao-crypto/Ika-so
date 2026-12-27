/**
 * Adaptateur Supabase Storage privé.
 * La clé service-role reste exclusivement côté serveur ; aucun lien public n'est généré.
 */
const cleanBaseUrl = (value) => String(value ?? "").trim().replace(/\/+$/, "");
const encodePath = (value) => String(value).split("/").map(encodeURIComponent).join("/");

export function createSupabaseStorage({ url, serviceRoleKey, bucket = "ika-so-media", fetchImpl = globalThis.fetch }) {
  const baseUrl = cleanBaseUrl(url);
  const key = String(serviceRoleKey ?? "").trim();
  const bucketName = String(bucket ?? "").trim();
  if (!baseUrl || !key || !bucketName) throw new Error("Configuration Supabase Storage incomplète.");
  let parsedUrl;
  try { parsedUrl = new URL(baseUrl); } catch { throw new Error("SUPABASE_URL invalide."); }
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname);
  if ((parsedUrl.protocol !== "https:" && !(localHost && parsedUrl.protocol === "http:")) ||
      parsedUrl.username || parsedUrl.password || parsedUrl.search || parsedUrl.hash || parsedUrl.pathname !== "/") {
    throw new Error("SUPABASE_URL doit être une origine HTTPS valide (HTTP local autorisé en développement).");
  }
  if (!/^[a-z0-9][a-z0-9_-]{1,99}$/i.test(bucketName)) throw new Error("Nom de bucket Supabase invalide.");
  if (typeof fetchImpl !== "function") throw new Error("fetch indisponible pour Supabase Storage.");
  const endpoint = (suffix) => `${baseUrl}/storage/v1/${suffix}`;
  const headers = (extra = {}) => ({ apikey: key, Authorization: `Bearer ${key}`, ...extra });

  return Object.freeze({
    bucket: bucketName,
    async upload(path, bytes, mimeType) {
      const objectPath = String(path ?? "").replace(/^\/+/, "");
      if (!objectPath || objectPath.split("/").some((part) => !part || part === "." || part === "..")) {
        throw new Error("Chemin Supabase Storage invalide.");
      }
      const response = await fetchImpl(endpoint(`object/${encodeURIComponent(bucketName)}/${encodePath(objectPath)}`), {
        method: "POST",
        headers: headers({ "Content-Type": mimeType, "x-upsert": "false" }),
        body: bytes,
      });
      if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 300);
        throw new Error(`Échec du téléversement Supabase Storage (${response.status})${detail ? `: ${detail}` : ""}.`);
      }
      return { bucket: bucketName, path: objectPath };
    },
    async download(bucketValue, path) {
      const bucketPath = String(bucketValue ?? "").trim();
      const objectPath = String(path ?? "").replace(/^\/+/, "");
      if (bucketPath !== bucketName || !objectPath) throw new Error("Référence de fichier Supabase invalide.");
      const response = await fetchImpl(endpoint(`object/authenticated/${encodeURIComponent(bucketPath)}/${encodePath(objectPath)}`), {
        method: "GET",
        headers: headers(),
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Lecture Supabase Storage impossible (${response.status}).`);
      return Buffer.from(await response.arrayBuffer());
    },
    async remove(bucketValue, path) {
      const bucketPath = String(bucketValue ?? "").trim();
      const objectPath = String(path ?? "").replace(/^\/+/, "");
      if (bucketPath !== bucketName || !objectPath) return false;
      const response = await fetchImpl(endpoint(`object/${encodeURIComponent(bucketPath)}`), {
        method: "DELETE",
        headers: headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prefixes: [objectPath] }),
      });
      if (!response.ok && response.status !== 404) {
        throw new Error(`Suppression Supabase Storage impossible (${response.status}).`);
      }
      return response.ok;
    },
  });
}

export function supabaseStorageFromEnv(env = process.env, fetchImpl = globalThis.fetch) {
  const url = String(env.SUPABASE_URL ?? "").trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const bucket = String(env.SUPABASE_STORAGE_BUCKET ?? "ika-so-media").trim();
  if (!url && !serviceRoleKey) return null;
  if (!url || !serviceRoleKey) throw new Error("SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être configurées ensemble.");
  return createSupabaseStorage({ url, serviceRoleKey, bucket, fetchImpl });
}
