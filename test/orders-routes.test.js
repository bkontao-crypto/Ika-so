// Routes des commandes (Phase 2) : le serveur décide, le navigateur ne fournit ni prix ni devise. Sans PostgreSQL : service simulé.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { AppError, notFound, unauthorized } from "../server/lib/errors.js";
import { buildOrderRoutes } from "../server/routes/orders.js";

async function start({ status = "DRAFT", mine = true } = {}) {
  const calls = [];
  const orders = {
    async createOrder(userId, input) { calls.push(["create", userId, input]); return { id: "ord_1", status: "DRAFT", total: 2500 }; },
    async listMine(userId) { calls.push(["list", userId]); return []; },
    async get(id, userId) { calls.push(["get", id, userId]); if (!mine) throw notFound("Commande introuvable."); return { id, status, total: 2500 }; },
    async transition(id, to, actor, note) { calls.push(["transition", id, to, actor, note]); return { id, status: to }; },
  };
  const accounts = { async requireActive(userId) { calls.push(["active", userId]); } };
  const hits = [];
  const limiter = { hit: (key, max) => { hits.push([key, max]); } };
  const requireUser = (req) => { const u = req.headers["x-user"]; if (!u) throw unauthorized(); return String(u); };
  const app = express();
  app.use(express.json());
  app.use("/orders", buildOrderRoutes({ orders, accounts, requireUser, limiter }));
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => res.status(error instanceof AppError ? error.status : 500).json({ error: error.message }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}/orders`;
  const call = async (path, method = "GET", body, user = "u1") => {
    const r = await fetch(base + path, { method, headers: { ...(user ? { "x-user": user } : {}), ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
  return { call, calls, hits, close: () => { server.closeAllConnections?.(); server.close(); } };
}

test("commandes : création — seuls produit, quantité et version des conditions sont transmis ; prix, total et devise du navigateur sont ignorés", async () => {
  const s = await start();
  try {
    const r = await s.call("/", "POST", { productCode: "PUB_PRO", quantity: 2, termsVersion: 3, amount: 1, price: 1, total: 1, currency: "EUR", status: "PAID", userId: "autre" });
    assert.equal(r.status, 201);
    const create = s.calls.find((c) => c[0] === "create");
    assert.deepEqual(create, ["create", "u1", { productCode: "PUB_PRO", quantity: 2, termsVersion: 3 }]);
    assert.ok(s.calls.some((c) => c[0] === "active" && c[1] === "u1"), "compte actif exigé");
    assert.ok(s.hits.length >= 1, "limite de débit appliquée");
    const d = await s.call("/", "POST", { productCode: "PUB_PRO" });
    assert.equal(d.status, 201);
    assert.deepEqual(s.calls.filter((c) => c[0] === "create").at(-1), ["create", "u1", { productCode: "PUB_PRO", quantity: 1, termsVersion: null }]);
  } finally { s.close(); }
});

test("commandes : connexion obligatoire sur toutes les routes", async () => {
  const s = await start();
  try {
    for (const [path, method, body] of [["/", "GET"], ["/ord_1", "GET"], ["/", "POST", { productCode: "X" }], ["/ord_1/cancel", "POST", {}]]) {
      assert.equal((await s.call(path, method, body, null)).status, 401, `${method} ${path}`);
    }
    assert.equal(s.calls.length, 0);
  } finally { s.close(); }
});

test("commandes : lecture limitée au propriétaire (la commande d'autrui est introuvable)", async () => {
  const s = await start({ mine: false });
  try {
    assert.equal((await s.call("/ord_9")).status, 404);
    assert.deepEqual(s.calls.at(-1), ["get", "ord_9", "u1"]);
  } finally { s.close(); }
});

test("commandes : annulation seulement d'un brouillon, par son propriétaire", async () => {
  const draft = await start({ status: "DRAFT" });
  try {
    const r = await draft.call("/ord_1/cancel", "POST", {});
    assert.equal(r.status, 200); assert.equal(r.body.status, "CANCELLED");
    assert.deepEqual(draft.calls.find((c) => c[0] === "transition"), ["transition", "ord_1", "CANCELLED", "u1", "Annulée par le client"]);
  } finally { draft.close(); }
  for (const status of ["PENDING_PAYMENT", "PAID", "FULFILLED"]) {
    const s = await start({ status });
    try {
      assert.equal((await s.call("/ord_1/cancel", "POST", {})).status, 409, status);
      assert.equal(s.calls.some((c) => c[0] === "transition"), false, `${status} : aucune transition`);
    } finally { s.close(); }
  }
  const other = await start({ mine: false });
  try {
    assert.equal((await other.call("/ord_1/cancel", "POST", {})).status, 404);
    assert.equal(other.calls.some((c) => c[0] === "transition"), false);
  } finally { other.close(); }
});
