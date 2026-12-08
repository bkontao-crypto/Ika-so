// PWA : au retour de la page Google, l'écran resté « déconnecté » doit reprendre la session ouverte.
import test from "node:test";
import assert from "node:assert/strict";
import { createSessionReturn } from "../public/js/core/session-return.js";

function setup({ path = "/connexion", query = "", user = null, pending = false } = {}) {
  const S = { user: null }, seen = { go: [], rerender: 0, refresh: 0 };
  const check = createSessionReturn({
    S,
    api: async () => ({ pending }),
    refreshSession: async () => { seen.refresh++; S.user = user; },
    currentRoute: () => ({ path, params: new URLSearchParams(query) }),
    go: (to) => seen.go.push(to),
    rerender: () => seen.rerender++,
  });
  return { S, seen, check };
}

test("session ouverte ailleurs : la page de connexion rejoint la page demandée", async () => {
  const { seen, check } = setup({ query: "next=/favoris", user: { id: "u1" } });
  await check();
  assert.deepEqual(seen.go, ["/favoris"]);
});

test("adresse externe refusée", async () => {
  const { seen, check } = setup({ query: "next=//exemple.com", user: { id: "u1" } });
  await check();
  assert.deepEqual(seen.go, ["/"]);
});

test("autre page : elle est réaffichée avec le compte", async () => {
  const { seen, check } = setup({ path: "/", user: { id: "u1" } });
  await check();
  assert.equal(seen.rerender, 1);
  assert.deepEqual(seen.go, []);
});

test("sans session : rien ne bouge ; code MFA en attente : on le demande", async () => {
  const a = setup();
  await a.check();
  assert.deepEqual([a.seen.go, a.seen.rerender], [[], 0]);
  const b = setup({ pending: true });
  await b.check();
  assert.deepEqual(b.seen.go, ["/verification?next=%2F"]);
});

test("déjà connecté : aucune requête ; deux évènements simultanés : une seule", async () => {
  const a = setup();
  a.S.user = { id: "u1" };
  await a.check();
  assert.equal(a.seen.refresh, 0);
  const b = setup({ user: { id: "u1" } });
  await Promise.all([b.check(), b.check()]);
  assert.equal(b.seen.refresh, 1);
});
