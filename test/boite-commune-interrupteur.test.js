// La réponse depuis la boîte commune suit l'interrupteur « Messagerie » ; la lecture reste ouverte.
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { buildContactCentralRoutes } from "../server/routes/contact-central.js";
import { createModules } from "../server/lib/modules.js";

test("messagerie coupée : la réponse de la boîte commune est refusée, la lecture reste possible", async () => {
  let open = true, sent = 0;
  const modules = createModules({ get: async () => ({ modules: { messaging: open } }) });
  const app = express();
  app.use(express.json());
  app.use(buildContactCentralRoutes({
    contactCentral: {}, modules, requireUser: () => "u1", limiter: { hit() {} },
    desk: { deskThreads: async () => [], deskReply: async () => { sent++; return { ok: true }; } },
  }));
  app.use((error, _req, res, _next) => res.status(error.status ?? 500).json({ error: error.message }));
  const server = app.listen(0);
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const reply = () => fetch(`${base}/inbox/th1/reply`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body: "Bonjour" }) });
  try {
    assert.equal((await reply()).status, 200);
    open = false;
    assert.equal((await reply()).status, 403);
    assert.equal((await fetch(`${base}/inbox`)).status, 200);
    assert.equal(sent, 1);
  } finally { server.close(); }
});
