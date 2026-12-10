import test from "node:test";
import assert from "node:assert/strict";
import { coalesceRead, invalidateReads, setReadScope } from "../public/js/owner/read-coordinator.js";

test("les GET simultanés de même clé partagent une seule requête", async () => {
  let calls = 0;
  let resolve;
  const load = () => { calls += 1; return new Promise((r) => { resolve = r; }); };
  const first = coalesceRead("activity:catalog", load);
  const second = coalesceRead("activity:catalog", load);
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(calls, 1);
  resolve({ ok: true });
  assert.deepEqual(await first, { ok: true });
  const later = await coalesceRead("activity:catalog", async () => { calls += 1; return { fresh: true }; });
  assert.deepEqual(later, { fresh: true });
  assert.equal(calls, 2, "aucun résultat n'est conservé après la résolution");
});

test("une écriture invalide les GET en attente pour les lectures suivantes", async () => {
  let calls = 0;
  let resolveOld;
  const oldRead = coalesceRead("private:profile", () => { calls += 1; return new Promise((r) => { resolveOld = r; }); });
  await Promise.resolve();
  invalidateReads();
  const freshRead = coalesceRead("private:profile", async () => { calls += 1; return "fresh"; });
  assert.equal(await freshRead, "fresh");
  assert.equal(calls, 2);
  resolveOld("old");
  await assert.rejects(() => oldRead, (error) => error.stale === true);
});

test("une lecture échouée est retirée et peut être retentée", async () => {
  let calls = 0;
  await assert.rejects(() => coalesceRead("x", async () => { calls += 1; throw new Error("offline"); }), /offline/);
  assert.equal(await coalesceRead("x", async () => { calls += 1; return "ok"; }), "ok");
  assert.equal(calls, 2);
});


test("les lectures privées ne sont jamais mutualisées entre comptes ou délégations", async () => {
  let calls = 0;
  setReadScope("user-a:ADMIN:activity");
  const first = coalesceRead("same-page:/private", async () => { calls += 1; return "user-a"; });
  assert.equal(await first, "user-a");
  setReadScope("user-b:ADMIN:activity");
  const second = coalesceRead("same-page:/private", async () => { calls += 1; return "user-b"; });
  assert.equal(await second, "user-b");
  setReadScope("user-b:SUPERADMIN:*");
  const third = coalesceRead("same-page:/private", async () => { calls += 1; return "superadmin"; });
  assert.equal(await third, "superadmin");
  assert.equal(calls, 3);
});
