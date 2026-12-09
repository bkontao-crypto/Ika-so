// Serveur de test : sert public/ et simule les API, pour vérifier le bilingue
// dans un vrai navigateur sans base de données.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("../public/", import.meta.url).pathname;
const PORT = Number(process.argv[2] ?? 4173);

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

// Réponses simulées : assez riches pour que les écrans se dessinent.
const USER = {
  id: 1, name: "Awa Traoré", email: "awa@example.com", phone: "+22370000000",
  role: "owner", roles: ["owner", "advertiser"], phone_verified: true,
  premium: true, premium_until: "2027-01-01", created_at: "2025-01-15T10:00:00Z",
  city: "Bamako", avatar: null, agency_verified: true, trust_score: 82,
};

const API = {
  "/api/me": { user: USER, meta: { roles: USER.roles, premium: true } },
  "/api/me/unread": { notifications: 2, threads: 1, visits: 0 },
  "/api/config/consent-services": { preferences: false, marketing: [] },
  "/api/config/public": { site_name: "IKA SÔ", currency: "FCFA" },
  "/api/listings": { items: [], total: 0 },
  "/api/annonceurs": { items: [], total: 0 },
  "/api/notifications": { items: [], total: 0 },
  "/api/threads": { items: [], total: 0 },
  "/api/favorites": { items: [], total: 0 },
  "/api/visits": { items: [], total: 0 },
  "/api/payments": { items: [], total: 0 },
  "/api/premium/status": { active: true, until: "2027-01-01" },
  "/api/stats/owner": { views: 0, favorites: 0, contacts: 0 },
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = url.pathname;

  if (path.startsWith("/api/")) {
    const body = API[path] ?? (path.includes("list") || path.includes("s") ? { items: [], total: 0 } : {});
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(body));
    return;
  }

  let file = join(ROOT, normalize(path).replace(/^(\.\.[/\\])+/, ""));
  try {
    const info = await stat(file);
    if (info.isDirectory()) file = join(file, "index.html");
  } catch {
    file = join(ROOT, "index.html"); // SPA : toute route inconnue rend l'application
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(data);
  } catch (error) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end(`introuvable : ${error.message}`);
  }
});

server.listen(PORT, () => console.log(`prêt sur http://localhost:${PORT}`));
