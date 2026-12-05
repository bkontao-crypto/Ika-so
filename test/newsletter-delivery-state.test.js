import test from "node:test";
import assert from "node:assert/strict";
import { createBrevoSender } from "../server/lib/email.js";

const config = { email: { brevoApiKey: "test-key", from: "no-reply@example.ml", fromName: "IKA SÔ" } };

test("e-mail : un refus HTTP 4xx est classé comme échec retentable", async () => {
  const send = createBrevoSender(config, async () => ({ ok: false, status: 400 }));
  await assert.rejects(
    send({ to: "user@example.ml", subject: "Test", text: "Test" }),
    (error) => error.deliveryState === "FAILED"
  );
});

test("e-mail : une réponse HTTP 5xx est classée incertaine et non retentable automatiquement", async () => {
  const send = createBrevoSender(config, async () => ({ ok: false, status: 503 }));
  await assert.rejects(
    send({ to: "user@example.ml", subject: "Test", text: "Test" }),
    (error) => error.deliveryState === "UNKNOWN"
  );
});

test("e-mail : une coupure réseau conserve un état ambigu", async () => {
  const send = createBrevoSender(config, async () => { throw new Error("timeout"); });
  await assert.rejects(
    send({ to: "user@example.ml", subject: "Test", text: "Test" }),
    (error) => error.message === "timeout" && error.deliveryState === undefined
  );
});
