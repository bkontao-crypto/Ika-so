// Audit du 13/12/2026 — A-07 (blocage d'autrui), A-08 (ticket Android), A-26 et A-27 (double authentification en parallèle).
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { pgSetup, skip } from "./helpers/pg-app.js";
import { createMfa } from "../server/services/mfa.js";

test("A-07 : les échecs d'un tiers ne bloquent pas le titulaire ; un plafond global reste", { skip }, async (t) => {
  const s = await pgSetup(t);
  const victim = await s.register();
  const login = (ip, password) => s.client()("/api/auth/login", "POST", { identifier: victim.email, password }, { "x-forwarded-for": ip });
  for (let i = 0; i < 5; i++) assert.equal((await login("41.1.1.1", "faux-mot-de-passe")).status, 401);
  assert.equal((await login("41.1.1.1", "Motdepasse123")).status, 429, "l'adresse fautive reste bloquée");
  assert.equal((await login("41.2.2.2", "Motdepasse123")).status, 200, "le titulaire se connecte d'ailleurs");
  for (let i = 0; i < 25; i++) assert.equal((await login(`41.3.${i}.1`, "faux-mot-de-passe")).status, 401);
  assert.equal((await login("41.4.4.4", "Motdepasse123")).status, 429, "essais répartis : plafond global de 30");
});

test("A-08 : le ticket n'est échangé que par la WebView de l'application, sans remplacer une session", { skip }, async (t) => {
  const s = await pgSetup(t, { env: { GOOGLE_APP_BROWSER_LOGIN: "true" } }); // ancien retour par ticket, activé à la demande
  const attacker = await s.register();
  const victim = await s.register();
  const ticket = await s.services.accounts.issueLoginTicket(attacker.id);
  const url = `/api/auth/app-handoff?ticket=${ticket}`;
  const ua = { "user-agent": "Mozilla/5.0 (Linux; Android 14; wv) IkaSoApp/1.0.5" };
  const sessions = async () => (await s.db.query("select count(*)::int as n from ika_sessions where user_id = $1", [attacker.id]))[0].n;
  const before = await sessions();
  await s.client()(url); // navigateur ordinaire
  await victim.call(url, "GET", undefined, ua); // application déjà connectée
  assert.equal(await sessions(), before, "aucune session créée");
  await s.client()(url, "GET", undefined, ua);
  assert.equal(await sessions(), before + 1, "l'application non connectée est connectée");
});

test("A-26, A-27 : les demandes simultanées respectent les limites de la double authentification", { skip }, async (t) => {
  const s = await pgSetup(t);
  const { id } = await s.register();
  const sent = [];
  const mfa = createMfa({ db: s.db, key: randomBytes(32), sendEmail: async (m) => { sent.push(m); } });
  await s.db.query("insert into ika_mfa_secrets (user_id, secret_enc, method, confirmed_at) values ($1, 'x', 'EMAIL', now())", [id]);
  await Promise.allSettled(Array.from({ length: 6 }, () => mfa.sendCode(id)));
  assert.equal(sent.length, 1, "un seul code envoyé");
  const tries = await Promise.allSettled(Array.from({ length: 10 }, () => mfa.verify(id, "abcdef")));
  assert.equal(tries.filter((r) => r.reason?.status === 401).length, 5);
  assert.equal(tries.filter((r) => r.reason?.status === 429).length, 5);
});
