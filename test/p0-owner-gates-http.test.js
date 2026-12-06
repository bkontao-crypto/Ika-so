import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { createStats } from "../server/services/stats.js";
import { forbidden } from "../server/lib/errors.js";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");

function setup() {
  const roles = {
    user: "USER",
    moderator: "MODERATOR",
    adminNone: "ADMIN",
    adminTrust: "ADMIN",
    adminAgencies: "ADMIN",
    adminAgenciesReview: "ADMIN",
    adminAgenciesTrustReview: "ADMIN",
    adminUsers: "ADMIN",
    adminContentOnly: "ADMIN",
    adminPartners: "ADMIN",
    adminPartnersNoPermission: "ADMIN",
    super: "SUPERADMIN",
  };
  const delegations = {
    adminTrust: ["trust"],
    adminAgencies: ["agencies"],
    adminAgenciesReview: ["agencies"],
    adminAgenciesTrustReview: ["agencies", "trust"],
    adminUsers: ["users"],
    adminPartners: ["partners"],
    adminPartnersNoPermission: ["partners"],
  };
  const accounts = {
    async requirePermission(userId, permission) {
      const role = roles[userId];
      if (role === "SUPERADMIN") return { staff_role: role };
      if (role === "ADMIN" && permission === "trust.agency_badge" && delegations[userId]?.includes("trust")) return { staff_role: role };
      if (role === "ADMIN" && permission === "moderation.review" && ["adminAgenciesReview", "adminAgenciesTrustReview"].includes(userId)) return { staff_role: role };
      if (role === "ADMIN" && permission === "contenu.gerer" && ["adminContentOnly", "adminPartners"].includes(userId)) return { staff_role: role };
      if (role === "MODERATOR" && permission === "moderation.review") return { staff_role: role };
      throw Object.assign(new Error("Permission refusée"), { status: 403 });
    },
  };
  const gate = async (userId, module) => roles[userId] === "SUPERADMIN" || (roles[userId] === "ADMIN" && delegations[userId]?.includes(module));
  const services = new Proxy({
    accounts,
    ownerDelegations: { gate, canAccess: gate },
    starBadge: {
      async viewDocument(userId) {
        await accounts.requirePermission(userId, "trust.agency_badge");
        return { ok: true };
      },
    },
    advertiserApplications: {
      async viewDocument(userId) {
        await accounts.requirePermission(userId, "moderation.review");
        await accounts.requirePermission(userId, "trust.agency_badge");
        return { ok: true };
      },
    },
    trust: { async blacklistList() { return []; } },
    userCenter: { async directory() { return []; } },
    partners: Object.fromEntries(["listForStaff", "create", "update", "setStatus", "remove", "uploadLogo"].map((method) => [method, async (userId) => {
      await accounts.requirePermission(userId, "contenu.gerer");
      return { ok: true };
    }])),
  }, { get(target, key) { return target[key]; } });
  const router = buildRoutes({
    services, config: {}, limiter: { hit() {} },
    logger: { info() {}, warn() {}, error() {} }, counters: {},
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise"), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, roles: Object.keys(roles) };
}

async function call(router, userId, method, path, body = {}) {
  return router.call(method, path, { user: { id: userId }, body, query: {}, headers: {} });
}
const statusOf = (out) => out.error?.status ?? out.status;

test("P0-19 : documents Agence et Star Badge respectent les délégations dédiées", async () => {
  const { router } = setup();
  for (const userId of ["user", "moderator", "adminNone"]) {
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/star-badge-requests/sb1/documents/d1")), 403, userId);
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/advertiser-applications/a1/documents/d1")), 403, userId);
  }
  assert.equal((await call(router, "adminTrust", "GET", "/staff/star-badge-requests/sb1/documents/d1")).status, 200);
  assert.equal(statusOf(await call(router, "adminAgencies", "GET", "/staff/advertiser-applications/a1/documents/d1")), 403,
    "la délégation agencies seule ne suffit pas : moderation.review manque");
  assert.equal(statusOf(await call(router, "adminAgenciesReview", "GET", "/staff/advertiser-applications/a1/documents/d1")), 403,
    "agencies + moderation.review ne suffisent pas pour une pièce AGENCE : trust.agency_badge manque");
  assert.equal((await call(router, "adminAgenciesTrustReview", "GET", "/staff/advertiser-applications/a1/documents/d1")).status, 200,
    "les trois contrôles cumulés autorisent la consultation");
  assert.equal((await call(router, "super", "GET", "/staff/star-badge-requests/sb1/documents/d1")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/advertiser-applications/a1/documents/d1")).status, 200);
});

test("P0-19 : blacklist et dossier utilisateurs sont limités aux modules explicitement délégués", async () => {
  const { router } = setup();
  for (const userId of ["user", "moderator", "adminNone"]) {
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/blacklist")), 403, userId);
    assert.equal(statusOf(await call(router, userId, "GET", "/staff/owner/users")), 403, userId);
  }
  assert.equal((await call(router, "adminTrust", "GET", "/staff/blacklist")).status, 200);
  assert.equal(statusOf(await call(router, "adminTrust", "GET", "/staff/owner/users")), 403);
  assert.equal((await call(router, "adminUsers", "GET", "/staff/owner/users")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/blacklist")).status, 200);
  assert.equal((await call(router, "super", "GET", "/staff/owner/users")).status, 200);
});

test("Partenaires : le module Owner et la permission métier sont tous deux obligatoires", async () => {
  const { router } = setup();
  const routes = [
    ["GET", "/staff/partners"],
    ["POST", "/staff/partners"],
    ["PUT", "/staff/partners/p1"],
    ["POST", "/staff/partners/p1/status"],
    ["POST", "/staff/partners/p1/delete"],
    ["POST", "/staff/partner-logo"],
  ];
  for (const [method, path] of routes) {
    for (const userId of ["user", "moderator", "adminNone", "adminContentOnly", "adminPartnersNoPermission"]) {
      assert.equal(statusOf(await call(router, userId, method, path)), 403, `${userId} ${method} ${path}`);
    }
    assert.equal(statusOf(await call(router, "adminPartners", method, path)), method === "POST" && path === "/staff/partners" || method === "POST" && path === "/staff/partner-logo" ? 201 : 200);
    assert.equal(statusOf(await call(router, "super", method, path)), method === "POST" && path === "/staff/partners" || method === "POST" && path === "/staff/partner-logo" ? 201 : 200);
  }
});


test("broadcastNotification refuse une cible inconnue au lieu de diffuser à ALL", async () => {
  const calls = [];
  const audits = [];
  const db = { async query(sql, params = []) { calls.push({ sql, params }); return []; } };
  const accounts = {
    async requirePermission(_id, permission) {
      assert.equal(permission, "owner.stats");
    },
    async audit(...args) { audits.push(args); },
  };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.broadcastNotification("root", { title: "Info", body: "Message", target: "ALLL" }),
    (error) => error.status === 400
  );
  assert.equal(calls.length, 0, "aucune sélection ou insertion ne doit être exécutée");
  assert.equal(audits.length, 0, "aucun succès ne doit être journalisé");
});

test("broadcastNotification refuse les appels sans permission owner.stats", async () => {
  const calls = [];
  const db = { async query(sql) { calls.push(sql); return []; } };
  const accounts = {
    async requirePermission() { throw forbidden("Permission refusée."); },
    async audit() { assert.fail("aucun audit ne doit être écrit"); },
  };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.broadcastNotification("intruder", { title: "Info", body: "Message", target: "ALL" }),
    (error) => error.status === 403
  );
  assert.equal(calls.length, 0);
});


test("newsletter : une panne de lecture des abonnés libère la réservation avant tout envoi", async () => {
  let released = false;
  let sent = 0;
  const db = {
    async query(sql) {
      if (/update ika_newsletters set sent_at = now\(\)/.test(sql)) {
        return [{ id: "nl-test", subject: "Information", content: "Contenu" }];
      }
      if (/^select u\.id as user_id, u\.email/.test(sql)) {
        throw new Error("lecture abonnés indisponible");
      }
      if (/update ika_newsletters set sent_at = null/.test(sql)) {
        released = true;
        return [];
      }
      assert.fail("requête inattendue : " + sql);
    },
  };
  const accounts = {
    async requirePermission(_userId, permission) {
      assert.equal(permission, "owner.stats");
    },
    async audit() {
      assert.fail("aucun audit d'envoi ne doit être écrit");
    },
  };
  const stats = createStats({
    db,
    accounts,
    sendEmail: async () => { sent += 1; },
  });

  await assert.rejects(
    stats.sendNewsletter("root", "nl-test"),
    /lecture abonnés indisponible/
  );
  assert.equal(released, true, "la réservation sent_at doit être libérée");
  assert.equal(sent, 0, "aucun e-mail ne doit partir si la lecture des abonnés échoue");
});


function newsletterDeliveryHarness(sendEmail) {
  const deliveries = new Map();
  const sentEmails = [];
  const auditCalls = [];
  let newsletter = { id: "nl-retry", subject: "Info", content: "Contenu", status: "DRAFT" };
  const subscribers = [
    { user_id: "user-1", email: "one@example.ml" },
    { user_id: "user-2", email: "two@example.ml" },
  ];
  const db = {
    async query(sql, params = []) {
      if (/^update ika_newsletters set sent_at = now\(\)/.test(sql)) {
        if (newsletter.status !== "DRAFT") return [];
        return [{ ...newsletter }];
      }
      if (/^select u\.id as user_id, u\.email/.test(sql)) {
        return subscribers.filter((s) => {
          const row = deliveries.get(`nl-retry:${s.user_id}`);
          return !row || (row.status === "FAILED" && row.attempts < 3);
        }).slice(0, 500);
      }
      if (/^insert into ika_newsletter_deliveries/.test(sql)) {
        const key = params.join(":");
        const current = deliveries.get(key);
        if (!current) {
          deliveries.set(key, { status: "SENDING", attempts: 1 });
          return [{ status: "SENDING" }];
        }
        if (current.status === "FAILED" && current.attempts < 3) {
          current.status = "SENDING";
          current.attempts++;
          current.last_error = null;
          return [{ status: "SENDING" }];
        }
        return [];
      }
      if (/^select status from ika_newsletter_deliveries/.test(sql)) {
        const current = deliveries.get(params.join(":"));
        return current ? [{ status: current.status }] : [];
      }
      if (/^update ika_newsletter_deliveries set status = 'SENT'/.test(sql)) {
        const current = deliveries.get(params.join(":"));
        current.status = "SENT";
        current.last_error = null;
        return [];
      }
      if (/^update ika_newsletter_deliveries set status = \$3/.test(sql)) {
        const current = deliveries.get(params.slice(0, 2).join(":"));
        current.status = params[2];
        current.last_error = params[3];
        return [];
      }
      if (/^select count\(\*\)::int as count from ika_newsletter_deliveries/.test(sql)) {
        return [{ count: deliveries.size }];
      }
      if (/^select status, count\(\*\)::int as count from ika_newsletter_deliveries/.test(sql)) {
        const counts = {};
        for (const row of deliveries.values()) counts[row.status] = (counts[row.status] ?? 0) + 1;
        return Object.entries(counts).map(([status, count]) => ({ status, count }));
      }
      if (/^select count\(\*\)::int as count\s+from ika_newsletter_optin/.test(sql)) {
        const remaining = subscribers.filter((s) => {
          const row = deliveries.get(`nl-retry:${s.user_id}`);
          return !row || (row.status === "FAILED" && row.attempts < 3);
        }).length;
        return [{ count: remaining }];
      }
      if (/^update ika_newsletters set sent_at = null/.test(sql)) {
        newsletter.status = "DRAFT";
        return [];
      }
      assert.fail("requête DB inattendue : " + sql);
    },
    async transaction(fn) {
      return fn({ async query(sql, params = []) {
        assert.match(sql, /update ika_newsletters set status/);
        newsletter.status = params[1];
        newsletter.recipients = params[2];
        newsletter.failed = params[3];
        newsletter.last_error = params[4];
        return [];
      } });
    },
  };
  const accounts = {
    async requirePermission(_userId, permission) { assert.equal(permission, "owner.stats"); },
    async audit(_userId, action, _target, detail, tx) {
      assert.equal(action, "NEWSLETTER_SEND");
      assert.ok(tx, "l'audit doit utiliser la transaction de mise à jour du bilan");
      auditCalls.push(detail);
    },
  };
  const stats = createStats({ db, accounts, sendEmail: async (message) => {
    sentEmails.push(message.to);
    return sendEmail(message);
  } });
  return { stats, deliveries, sentEmails, auditCalls, newsletter };
}

test("newsletter : une relance reprend uniquement les refus explicites et ne renvoie pas les destinataires déjà servis", async () => {
  let failSecond = true;
  const h = newsletterDeliveryHarness(async ({ to }) => {
    if (to === "two@example.ml" && failSecond) {
      failSecond = false;
      throw Object.assign(new Error("refus explicite du fournisseur"), { deliveryState: "FAILED" });
    }
  });

  const first = await h.stats.sendNewsletter("root", "nl-retry");
  assert.deepEqual(first, {
    id: "nl-retry", status: "DRAFT", recipients: 1, failed: 1,
    unknown: 0, remaining: 1, retryable: true, requiresReview: false,
  });
  assert.deepEqual(h.sentEmails, ["one@example.ml", "two@example.ml"]);

  const second = await h.stats.sendNewsletter("root", "nl-retry");
  assert.deepEqual(second, {
    id: "nl-retry", status: "SENT", recipients: 2, failed: 0,
    unknown: 0, remaining: 0, retryable: false, requiresReview: false,
  });
  assert.deepEqual(h.sentEmails, ["one@example.ml", "two@example.ml", "two@example.ml"]);
  assert.equal(h.deliveries.get("nl-retry:user-1").status, "SENT");
  assert.equal(h.deliveries.get("nl-retry:user-2").status, "SENT");
});

test("newsletter : un résultat fournisseur ambigu est isolé et jamais renvoyé automatiquement", async () => {
  const h = newsletterDeliveryHarness(async () => { throw new Error("timeout réseau"); });

  const first = await h.stats.sendNewsletter("root", "nl-retry");
  assert.equal(first.unknown, 2);
  assert.equal(first.requiresReview, true);
  assert.equal(first.retryable, false);
  assert.equal(first.remaining, 0);
  assert.deepEqual(h.sentEmails, ["one@example.ml", "two@example.ml"]);

  const second = await h.stats.sendNewsletter("root", "nl-retry");
  assert.equal(second.unknown, 2);
  assert.equal(second.requiresReview, true);
  assert.equal(second.remaining, 0);
  assert.deepEqual(h.sentEmails, ["one@example.ml", "two@example.ml"]);
  assert.equal(h.deliveries.get("nl-retry:user-1").status, "UNKNOWN");
  assert.equal(h.deliveries.get("nl-retry:user-2").status, "UNKNOWN");
});

test("newsletterDeliverySummary exige owner.stats et retourne les compteurs sans exposer les adresses", async () => {
  const queries = [];
  const db = {
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (/^select id from ika_newsletters/.test(sql)) return [{ id: "nl-summary" }];
      if (/^select status, count\(\*\)::int as count/.test(sql)) {
        return [
          { status: "SENT", count: 8 },
          { status: "FAILED", count: 2 },
          { status: "UNKNOWN", count: 1 },
        ];
      }
      assert.fail("requête inattendue : " + sql);
    },
  };
  const accounts = {
    async requirePermission(_userId, permission) { assert.equal(permission, "owner.stats"); },
  };
  const stats = createStats({ db, accounts });
  assert.deepEqual(await stats.newsletterDeliverySummary("root", "nl-summary"), {
    newsletterId: "nl-summary",
    total: 11,
    counts: { SENDING: 0, SENT: 8, FAILED: 2, UNKNOWN: 1 },
  });
  assert.deepEqual(queries[0].params, ["nl-summary"]);
  assert.deepEqual(queries[1].params, ["nl-summary"]);
  assert.equal(JSON.stringify(queries).includes("@example.ml"), false);
});

test("newsletterDeliverySummary retourne 404 pour une newsletter inexistante", async () => {
  const db = { async query() { return []; } };
  const accounts = { async requirePermission(_userId, permission) { assert.equal(permission, "owner.stats"); } };
  const stats = createStats({ db, accounts });
  await assert.rejects(
    stats.newsletterDeliverySummary("root", "missing"),
    (error) => error.status === 404
  );
});

function newsletterConsentHarness({ failEvent = false } = {}) {
  let subscribed = false;
  const events = [];
  const db = {
    async transaction(fn) {
      let nextSubscribed = subscribed;
      const nextEvents = [...events];
      const result = await fn({
        async query(sql, params = []) {
          if (/^insert into ika_newsletter_optin/.test(sql)) {
            if (nextSubscribed) return [];
            nextSubscribed = true;
            return [{ user_id: params[0] }];
          }
          if (/^delete from ika_newsletter_optin/.test(sql)) {
            if (!nextSubscribed) return [];
            nextSubscribed = false;
            return [{ user_id: params[0] }];
          }
          if (/^insert into ika_newsletter_consent_events/.test(sql)) {
            if (failEvent) throw new Error("historique indisponible");
            nextEvents.push({ user_id: params[0], event: params[1] });
            return [];
          }
          assert.fail("requête transactionnelle inattendue : " + sql);
        },
      });
      subscribed = nextSubscribed;
      events.splice(0, events.length, ...nextEvents);
      return result;
    },
    async query(sql, params = []) {
      if (/^select event, occurred_at, source, policy_version/.test(sql)) {
        assert.deepEqual(params, ["user-1"]);
        return [
          { event: "UNSUBSCRIBED", occurred_at: new Date("2026-12-04T10:00:00Z"), source: "account_settings", policy_version: "newsletter-v1" },
          { event: "SUBSCRIBED", occurred_at: new Date("2026-12-03T10:00:00Z"), source: "migration_backfill", policy_version: "legacy_unknown" },
        ];
      }
      assert.fail("requête inattendue : " + sql);
    },
  };
  return { db, events, get subscribed() { return subscribed; } };
}

test("newsletter : chaque changement réel de consentement est historisé une seule fois", async () => {
  const h = newsletterConsentHarness();
  const stats = createStats({ db: h.db, accounts: {} });
  assert.deepEqual(await stats.setNewsletterOptIn("user-1", true), { subscribed: true });
  assert.deepEqual(await stats.setNewsletterOptIn("user-1", true), { subscribed: true });
  assert.deepEqual(await stats.setNewsletterOptIn("user-1", false), { subscribed: false });
  assert.deepEqual(await stats.setNewsletterOptIn("user-1", false), { subscribed: false });
  assert.equal(h.subscribed, false);
  assert.deepEqual(h.events, [
    { user_id: "user-1", event: "SUBSCRIBED" },
    { user_id: "user-1", event: "UNSUBSCRIBED" },
  ]);
});

test("newsletter : un échec d'historisation annule aussi le changement de consentement", async () => {
  const h = newsletterConsentHarness({ failEvent: true });
  const stats = createStats({ db: h.db, accounts: {} });
  await assert.rejects(stats.setNewsletterOptIn("user-1", true), /historique indisponible/);
  assert.equal(h.subscribed, false);
  assert.deepEqual(h.events, []);
});

test("newsletter : l'historique personnel restitue les événements sans données de contact", async () => {
  const h = newsletterConsentHarness();
  const stats = createStats({ db: h.db, accounts: {} });
  const history = await stats.newsletterConsentHistory("user-1");
  assert.deepEqual(history.map((row) => row.event), ["UNSUBSCRIBED", "SUBSCRIBED"]);
  assert.equal(history[0].occurred_at, "2026-12-04T10:00:00.000Z");
  assert.equal(JSON.stringify(history).includes("@"), false);
});
