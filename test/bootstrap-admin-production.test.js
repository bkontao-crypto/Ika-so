import assert from "node:assert/strict";
import test from "node:test";
import { getConfig } from "../server/config.js";

test("production : pas de Superadmin automatique sans adresse désignée", () => {
  const read = (env) => getConfig({ DATABASE_URL: "postgres://x/y", PUBLIC_URL: "https://ex.ml", ...env }).bootstrapAdmin;
  assert.equal(read({ NODE_ENV: "production", BOOTSTRAP_ADMIN: "true" }), false);
  assert.equal(read({ NODE_ENV: "production", BOOTSTRAP_ADMIN: "true", BOOTSTRAP_ADMIN_EMAIL: "a@ex.ml" }), true);
  assert.equal(read({ NODE_ENV: "production", BOOTSTRAP_ADMIN_EMAIL: "a@ex.ml" }), false);
  assert.equal(read({ NODE_ENV: "test" }), true);
  assert.equal(read({ NODE_ENV: "test", BOOTSTRAP_ADMIN: "false" }), false);
});
