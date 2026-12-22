import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");

function harness({ role = "USER", modules = [], auditRead = false } = {}) {
  const calls = { access: [], exportAttempts: [], exports: [], limits: [] };
  const ownerDelegations = {
    async canAccess(userId, module) {
      calls.access.push({ userId, module });
      return role === "SUPERADMIN" || (role === "ADMIN" && modules.includes(module));
    },
  };
  const ownerCenter = {
    async exportConnections(userId, options) {
      calls.exportAttempts.push({ userId, ...options });
      if (role !== "SUPERADMIN" && !auditRead) {
        throw Object.assign(new Error("Permission audit.read refusée."), { status: 403 });
      }
      calls.exports.push({ userId, ...options });
      const pdf = options.format === "pdf";
      return {
        body: Buffer.from(pdf ? "%PDF-1.4 test" : "rubrique,libelle,valeur\r\n"),
        type: pdf ? "application/pdf" : "text/csv; charset=utf-8",
        filename: pdf ? "habitudes-connexion-test.pdf" : "habitudes-connexion-test.csv",
      };
    },
  };
  const fallback = new Proxy({}, {
    get: (_, key) => key === "then" ? undefined : async () => ({}),
  });
  const services = new Proxy({ ownerDelegations, ownerCenter }, {
    get(target, key) { return key in target ? target[key] : fallback; },
  });
  const router = buildRoutes({
    services,
    config: {},
    limiter: { hit(key, limit, window) { calls.limits.push({ key, limit, window }); }, check() {}, record() {}, forget() {} },
    logger: { info() {}, warn() {}, error() {} },
    counters: { clientErrors: 0 },
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {},
    clearSession() {},
  });
  return { router, calls };
}

const invoke = (router, id, format, days = 14) => router.call(
  "GET",
  `/staff/owner/activity/connections.${format}`,
  { user: id ? { id, staff_role: "SUPERADMIN" } : undefined, query: { days: String(days) }, headers: {} },
);
const statusOf = (out) => out.error?.status ?? out.status;

test("export HTTP : USER, MODERATOR et ADMIN sans délégation activity sont refusés avant service et limitation", async () => {
  for (const role of ["USER", "MODERATOR", "ADMIN"]) {
    const h = harness({ role });
    const out = await invoke(h.router, "staff-1", "csv");
    assert.equal(statusOf(out), 403, role);
    assert.equal(h.calls.exportAttempts.length, 0, "le service d'export ne doit pas être appelé");
    assert.equal(h.calls.limits.length, 0, "la limitation intervient après le contrôle d'accès au module");
  }
});

test("export HTTP : ADMIN délégué activity mais sans audit.read est refusé par le service", async () => {
  const h = harness({ role: "ADMIN", modules: ["activity"], auditRead: false });
  const out = await invoke(h.router, "staff-1", "csv");
  assert.equal(statusOf(out), 403);
  assert.deepEqual(h.calls.exportAttempts, [{ userId: "staff-1", days: 14, format: "csv" }]);
  assert.equal(h.calls.exports.length, 0);
  assert.deepEqual(h.calls.limits, [{ key: "activity-export:staff-1", limit: 10, window: 60 * 60_000 }]);
  assert.equal(out.sent, false);
});

test("export HTTP : ADMIN délégué avec audit.read peut télécharger CSV et PDF sans cache", async () => {
  const h = harness({ role: "ADMIN", modules: ["activity"], auditRead: true });
  for (const format of ["csv", "pdf"]) {
    const out = await invoke(h.router, "staff-1", format, 21);
    assert.equal(statusOf(out), 200);
    assert.equal(out.sent, true);
    assert.equal(out.headers["cache-control"], "no-store");
    assert.equal(out.headers["content-type"], format === "pdf" ? "application/pdf" : "text/csv; charset=utf-8");
    assert.equal(out.headers["content-disposition"], `attachment; filename=habitudes-connexion-test.${format}`);
    assert.ok(Buffer.isBuffer(out.body));
  }
  assert.deepEqual(h.calls.exports, [
    { userId: "staff-1", days: 21, format: "csv" },
    { userId: "staff-1", days: 21, format: "pdf" },
  ]);
  assert.equal(h.calls.limits.length, 2);
});

test("export HTTP : SUPERADMIN peut télécharger les deux formats", async () => {
  const h = harness({ role: "SUPERADMIN" });
  for (const format of ["csv", "pdf"]) {
    const out = await invoke(h.router, "root", format);
    assert.equal(statusOf(out), 200);
    assert.equal(out.headers["cache-control"], "no-store");
    assert.equal(out.sent, true);
  }
  assert.equal(h.calls.exports.length, 2);
});

test("export HTTP : session absente refusée", async () => {
  const h = harness({ role: "SUPERADMIN" });
  const out = await invoke(h.router, null, "csv");
  assert.equal(statusOf(out), 401);
  assert.equal(h.calls.exportAttempts.length, 0);
});
