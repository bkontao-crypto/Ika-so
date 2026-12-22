import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./helpers/express-resolver.mjs", import.meta.url);
const { buildRoutes } = await import("../server/routes/index.js");
const { createOwnerDelegations } = await import("../server/services/owner-delegations.js");
const { createRequestsHub } = await import("../server/services/requests-hub.js");

const RANK = { USER: 0, MODERATOR: 1, ADMIN: 2, SUPERADMIN: 3 };

function harness({ roles, delegations = {}, permissions = {} }) {
  const reached = [];
  const notifications = [];
  const accounts = {
    async requireStaff(userId, minimum = "MODERATOR") {
      const role = roles[userId] ?? "USER";
      if ((RANK[role] ?? -1) < (RANK[minimum] ?? 99)) {
        throw Object.assign(new Error("Rang insuffisant."), { status: 403 });
      }
      return { user_id: userId, staff_role: role, account_status: "ACTIVE" };
    },
    async staffResetLink(staffId, targetUserId) {
      const actor = await accounts.requireStaff(staffId, "ADMIN");
      const targetRole = roles[targetUserId] ?? "USER";
      if ((RANK[targetRole] ?? -1) >= (RANK[actor.staff_role] ?? 99)) {
        throw Object.assign(new Error("Rang égal ou supérieur."), { status: 403 });
      }
      reached.push("staff-reset-link:" + staffId + ":" + targetUserId);
      return { link: "https://example.test/#/mot-de-passe-oublie?token=fake", validMinutes: 30 };
    },
    async requirePermission(userId, permission) {
      const role = roles[userId] ?? "USER";
      if (["moderation.review", "moderation.restrict", "trust.proof_review"].includes(permission) && ["MODERATOR", "ADMIN", "SUPERADMIN"].includes(role)) {
        return { user_id: userId, staff_role: role, permission };
      }
      if (["analytics.read", "audit.read", "trust.agency_badge", "trust.badge_remove", "trust.blacklist", "account.ban", "contenu.gerer"].includes(permission) && (role === "SUPERADMIN" || (["MODERATOR", "ADMIN"].includes(role) && (permissions[userId] ?? []).includes(permission)))) {
        return { user_id: userId, staff_role: role, permission };
      }
      if (role !== "SUPERADMIN") {
        throw Object.assign(new Error("Réservé aux administrateurs."), { status: 403 });
      }
      return { user_id: userId, staff_role: role, permission };
    },
  };
  const db = {
    async query(sql, params = []) {
      if (sql.includes("select 1 from ika_owner_delegations")) {
        const [userId, module] = params;
        return (delegations[userId] ?? []).includes(module) ? [{ ok: 1 }] : [];
      }
      if (sql.includes("select module from ika_owner_delegations")) {
        const [userId] = params;
        return (delegations[userId] ?? []).map((module) => ({ module }));
      }
      if (sql.includes("select user_id, staff_role from ika_profiles")) {
        return Object.entries(roles).filter(([, role]) => role !== "USER")
          .map(([user_id, staff_role]) => ({ user_id, staff_role }));
      }
      if (sql.includes("from ika_advertiser_applications")) return [];
      if (sql.includes("from ika_premium_requests")) return [];
      if (sql.includes("from ika_listings")) return [];
      if (sql.includes("from ika_featured_requests")) return [];
      if (sql.includes("count(*)")) return [{ n: 0 }];
      return [];
    },
  };
  const ownerDelegations = createOwnerDelegations({ db, accounts });
  const requestsHub = createRequestsHub({
    db, ownerDelegations,
    notify: async (userId) => { notifications.push(userId); },
  });
  const services = new Proxy({
    accounts,
    ownerDelegations,
    requestsHub,
    notifier: { async getPrefs() { return {}; } },
    monetization: {
      async overview(userId) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-overview:" + userId);
        return {};
      },
      async setGlobal(userId) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-global:" + userId);
        return { changed: true };
      },
      async setModule(userId, code) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-module:" + userId + ":" + code);
        return { changed: true };
      },
      async setCategory(userId, code, category) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-category:" + userId + ":" + code + ":" + category);
        return { changed: true };
      },
      async setCountry(userId, code, country) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-country:" + userId + ":" + code + ":" + country);
        return { changed: true };
      },
      async simulate(userId) {
        await accounts.requirePermission(userId, "economie.modules");
        reached.push("monetization-simulate:" + userId);
        return { allowed: false, reason: "MODULE_OFF" };
      },
    },
    notificationBilling: {
      async wallet() { return {}; },
      async adminOverview(userId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("notification-overview:" + userId);
        return {};
      },
      async reconcileReservation(userId, reservationId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("notification-reconcile:" + userId + ":" + reservationId);
        return { ok: true };
      },
      async setPrice(userId, channel) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("notification-price:" + userId + ":" + channel);
        return { ok: true };
      },
      async creditManually(userId, targetUserId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("notification-credit:" + userId + ":" + targetUserId);
        return {};
      },
    },
    premiumRequests: {
      async listForStaff(userId) { await accounts.requireStaff(userId, "ADMIN"); reached.push("premium:" + userId); return { requests: [] }; },
      async completeStep(userId, requestId, step) { await accounts.requireStaff(userId, "ADMIN"); reached.push("premium-step:" + userId + ":" + requestId + ":" + step); return { ok: true }; },
      async undoStep(userId, requestId, step) { await accounts.requireStaff(userId, "ADMIN"); reached.push("premium-step-undo:" + userId + ":" + requestId + ":" + step); return { ok: true }; },
      async completeRefundStep(userId, refundId, step) { await accounts.requireStaff(userId, "SUPERADMIN"); reached.push("premium-refund-step:" + userId + ":" + refundId + ":" + step); return { ok: true }; },
      async undoRefundStep(userId, refundId, step) { await accounts.requireStaff(userId, "SUPERADMIN"); reached.push("premium-refund-step-undo:" + userId + ":" + refundId + ":" + step); return { ok: true }; },
      async decide(userId, requestId, input) { await accounts.requireStaff(userId, "SUPERADMIN"); reached.push("premium-decision:" + userId + ":" + requestId + ":" + input.action); return { ok: true }; },
    },
    starBadge: {
      async listForStaff(userId) { reached.push("badge:" + userId); return { requests: [] }; },
      async completeStep(userId, requestId, step) {
        await accounts.requireStaff(userId, "ADMIN");
        await accounts.requirePermission(userId, "trust.agency_badge");
        reached.push("badge-step:" + userId + ":" + requestId + ":" + step);
        return { ok: true };
      },
      async undoStep(userId, requestId, step) {
        await accounts.requireStaff(userId, "ADMIN");
        await accounts.requirePermission(userId, "trust.agency_badge");
        reached.push("badge-step-undo:" + userId + ":" + requestId + ":" + step);
        return { ok: true };
      },
      async viewDocument(userId, requestId, documentId) {
        await accounts.requireStaff(userId, "ADMIN");
        await accounts.requirePermission(userId, "trust.agency_badge");
        reached.push("badge-document:" + userId + ":" + requestId + ":" + documentId);
        return { fileType: "application/pdf", fileData: "data:application/pdf;base64,AA==" };
      },
      async decide(userId, requestId, input) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("badge-decision:" + userId + ":" + requestId + ":" + input.action);
        return { ok: true };
      },
      async revoke(userId, requestId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("badge-revoke:" + userId + ":" + requestId);
        return { ok: true };
      },
      async sweep(userId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("badge-sweep:" + userId);
        return { ok: true };
      },
    },
    activations: {
      async overview(userId) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("activations-overview:" + userId);
        return {};
      },
      async set(userId, key, enabled) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("activations-set:" + userId + ":" + key + ":" + enabled);
        return { key, enabled, changed: true };
      },
      async verify(userId, key) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("activations-verify:" + userId + ":" + key);
        return { key, state: "ready", checks: [] };
      },
      async guide(userId, key) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("activations-guide:" + userId + ":" + key);
        return { key, ready: true };
      },
      async activate(userId, key, options) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("activations-activate:" + userId + ":" + key + ":" + (options.confirm === true));
        return { key, changed: true, state: "ready" };
      },
    },
    payments: {
      async adminOffers(userId) {
        await accounts.requirePermission(userId, "payments.manage");
        reached.push("offers-list:" + userId);
        return [];
      },
      async createOffer(userId) {
        await accounts.requirePermission(userId, "offres.tarifs");
        reached.push("offer-create:" + userId);
        return { code: "TEST", label: "Offre de test" };
      },
      async toggleOffer(userId) {
        await accounts.requirePermission(userId, "offres.tarifs");
        reached.push("offer-toggle:" + userId);
        return { code: "TEST", active: true };
      },
      async setOffer(userId) {
        await accounts.requirePermission(userId, "offres.tarifs");
        reached.push("offer-set:" + userId);
        return { ok: true };
      },
      async reconcile(userId) {
        await accounts.requirePermission(userId, "payments.manage");
        reached.push("reconcile:" + userId);
        return {};
      },
      async markRefunded(userId) {
        await accounts.requirePermission(userId, "payments.manage");
        reached.push("refund:" + userId);
        return { ok: true };
      },
    },
    orders: {
      async rejectRefund(userId) {
        await accounts.requirePermission(userId, "economie.remboursements");
        reached.push("reject-refund:" + userId);
        return { ok: true };
      },
    },
    moderation: {
      async listAccounts(userId) {
        await accounts.requireStaff(userId, "ADMIN");
        reached.push("accounts-list:" + userId);
        return [];
      },
      async setAccountStatus(userId) {
        await accounts.requirePermission(userId, "moderation.restrict");
        reached.push("account-status:" + userId);
        return { ok: true };
      },
      async setStaffRole(userId, targetId, role) {
        await accounts.requireStaff(userId, "SUPERADMIN");
        reached.push("staff-role:" + userId + ":" + targetId + ":" + role);
        return { ok: true, role };
      },
      async hideComment(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("comment-hide:" + userId); return { listingId: null }; },
      async dismissReport(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("report-dismiss:" + userId); return {}; },
    },
    trust: {
      async proofQueue(userId) { await accounts.requirePermission(userId, "trust.proof_review"); reached.push("proof-queue:" + userId); return []; },
      async proofHistory(userId) { await accounts.requirePermission(userId, "trust.proof_review"); reached.push("proof-history:" + userId); return []; },
      async viewProof(userId) { await accounts.requirePermission(userId, "trust.proof_review"); reached.push("proof-view:" + userId); return {}; },
      async decideProof(userId) { await accounts.requirePermission(userId, "trust.proof_review"); reached.push("proof-decision:" + userId); return {}; },
      async alertsOpen(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("trust-alerts:" + userId); return []; },
      async closeAlert(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("trust-alert-close:" + userId); return {}; },
      async commentReportsOpen(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("comment-reports:" + userId); return []; },
      async dismissCommentReports(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("comment-reports-dismiss:" + userId); return {}; },
      async blacklistList(userId) { await accounts.requirePermission(userId, "trust.blacklist"); reached.push("blacklist:" + userId); return []; },
      async blacklistAdd(userId, payload) { await accounts.requirePermission(userId, "trust.blacklist"); reached.push("blacklist-add:" + userId + ":" + payload.kind); return { id: "blacklist-1" }; },
      async blacklistRemove(userId, targetId) { await accounts.requirePermission(userId, "trust.blacklist"); reached.push("blacklist-remove:" + userId + ":" + targetId); return { ok: true }; },
      async revokeBadge(userId) { await accounts.requirePermission(userId, "trust.badge_remove"); reached.push("badge-revoke:" + userId); return {}; },
    },
    engagement: {
      async userReportsOpen(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("user-reports:" + userId); return []; },
      async dismissUserReports(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("user-report-dismiss:" + userId); return {}; },
      async notifications() { return []; }, async unreadCounts() { return {}; }, async threads() { return []; },
      async thread() { return { messages: [] }; }, async visits() { return []; }, async listSearches() { return []; },
      async getAlertPrefs() { return { mode: "INSTANT" }; },
    },
    reviews: {
      async reportsOpen(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("review-reports:" + userId); return []; },
      async hide(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("review-hide:" + userId); return { ok: true }; },
      async dismissReports(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("review-dismiss:" + userId); return { ok: true }; },
    },
    featuredRequests: {
      async decide(userId, requestId, input) {
        await accounts.requirePermission(userId, "moderation.review");
        reached.push("featured-decision:" + userId + ":" + requestId + ":" + input.action);
        return { ok: true };
      },
    },
    campaignModeration: {
      async startReview(userId, caseId, phase) {
        await accounts.requirePermission(userId, "moderation.review");
        reached.push("campaign-review:" + userId + ":" + caseId + ":" + phase);
        return { ok: true };
      },
      async decide(userId, caseId, input) {
        await accounts.requirePermission(userId, "moderation.review");
        reached.push("campaign-decision:" + userId + ":" + caseId + ":" + input.action);
        return { ok: true };
      },
      async decideAppeal(userId, caseId, input) {
        await accounts.requirePermission(userId, "moderation.review");
        reached.push("campaign-appeal:" + userId + ":" + caseId + ":" + input.action);
        return { ok: true };
      },
    },
    advertiserProfiles: { async setImagesHidden(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("profile-images:" + userId); return {}; } },
    advertiserApplications: {
      async listForStaff(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("applications-list:" + userId); return []; },
      async viewDocument(userId, applicationId, documentId) {
        await accounts.requirePermission(userId, "moderation.review");
        if (documentId === "agency-doc") await accounts.requirePermission(userId, "trust.agency_badge");
        reached.push("application-document:" + userId + ":" + documentId);
        return { fileType: "application/pdf", fileData: "data:application/pdf;base64,AA==" };
      },
      async decide(userId, applicationId, input) {
        await accounts.requirePermission(userId, "moderation.review");
        if (input.action === "APPROVE") await accounts.requirePermission(userId, "trust.agency_badge");
        reached.push("application-decision:" + userId + ":" + applicationId + ":" + input.action);
        return { ok: true };
      },
    },
    ruleExceptions: {
      async official() { return { alertsEnabled: true }; },
      catalogue: {},
      async saveOfficial(userId) { await accounts.requireStaff(userId, "SUPERADMIN"); reached.push("rules-save:" + userId); return {}; },
    },
    alerts: {
      async listAll(userId) { await accounts.requireStaff(userId, "ADMIN"); reached.push("alerts-list:" + userId); return []; },
      async suspend(userId) { await accounts.requireStaff(userId, "ADMIN"); reached.push("alerts-suspend:" + userId); return { ok: true }; },
      async plans(userId) { await accounts.requireStaff(userId, "ADMIN"); reached.push("alerts-plans:" + userId); return []; },
      async history() { return []; },
      async savePlan(userId) { await accounts.requireStaff(userId, "SUPERADMIN"); reached.push("alerts-save-plan:" + userId); return { ok: true }; },
    },
    ownerCenter: {
      async dashboard(userId) { await accounts.requirePermission(userId, "analytics.read"); reached.push("owner-dashboard:" + userId); return { operations: { events: [] } }; },
      async feed(userId) { await accounts.requirePermission(userId, "audit.read"); reached.push("owner-feed:" + userId); return { events: [] }; },
      async catalog(userId) { await accounts.requirePermission(userId, "audit.read"); return []; },
      async summary(userId) { await accounts.requirePermission(userId, "audit.read"); return {}; },
      async connections(userId) { await accounts.requirePermission(userId, "audit.read"); return {}; },
      async trace(userId) { await accounts.requirePermission(userId, "audit.read"); return {}; },
      async exportCsv(userId) { await accounts.requirePermission(userId, "audit.read"); reached.push("activity-export-csv:" + userId); return "csv"; },
      async exportPdf(userId) { await accounts.requirePermission(userId, "audit.read"); reached.push("activity-export-pdf:" + userId); return Buffer.from("pdf"); },
      async exportConnections(userId) { await accounts.requirePermission(userId, "audit.read"); return { body: Buffer.from("csv") }; },
    },
    userCenter: {
      async exportCsv(userId) { await accounts.requireStaff(userId, "ADMIN"); reached.push("users-export:" + userId); return "csv"; },
    },
    stats: {
      async setWeights(userId) { await accounts.requirePermission(userId, "owner.stats"); reached.push("stats-weights:" + userId); return {}; },
      async overview(userId) { await accounts.requirePermission(userId, "analytics.read"); reached.push("stats-overview:" + userId); return {}; },
      async rankings(userId) { await accounts.requirePermission(userId, "analytics.read"); reached.push("stats-rankings:" + userId); return {}; },
      async advertiserSheet(userId) { await accounts.requirePermission(userId, "analytics.read"); reached.push("stats-advertiser:" + userId); return {}; },
      async compareAdvertisers(userId) { await accounts.requirePermission(userId, "analytics.read"); reached.push("stats-compare:" + userId); return {}; },
      async createPipelineItem(userId) { await accounts.requirePermission(userId, "contenu.gerer"); reached.push("pipeline-create:" + userId); return {}; },
      async updatePipelineStage(userId) { await accounts.requirePermission(userId, "contenu.gerer"); reached.push("pipeline-stage:" + userId); return {}; },
      async createCampaign(userId) { await accounts.requirePermission(userId, "contenu.gerer"); reached.push("campaign-create:" + userId); return {}; },
      async updateCampaign(userId) { await accounts.requirePermission(userId, "contenu.gerer"); reached.push("campaign-update:" + userId); return {}; },
      async setCampaignStatus(userId) { await accounts.requirePermission(userId, "contenu.gerer"); reached.push("campaign-status:" + userId); return {}; },
      async getComplaint(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("complaint-read:" + userId); return {}; },
      async assignComplaint(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("complaint-assign:" + userId); return {}; },
      async addComplaintComment(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("complaint-comment:" + userId); return {}; },
      async closeComplaint(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("complaint-close:" + userId); return {}; },
      async resolveComplaint(userId) { await accounts.requirePermission(userId, "moderation.review"); reached.push("complaint-resolve:" + userId); return {}; },
      async listIncidents(userId) { await accounts.requirePermission(userId, "analytics.read"); return []; },
      async createIncident(userId) { await accounts.requirePermission(userId, "moderation.review"); return {}; },
      async resolveIncident(userId) { await accounts.requirePermission(userId, "moderation.review"); return {}; },
      async updateVisitStatus(userId) { await accounts.requirePermission(userId, "moderation.review"); return {}; },
      async reportPdf(userId) { await accounts.requirePermission(userId, "analytics.read"); return { body: Buffer.from("pdf") }; },
      async fullReport(userId) { await accounts.requirePermission(userId, "analytics.read"); return {}; },
      async listingsReportCsv(userId) { await accounts.requirePermission(userId, "analytics.read"); return { body: "csv" }; },
      async listingsReportPdf(userId) { await accounts.requirePermission(userId, "analytics.read"); return { body: Buffer.from("pdf") }; },
      async ownerExportCsv(userId) { await accounts.requirePermission(userId, "analytics.read"); return { body: "csv" }; },
      async broadcastNotification(userId) { await accounts.requirePermission(userId, "owner.stats"); reached.push("broadcast:" + userId); return { sent: 1 }; },
      async sendNewsletter(userId) { await accounts.requirePermission(userId, "owner.stats"); reached.push("newsletter-send:" + userId); return { status: "SENT" }; },
    },
    moderationAudit: { async log() {}, async list() { reached.push("audit-list"); return []; } },
    geo: {
      async getForStaff(userId, listingId) {
        await accounts.requireStaff(userId);
        reached.push("geo-staff:" + userId + ":" + listingId);
        return { geo: null };
      },
    },
    siteHeader: {
      async getFooter() {
        reached.push("site-footer-read");
        return { intro: "Pied de page de test" };
      },
      async saveFooter(userId, input) {
        await accounts.requirePermission(userId, "contenu.gerer");
        reached.push("site-footer-save:" + userId);
        return input;
      },
    },
    discover: {
      async dismissAccountReports() {},
      async reported(userId) {
        await accounts.requireStaff(userId, "MODERATOR");
        reached.push("discover-reported:" + userId);
        return [];
      },
      async hide(userId, publicationId, reason) {
        await accounts.requireStaff(userId, "MODERATOR");
        reached.push("discover-hide:" + userId + ":" + publicationId + ":" + reason);
        return { ok: true };
      },
      async dismiss(userId, publicationId) {
        await accounts.requireStaff(userId, "MODERATOR");
        reached.push("discover-dismiss:" + userId + ":" + publicationId);
        return { ok: true };
      },
      async restore(userId, publicationId) {
        await accounts.requireStaff(userId, "MODERATOR");
        reached.push("discover-restore:" + userId + ":" + publicationId);
        return { ok: true };
      },
    },
  }, {
    get(target, key) {
      if (key in target) return target[key];
      return undefined;
    },
  });
  const router = buildRoutes({
    services, config: {}, limiter: Object.assign(() => {}, { hit() {} }),
    logger: { info() {}, warn() {}, error() {} }, counters: {},
    requireUser(req) {
      if (!req.user?.id) throw Object.assign(new Error("Connexion requise."), { status: 401 });
      return req.user.id;
    },
    setSession() {}, clearSession() {},
  });
  return { router, reached, ownerDelegations, requestsHub, notifications };
}

async function call(router, method, path, userId, body = {}) {
  return router.call(method, path, {
    user: userId ? { id: userId } : undefined,
    body, query: {}, headers: {},
  });
}

test("HTTP P0 : le répertoire des comptes est réservé à ADMIN avec délégation users et SUPERADMIN", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", usersAdmin: "ADMIN", super: "SUPERADMIN" },
    delegations: { usersAdmin: ["users"] },
  });
  for (const userId of ["user", "moderator", "admin"]) {
    const out = await call(h.router, "GET", "/staff/accounts", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas lire le répertoire des comptes");
  }
  for (const userId of ["usersAdmin", "super"]) {
    const out = await call(h.router, "GET", "/staff/accounts", userId);
    assert.equal(out.error?.status ?? out.status, 200, userId + " doit lire le répertoire avec le droit attendu");
    assert.ok(h.reached.includes("accounts-list:" + userId));
  }
});

test("HTTP P0 : la restriction de compte suit le module moderation et le droit métier, sans ouvrir le répertoire", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", usersAdmin: "ADMIN", moderationAdmin: "ADMIN", super: "SUPERADMIN" },
    delegations: { usersAdmin: ["users"], moderationAdmin: ["moderation"] },
  });
  for (const userId of ["user", "admin", "usersAdmin"]) {
    const out = await call(h.router, "POST", "/staff/accounts/target-1/status", userId, { status: "RESTRICTED", reason: "Contrôle de test" });
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas sanctionner sans module moderation");
  }
  for (const userId of ["moderator", "moderationAdmin", "super"]) {
    const out = await call(h.router, "POST", "/staff/accounts/target-1/status", userId, { status: "RESTRICTED", reason: "Contrôle de test" });
    assert.equal(out.error?.status ?? out.status, 200, userId + " doit pouvoir appliquer la restriction selon son rôle");
    assert.ok(h.reached.includes("account-status:" + userId));
  }
});

test("HTTP P0 : Premium et Badge refusent USER, MODERATOR et ADMIN sans délégation ; autorisent ADMIN délégué et SUPERADMIN", async () => {
  const roles = {
    ordinary: "USER",
    moderator: "MODERATOR",
    admin: "ADMIN",
    delegated: "ADMIN",
    super: "SUPERADMIN",
  };
  const h = harness({ roles, delegations: { delegated: ["payments", "trust"] } });
  const targets = [
    ["GET", "/staff/premium-requests", "premium:"],
    ["GET", "/staff/star-badge-requests", "badge:"],
  ];
  for (const [method, path, prefix] of targets) {
    for (const userId of ["ordinary", "moderator", "admin", "grantedNoModule"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 403, `${userId} doit être refusé sur ${path}`);
    }
    for (const userId of ["delegated", "super"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 200, `${userId} doit accéder à ${path}`);
      assert.ok(h.reached.includes(prefix + userId));
    }
  }
});

test("HTTP P0 : le répertoire des comptes est réservé au module users ; les sanctions restent dans moderation", async () => {
  const h = harness({
    roles: { ordinary: "USER", moderator: "MODERATOR", admin: "ADMIN", usersAdmin: "ADMIN", delegated: "ADMIN", super: "SUPERADMIN" },
    delegations: { usersAdmin: ["users"], delegated: ["moderation"] },
  });

  // Le répertoire expose noms, téléphones et statuts : aucun MODERATOR ni ADMIN non délégué ne le consulte.
  for (const userId of ["ordinary", "moderator", "admin", "delegated"]) {
    const out = await call(h.router, "GET", "/staff/accounts", userId);
    assert.equal(out.error?.status ?? out.status, 403, `${userId} ne doit pas accéder au répertoire`);
  }
  for (const userId of ["usersAdmin", "super"]) {
    const out = await call(h.router, "GET", "/staff/accounts", userId);
    assert.equal(out.error?.status ?? out.status, 200, `${userId} doit accéder au répertoire`);
    assert.equal(out.headers["cache-control"], "no-store", "le répertoire personnel ne doit jamais être mis en cache");
    assert.ok(h.reached.includes("accounts-list:" + userId));
  }

  // La sanction est une opération distincte : le MODERATOR peut restreindre un rang inférieur,
  // l'ADMIN doit avoir le module moderation, et le SUPERADMIN conserve l'accès global.
  const body = { status: "RESTRICTED", reason: "Contrôle de sécurité" };
  for (const userId of ["ordinary", "admin", "usersAdmin"]) {
    const out = await call(h.router, "POST", "/staff/accounts/user-1/status", userId);
    assert.equal(out.error?.status ?? out.status, 403, `${userId} ne doit pas sanctionner sans module moderation`);
  }
  for (const userId of ["moderator", "delegated", "super"]) {
    const out = await h.router.call("POST", "/staff/accounts/user-1/status", { user: { id: userId }, body, query: {}, headers: {} });
    assert.equal(out.error?.status ?? out.status, 200, `${userId} doit accéder à la sanction`);
    assert.ok(h.reached.includes("account-status:" + userId));
  }
});

test("HTTP P0 : le hub ne divulgue pas les demandes Agence/Premium au MODERATOR ni à l'ADMIN sans délégation", async () => {
  const h = harness({
    roles: { moderator: "MODERATOR", admin: "ADMIN", agencies: "ADMIN", payments: "ADMIN", super: "SUPERADMIN" },
    delegations: { agencies: ["agencies"], payments: ["payments"] },
  });
  const moderator = await call(h.router, "GET", "/staff/requests-hub", "moderator");
  const moderatorKeys = moderator.body?.sections?.map((s) => s.key) ?? [];
  assert.equal(moderator.error?.status ?? moderator.status, 200);
  assert.ok(!moderatorKeys.includes("advertisers"));
  assert.ok(!moderatorKeys.includes("premium"));

  const admin = await call(h.router, "GET", "/staff/requests-hub", "admin");
  const adminKeys = admin.body?.sections?.map((s) => s.key) ?? [];
  assert.ok(!adminKeys.includes("advertisers"));
  assert.ok(!adminKeys.includes("premium"));

  const agencyAdmin = await call(h.router, "GET", "/staff/requests-hub", "agencies");
  const agencyKeys = agencyAdmin.body?.sections?.map((s) => s.key) ?? [];
  assert.ok(agencyKeys.includes("advertisers"));
  assert.ok(!agencyKeys.includes("premium"));

  const paymentAdmin = await call(h.router, "GET", "/staff/requests-hub", "payments");
  const paymentKeys = paymentAdmin.body?.sections?.map((s) => s.key) ?? [];
  assert.ok(paymentKeys.includes("premium"));
  assert.ok(!paymentKeys.includes("advertisers"));

  const superadmin = await call(h.router, "GET", "/staff/requests-hub", "super");
  const superKeys = superadmin.body?.sections?.map((s) => s.key) ?? [];
  assert.ok(superKeys.includes("advertisers"));
  assert.ok(superKeys.includes("premium"));
});

test("HTTP P0 : les notifications Premium sont envoyées seulement aux rôles avec module payments autorisé", async () => {
  const h = harness({
    roles: { moderator: "MODERATOR", admin: "ADMIN", delegated: "ADMIN", super: "SUPERADMIN" },
    delegations: { delegated: ["payments"] },
  });
  await h.requestsHub.notifyStaff({
    kind: "PREMIUM_REQUEST", title: "Demande", body: "Nouvelle demande",
    link: "/owner#/requests", exceptUserId: "client", module: "payments",
  });
  assert.deepEqual(h.notifications.sort(), ["delegated", "super"]);
});


test("HTTP P0 — Option A : rapprochement et remboursements refusés aux ADMIN, même avec délégation payments", async () => {
  const roles = {
    ordinary: "USER",
    moderator: "MODERATOR",
    admin: "ADMIN",
    delegated: "ADMIN",
    super: "SUPERADMIN",
  };
  const h = harness({ roles, delegations: { delegated: ["payments"] } });

  for (const userId of ["ordinary", "moderator", "admin", "delegated"]) {
    const reconcile = await call(h.router, "GET", "/staff/payments/reconcile", userId);
    assert.equal(reconcile.error?.status ?? reconcile.status, 403, `${userId} ne peut pas consulter le rapprochement financier`);
    const refund = await call(h.router, "POST", "/staff/payments/payment-1/refund", userId);
    assert.equal(refund.error?.status ?? refund.status, 403, `${userId} ne peut pas marquer un remboursement`);
    const reject = await call(h.router, "POST", "/staff/economy/orders/order-1/reject-refund", userId);
    assert.equal(reject.error?.status ?? reject.status, 403, `${userId} ne peut pas décider un refus de remboursement`);
  }

  for (const [method, path, expected] of [
    ["GET", "/staff/payments/reconcile", "reconcile:super"],
    ["POST", "/staff/payments/payment-1/refund", "refund:super"],
    ["POST", "/staff/economy/orders/order-1/reject-refund", "reject-refund:super"],
  ]) {
    const out = await call(h.router, method, path, "super");
    assert.equal(out.error?.status ?? out.status, 200, `SUPERADMIN autorisé sur ${path}`);
    assert.ok(h.reached.includes(expected));
  }
});


test("HTTP P0 : les statistiques API exigent la délégation explicite du module report", async () => {
  const h = harness({
    roles: { ordinary: "USER", moderator: "MODERATOR", admin: "ADMIN", grantedNoModule: "ADMIN", reportAdmin: "ADMIN", super: "SUPERADMIN" },
    delegations: { reportAdmin: ["report"] },
    permissions: { grantedNoModule: ["analytics.read"], reportAdmin: ["analytics.read"] },
  });
  const targets = [
    ["GET", "/staff/stats/overview", "stats-overview:"],
    ["GET", "/staff/stats/rankings", "stats-rankings:"],
    ["GET", "/staff/stats/advertisers/user-1", "stats-advertiser:"],
    ["GET", "/staff/stats/compare", "stats-compare:"],
  ];
  for (const [method, path, prefix] of targets) {
    for (const userId of ["ordinary", "moderator", "admin"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 403, `${userId} doit être refusé sans délégation report sur ${path}`);
    }
    for (const userId of ["reportAdmin", "super"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 200, `${userId} doit accéder à ${path}`);
      assert.ok(h.reached.includes(prefix + userId));
    }
  }
});


test("HTTP P0 : les pondérations analytics restent SUPERADMIN-only", async () => {
  const h = harness({ roles: { admin: "ADMIN", reportAdmin: "ADMIN", super: "SUPERADMIN" }, delegations: { reportAdmin: ["report"] } });
  for (const userId of ["admin", "reportAdmin"]) {
    const out = await h.router.call("POST", "/staff/stats/weights", { user: { id: userId }, body: {}, query: {}, headers: {} });
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas modifier les pondérations");
  }
  const allowed = await h.router.call("POST", "/staff/stats/weights", { user: { id: "super" }, body: {}, query: {}, headers: {} });
  assert.equal(allowed.error, null, "la route ne doit pas échouer avant le service");
  assert.equal(allowed.error?.status ?? allowed.status, 200);
  assert.ok(h.reached.includes("stats-weights:super"));
});


test("HTTP P0 : les alertes programmées sont un module ADMIN distinct de la modération", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", moderationAdmin: "ADMIN", alertsAdmin: "ADMIN", super: "SUPERADMIN" },
    delegations: { moderationAdmin: ["moderation"], alertsAdmin: ["alerts"] },
  });
  const targets = [
    ["GET", "/staff/alerts", "alerts-list:"],
    ["POST", "/staff/alerts/alert-1/suspend", "alerts-suspend:"],
    ["GET", "/staff/boost-plans", "alerts-plans:"],
  ];
  for (const [method, path, prefix] of targets) {
    for (const userId of ["user", "moderator", "admin", "moderationAdmin"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas accéder sans délégation alerts");
    }
    for (const userId of ["alertsAdmin", "super"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 200, userId + " doit accéder au module alerts");
      assert.ok(h.reached.includes(prefix + userId));
    }
  }
  for (const userId of ["user", "moderator", "admin", "moderationAdmin", "alertsAdmin"]) {
    const out = await call(h.router, "PUT", "/staff/boost-plans/standard", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne peut pas modifier les formules globales");
  }
  const saved = await call(h.router, "PUT", "/staff/boost-plans/standard", "super");
  assert.equal(saved.error?.status ?? saved.status, 200);
  assert.ok(h.reached.includes("alerts-save-plan:super"));
});


test("HTTP P0 : le journal d'audit exige l'octroi explicite audit.read", async () => {
  const h = harness({ roles: { admin: "ADMIN", auditor: "ADMIN", moderator: "MODERATOR", super: "SUPERADMIN" }, permissions: { auditor: ["audit.read"] } });
  for (const path of ["/staff/moderation-audit", "/staff/moderation-audit.pdf"]) {
    for (const userId of ["admin", "moderator"]) {
      const out = await call(h.router, "GET", path, userId);
      assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas lire le journal sans audit.read");
    }
    for (const userId of ["auditor", "super"]) {
      const out = await call(h.router, "GET", path, userId);
      assert.equal(out.error?.status ?? out.status, 200, userId + " doit lire le journal");
    }
  }
});

test("HTTP P0 : les conditions officielles sont consultables par délégation rules mais modifiables par SUPERADMIN seul", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", rulesAdmin: "ADMIN", super: "SUPERADMIN" },
    delegations: { rulesAdmin: ["rules"] },
  });
  for (const userId of ["user", "moderator", "admin"]) {
    const out = await call(h.router, "GET", "/staff/rules", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas lire sans module rules");
  }
  for (const userId of ["rulesAdmin", "super"]) {
    const out = await call(h.router, "GET", "/staff/rules", userId);
    assert.equal(out.error?.status ?? out.status, 200, userId + " doit lire les conditions officielles");
  }
  for (const userId of ["user", "moderator", "admin", "rulesAdmin"]) {
    const out = await call(h.router, "PUT", "/staff/rules", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas modifier les conditions officielles");
  }
  const saved = await call(h.router, "PUT", "/staff/rules", "super");
  assert.equal(saved.error?.status ?? saved.status, 200);
  assert.ok(h.reached.includes("rules-save:super"));
});


test("HTTP P0 : MODERATOR ne peut pas ouvrir le shell Owner Center", async () => {
  const h = harness({
    roles: { moderator: "MODERATOR", admin: "ADMIN", delegated: "ADMIN", super: "SUPERADMIN" },
    delegations: { delegated: ["moderation", "alerts"] },
  });
  const denied = await call(h.router, "GET", "/staff/owner/access", "moderator");
  assert.equal(denied.error?.status ?? denied.status, 403);
  const admin = await call(h.router, "GET", "/staff/owner/access", "admin");
  assert.equal(admin.error?.status ?? admin.status, 200);
  assert.deepEqual(admin.body?.modules ?? admin.data?.modules ?? admin.modules, []);
  const delegated = await call(h.router, "GET", "/staff/owner/access", "delegated");
  assert.equal(delegated.error?.status ?? delegated.status, 200);
  assert.deepEqual((delegated.body ?? delegated.data ?? delegated).modules, ["moderation", "alerts"]);
  const superAccess = await call(h.router, "GET", "/staff/owner/access", "super");
  assert.equal(superAccess.error?.status ?? superAccess.status, 200);
  assert.equal((superAccess.body ?? superAccess.data ?? superAccess).all, true);
});


test("HTTP P0 : les routes de modération et de confiance exigent le bon module et les permissions", async () => {
  const h = harness({
    roles: { moderator: "MODERATOR", admin: "ADMIN", adminModeration: "ADMIN", adminTrust: "ADMIN", super: "SUPERADMIN" },
    delegations: { moderator: ["moderation"], adminModeration: ["moderation"], adminTrust: ["trust"] },
    permissions: { adminTrust: ["trust.blacklist", "trust.badge_remove"] },
  });
  const trustRoutes = [
    ["GET", "/staff/trust"],
    ["GET", "/staff/proofs/history"],
    ["GET", "/staff/proofs/proof-1/file"],
    ["POST", "/staff/proofs/proof-1/decision"],
  ];
  for (const [method, path] of trustRoutes) {
    for (const userId of ["admin", "adminModeration"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 403, userId + " doit posséder le module trust");
    }
    for (const userId of ["moderator", "adminTrust", "super"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 200, userId + " doit accéder à son périmètre de preuve");
    }
  }
  const moderationRoutes = [
    ["POST", "/staff/comments/comment-1/hide"],
    ["POST", "/staff/alerts/alert-1/close"],
    ["POST", "/staff/profiles/profile-1/images"],
    ["POST", "/staff/user-reports/user-1/dismiss"],
    ["POST", "/staff/comments/comment-1/dismiss-reports"],
  ];
  for (const [method, path] of moderationRoutes) {
    for (const userId of ["admin", "adminTrust"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 403, userId + " doit posséder le module moderation");
    }
    for (const userId of ["moderator", "adminModeration", "super"]) {
      const out = await call(h.router, method, path, userId);
      assert.equal(out.error?.status ?? out.status, 200, userId + " doit accéder au périmètre moderation");
    }
  }
  for (const userId of ["moderator", "admin", "adminModeration"]) {
    const out = await call(h.router, "POST", "/staff/badges/revoke", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne peut pas révoquer sans trust + permission");
  }
  const revoked = await call(h.router, "POST", "/staff/badges/revoke", "adminTrust");
  assert.equal(revoked.error?.status ?? revoked.status, 200);
  const superRevoked = await call(h.router, "POST", "/staff/badges/revoke", "super");
  assert.equal(superRevoked.error?.status ?? superRevoked.status, 200);
  const blacklist = await call(h.router, "GET", "/staff/blacklist", "adminTrust");
  assert.equal(blacklist.error?.status ?? blacklist.status, 200);
});

test("HTTP P0 : ajout et retrait de la liste noire exigent délégation trust et permission trust.blacklist", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      adminTrustNoPermission: "ADMIN", adminTrust: "ADMIN", super: "SUPERADMIN",
    },
    delegations: {
      moderator: ["trust"], adminTrustNoPermission: ["trust"], adminTrust: ["trust"],
    },
    permissions: { adminTrust: ["trust.blacklist"] },
  });
  const mutations = [
    ["POST", "/staff/blacklist", { kind: "EMAIL", value: "fraude@example.test", reason: "Fraude confirmée." }, "blacklist-add:"],
    ["POST", "/staff/blacklist/blacklist-1/remove", {}, "blacklist-remove:"],
  ];
  for (const [method, path, body, marker] of mutations) {
    for (const userId of ["user", "moderator", "adminNoModule", "adminTrustNoPermission"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " doit être refusé");
    }
    assert.equal(h.reached.some((entry) => entry.startsWith(marker)), false,
      "aucune mutation de liste noire ne doit atteindre le service après refus");
    for (const userId of ["adminTrust", "super"]) {
      const allowed = await call(h.router, method, path, userId, body);
      assert.equal(allowed.error?.status ?? allowed.status, method === "POST" && path === "/staff/blacklist" ? 201 : 200);
      assert.ok(h.reached.some((entry) => entry.startsWith(marker + userId + ":")));
    }
  }
});


test("HTTP P0 : les modules Owner Center exigent délégation et permission explicite", async () => {
  const h = harness({
    roles: {
      adminNoModule: "ADMIN", adminDash: "ADMIN", adminDashGrant: "ADMIN",
      adminActivity: "ADMIN", adminActivityGrant: "ADMIN",
      adminPipeline: "ADMIN", adminPipelineGrant: "ADMIN",
      adminComplaints: "ADMIN", super: "SUPERADMIN",
    },
    delegations: {
      adminDash: ["dashboard"], adminDashGrant: ["dashboard"],
      adminActivity: ["activity"], adminActivityGrant: ["activity"],
      adminPipeline: ["pipeline"], adminPipelineGrant: ["pipeline"],
      adminComplaints: ["complaints"],
    },
    permissions: {
      adminDashGrant: ["analytics.read"],
      adminActivityGrant: ["audit.read"],
      adminPipelineGrant: ["contenu.gerer"],
    },
  });
  assert.equal((await call(h.router, "GET", "/staff/owner/dashboard", "adminNoModule")).error?.status, 403);
  assert.equal((await call(h.router, "GET", "/staff/owner/dashboard", "adminDash")).error?.status, 403);
  assert.equal((await call(h.router, "GET", "/staff/owner/dashboard", "adminDashGrant")).status, 200);
  assert.equal((await call(h.router, "GET", "/staff/owner/activity", "adminActivity")).error?.status, 403);
  assert.equal((await call(h.router, "GET", "/staff/owner/activity", "adminActivityGrant")).status, 200);
  assert.equal((await call(h.router, "POST", "/staff/owner/pipeline", "adminPipeline")).error?.status, 403);
  assert.equal((await call(h.router, "POST", "/staff/owner/pipeline", "adminPipelineGrant")).status, 201);
  assert.equal((await call(h.router, "POST", "/staff/owner/complaints/complaint-1/resolve", "adminComplaints")).status, 200);
  assert.equal((await call(h.router, "GET", "/staff/owner/dashboard", "super")).status, 200);
});


test("HTTP P0 : la mise à jour des visites exige la délégation visits", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      adminAnalyticsOnly: "ADMIN", adminVisits: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { adminVisits: ["visits"] },
    permissions: { adminAnalyticsOnly: ["analytics.read"] },
  });

  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "user", { status: "ACCEPTED" })).error?.status, 403);
  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "moderator", { status: "ACCEPTED" })).error?.status, 403);
  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "adminNoModule", { status: "ACCEPTED" })).error?.status, 403);
  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "adminAnalyticsOnly", { status: "ACCEPTED" })).error?.status, 403);
  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "adminVisits", { status: "ACCEPTED" })).status, 200);
  assert.equal((await call(h.router, "POST", "/staff/owner/visits/visit-1/status", "super", { status: "ACCEPTED" })).status, 200);
});

test("HTTP P0 : les dossiers et fichiers privés ne sont pas mis en cache et exigent le module approprié", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", agencies: "ADMIN", agencyProof: "ADMIN", trust: "ADMIN", super: "SUPERADMIN" },
    delegations: { moderator: ["moderation"], agencies: ["agencies"], agencyProof: ["agencies"], trust: ["trust"] },
    permissions: { agencyProof: ["trust.agency_badge"] },
  });

  for (const userId of ["user", "admin", "agencies"]) {
    const out = await call(h.router, "GET", "/staff/proofs/proof-1/file", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas ouvrir les pièces foncières");
  }
  for (const userId of ["moderator", "trust", "super"]) {
    const out = await call(h.router, "GET", "/staff/proofs/proof-1/file", userId);
    assert.equal(out.status, 200);
    assert.equal(out.headers["cache-control"], "no-store");
    assert.ok(h.reached.includes("proof-view:" + userId));
  }

  for (const userId of ["user", "moderator", "admin", "trust"]) {
    const out = await call(h.router, "GET", "/staff/advertiser-applications", userId);
    assert.equal(out.error?.status ?? out.status, 403, userId + " ne doit pas consulter les dossiers annonceur sans module agencies");
  }
  const list = await call(h.router, "GET", "/staff/advertiser-applications", "agencies");
  assert.equal(list.status, 200);
  assert.equal(list.headers["cache-control"], "no-store");

  const personal = await call(h.router, "GET", "/staff/advertiser-applications/app-1/documents/personal-doc", "agencies");
  assert.equal(personal.status, 200);
  assert.equal(personal.headers["cache-control"], "no-store");
  const agencyDenied = await call(h.router, "GET", "/staff/advertiser-applications/app-1/documents/agency-doc", "agencies");
  assert.equal(agencyDenied.error?.status ?? agencyDenied.status, 403, "une pièce d'agence exige trust.agency_badge en plus du module agencies");
  const agencyAllowed = await call(h.router, "GET", "/staff/advertiser-applications/app-1/documents/agency-doc", "agencyProof");
  assert.equal(agencyAllowed.status, 200);
  assert.equal(agencyAllowed.headers["cache-control"], "no-store");
});

test("HTTP P0 : les exports staff sont privés, non mis en cache et réservés aux modules de rapport", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", report: "ADMIN", super: "SUPERADMIN" },
    delegations: { report: ["report", "report.pdf"] },
    permissions: { report: ["analytics.read"] },
  });
  const paths = ["/staff/owner/report.pdf", "/staff/owner/listings.csv", "/staff/owner/listings.pdf", "/staff/owner/export.csv"];
  for (const path of paths) {
    for (const userId of ["user", "moderator", "admin"]) {
      const denied = await call(h.router, "GET", path, userId);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " ne doit pas exporter " + path);
    }
    for (const userId of ["report", "super"]) {
      const out = await call(h.router, "GET", path, userId);
      assert.equal(out.status, 200, userId + " doit exporter " + path);
      assert.equal(out.headers["cache-control"], "no-store", path + " doit désactiver le cache");
    }
  }
});

test("HTTP P0 : les diffusions et newsletters collectives sont réservées au SUPERADMIN", async () => {
  const h = harness({ roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", super: "SUPERADMIN" } });
  const body = { title: "Information IKA SÔ", body: "Message de test", target: "STAFF" };
  for (const userId of ["user", "moderator", "admin"]) {
    const broadcast = await call(h.router, "POST", "/staff/owner/broadcast", userId, body);
    assert.equal(broadcast.error?.status ?? broadcast.status, 403, userId + " ne doit pas diffuser");
    const newsletter = await call(h.router, "POST", "/staff/owner/newsletters/nl-1/send", userId);
    assert.equal(newsletter.error?.status ?? newsletter.status, 403, userId + " ne doit pas envoyer une newsletter");
  }
  const broadcast = await call(h.router, "POST", "/staff/owner/broadcast", "super", body);
  assert.equal(broadcast.status, 201);
  const newsletter = await call(h.router, "POST", "/staff/owner/newsletters/nl-1/send", "super");
  assert.equal(newsletter.status, 200);
  assert.ok(h.reached.includes("broadcast:super"));
  assert.ok(h.reached.includes("newsletter-send:super"));
});

test("HTTP P0 : notifications, messagerie, visites et préférences personnelles sont no-store", async () => {
  const h = harness({ roles: { user: "USER" } });
  const paths = [
    "/me/notification-wallet", "/me/notify-prefs", "/me/searches", "/me/alert-prefs",
    "/me/notifications", "/me/unread", "/me/threads", "/me/threads/thread-1",
    "/me/visits", "/me/alerts/alert-1/history",
  ];
  for (const path of paths) {
    const out = await call(h.router, "GET", path, "user");
    assert.equal(out.error?.status ?? out.status, 200, path);
    assert.equal(out.headers["cache-control"], "no-store", path + " ne doit pas être mis en cache");
  }
});

test("HTTP P0 : le lien de réinitialisation staff exige users et ne cible qu'un rang inférieur", async () => {
  const h = harness({
    roles: {
      ordinary: "USER", moderator: "MODERATOR", admin: "ADMIN",
      usersAdmin: "ADMIN", super: "SUPERADMIN",
      targetUser: "USER", targetModerator: "MODERATOR",
      targetAdmin: "ADMIN", targetSuper: "SUPERADMIN",
    },
    delegations: { usersAdmin: ["users"] },
  });

  for (const userId of ["ordinary", "moderator", "admin"]) {
    const denied = await call(h.router, "POST", "/staff/accounts/targetUser/reset-link", userId);
    assert.equal(denied.error?.status ?? denied.status, 403, userId + " doit être refusé sans le module users");
  }
  assert.equal(h.reached.some((entry) => entry.startsWith("staff-reset-link:")), false,
    "aucun lien ne doit être généré avant validation du module users");

  const delegated = await call(h.router, "POST", "/staff/accounts/targetUser/reset-link", "usersAdmin");
  assert.equal(delegated.status, 200);
  assert.equal(delegated.headers["cache-control"], "no-store");
  assert.ok(h.reached.includes("staff-reset-link:usersAdmin:targetUser"));

  for (const targetId of ["targetAdmin", "targetSuper", "super"]) {
    const denied = await call(h.router, "POST", `/staff/accounts/${targetId}/reset-link`, "usersAdmin");
    assert.equal(denied.error?.status ?? denied.status, 403,
      "ADMIN ne doit pas générer de lien pour un compte de rang égal ou supérieur");
  }

  const superForAdmin = await call(h.router, "POST", "/staff/accounts/targetAdmin/reset-link", "super");
  assert.equal(superForAdmin.status, 200, "SUPERADMIN peut générer un lien pour un ADMIN");
  assert.ok(h.reached.includes("staff-reset-link:super:targetAdmin"));
  const superForSuper = await call(h.router, "POST", "/staff/accounts/targetSuper/reset-link", "super");
  assert.equal(superForSuper.error?.status ?? superForSuper.status, 403,
    "même SUPERADMIN ne peut pas générer un lien pour un rang égal");
});

test("HTTP P0 : le changement de rôle staff est réservé au SUPERADMIN", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", super: "SUPERADMIN" },
  });
  for (const userId of ["user", "moderator", "admin"]) {
    const denied = await call(h.router, "POST", "/staff/accounts/target-1/role", userId, { role: "MODERATOR" });
    assert.equal(denied.error?.status ?? denied.status, 403, userId + " ne doit pas modifier un rôle staff");
  }
  assert.equal(h.reached.some((entry) => entry.startsWith("staff-role:")), false,
    "aucune mutation de rôle ne doit atteindre le service pour un rôle non SUPERADMIN");

  const allowed = await call(h.router, "POST", "/staff/accounts/target-1/role", "super", { role: "MODERATOR" });
  assert.equal(allowed.status, 200);
  assert.ok(h.reached.includes("staff-role:super:target-1:MODERATOR"));
});


test("HTTP P0 : les actions de modération des avis exigent la permission moderation.review", async () => {
  const h = harness({
    roles: { user: "USER", moderator: "MODERATOR", admin: "ADMIN", super: "SUPERADMIN" },
  });
  const routes = [
    ["POST", "/staff/reviews/review-1/hide", "review-hide:"],
    ["POST", "/staff/reviews/review-1/dismiss-reports", "review-dismiss:"],
  ];
  for (const [method, path, marker] of routes) {
    const denied = await call(h.router, method, path, "user");
    assert.equal(denied.error?.status ?? denied.status, 403, "un compte USER ne doit pas modérer les avis");
    for (const userId of ["moderator", "admin", "super"]) {
      const allowed = await call(h.router, method, path, userId);
      assert.equal(allowed.status, 200, userId + " doit accéder à l'action de modération autorisée");
      assert.ok(h.reached.includes(marker + userId));
    }
  }
});

test("HTTP P0 : les décisions de campagnes sponsorisées exigent le module moderation et la permission métier", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      adminTrust: "ADMIN", adminModeration: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { adminTrust: ["trust"], adminModeration: ["moderation"] },
  });
  const routes = [
    ["POST", "/staff/sponsored-campaign-cases/case-1/review", "campaign-review:", { phase: "INITIAL" }],
    ["POST", "/staff/sponsored-campaign-cases/case-1/decision", "campaign-decision:", { action: "REJECTED", reason: "Motif de test suffisamment détaillé." }],
    ["POST", "/staff/sponsored-campaign-cases/case-1/appeal/decision", "campaign-appeal:", { action: "REJECTED", reason: "Motif de recours de test suffisamment détaillé." }],
    ["POST", "/staff/featured-requests/request-1/decision", "featured-decision:", { action: "REJECT", note: "Motif de test." }],
  ];
  for (const [method, path, marker, body] of routes) {
    for (const userId of ["user", "adminNoModule", "adminTrust"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " doit être refusé sur " + path);
    }
    for (const userId of ["moderator", "adminModeration", "super"]) {
      const allowed = await call(h.router, method, path, userId, body);
      assert.equal(allowed.status, 200, userId + " doit accéder à " + path);
      assert.ok(h.reached.some((entry) => entry.startsWith(marker + userId)));
    }
  }
});


test("HTTP P0 : les décisions des dossiers annonceur exigent agencies et trust.agency_badge pour approuver une agence", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      agenciesNoTrust: "ADMIN", agenciesTrust: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { agenciesNoTrust: ["agencies"], agenciesTrust: ["agencies"] },
    permissions: { agenciesTrust: ["trust.agency_badge"] },
  });
  const path = "/staff/advertiser-applications/app-1/decide";

  for (const userId of ["user", "moderator", "adminNoModule"]) {
    const out = await call(h.router, "POST", path, userId, { action: "REJECT", note: "Motif de test suffisamment détaillé." });
    assert.equal(out.error?.status ?? out.status, 403, userId + " doit être refusé sans le module agencies");
  }

  const reject = await call(h.router, "POST", path, "agenciesNoTrust", { action: "REJECT", note: "Motif de test suffisamment détaillé." });
  assert.equal(reject.status, 200, "l'ADMIN délégué à agencies peut traiter un refus");
  assert.ok(h.reached.includes("application-decision:agenciesNoTrust:app-1:REJECT"));

  const approveDenied = await call(h.router, "POST", path, "agenciesNoTrust", { action: "APPROVE" });
  assert.equal(approveDenied.error?.status ?? approveDenied.status, 403, "l'approbation d'une agence exige trust.agency_badge en plus de agencies");

  const approve = await call(h.router, "POST", path, "agenciesTrust", { action: "APPROVE" });
  assert.equal(approve.status, 200);
  assert.ok(h.reached.includes("application-decision:agenciesTrust:app-1:APPROVE"));

  const superApprove = await call(h.router, "POST", path, "super", { action: "APPROVE" });
  assert.equal(superApprove.status, 200);
  assert.ok(h.reached.includes("application-decision:super:app-1:APPROVE"));
});

test("HTTP P0 : les pièces et étapes Badge Étoile sont réservées aux ADMIN trust habilités ; décision, retrait et purge au SUPERADMIN", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      trustNoPermission: "ADMIN", trustReviewer: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { trustNoPermission: ["trust"], trustReviewer: ["trust"] },
    permissions: { trustReviewer: ["trust.agency_badge"] },
  });
  const reviewRoutes = [
    ["POST", "/staff/star-badge-requests/star-1/steps/1", { note: "Contrôle effectué." }, "badge-step:trustReviewer:star-1:1"],
    ["POST", "/staff/star-badge-requests/star-1/steps/1/undo", { note: "Correction nécessaire." }, "badge-step-undo:trustReviewer:star-1:1"],
    ["GET", "/staff/star-badge-requests/star-1/documents/doc-1", {}, "badge-document:trustReviewer:star-1:doc-1"],
  ];
  for (const [method, path, body] of reviewRoutes) {
    for (const userId of ["user", "moderator", "adminNoModule", "trustNoPermission"]) {
      const out = await call(h.router, method, path, userId, body);
      assert.equal(out.error?.status ?? out.status, 403, userId + " doit être refusé sur " + path);
    }
    for (const userId of ["trustReviewer", "super"]) {
      const out = await call(h.router, method, path, userId, body);
      assert.equal(out.status, 200, userId + " doit accéder à " + path);
      assert.ok(h.reached.some((entry) => entry.startsWith("badge-" + (path.includes("/documents/") ? "document" : path.endsWith("/undo") ? "step-undo" : "step") + ":" + userId)));
      if (path.includes("/documents/")) assert.equal(out.headers["cache-control"], "no-store");
    }
  }

  const ownerRoutes = [
    ["POST", "/staff/star-badge-requests/star-1/decision", { action: "REJECT", note: "Motif de retrait suffisamment détaillé." }, "badge-decision:"],
    ["POST", "/staff/star-badge-requests/star-1/revoke", { note: "Motif de retrait suffisamment détaillé." }, "badge-revoke:"],
    ["POST", "/staff/star-badge-sweep", {}, "badge-sweep:"],
  ];
  for (const [method, path, body, marker] of ownerRoutes) {
    for (const userId of ["user", "moderator", "adminNoModule", "trustNoPermission", "trustReviewer"]) {
      const out = await call(h.router, method, path, userId, body);
      assert.equal(out.error?.status ?? out.status, 403, userId + " doit être refusé sur " + path);
    }
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.status, 200, "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.some((entry) => entry.startsWith(marker + "super")));
  }
});


test("HTTP P0 : les demandes Premium exigent le module payments ; les décisions et étapes de remboursement sont SUPERADMIN-only", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      adminPayments: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { adminPayments: ["payments"] },
  });
  const reviewRoutes = [
    ["GET", "/staff/premium-requests", undefined, "premium:adminPayments"],
    ["POST", "/staff/premium-requests/premium-1/steps/1", { note: "Dossier étudié." }, "premium-step:adminPayments:premium-1:1"],
    ["POST", "/staff/premium-requests/premium-1/steps/1/undo", { note: "Correction de revue." }, "premium-step-undo:adminPayments:premium-1:1"],
  ];
  for (const [method, path, body] of reviewRoutes) {
    for (const userId of ["user", "moderator", "adminNoModule"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " doit être refusé sur " + path);
    }
    for (const userId of ["adminPayments", "super"]) {
      const allowed = await call(h.router, method, path, userId, body);
      assert.equal(allowed.error?.status ?? allowed.status, 200, userId + " doit accéder à " + path);
    }
  }
  for (const [method, path, body, marker] of [
    ["POST", "/staff/premium-refunds/refund-1/steps/1", { note: "Remboursement contrôlé." }, "premium-refund-step:super:refund-1:1"],
    ["POST", "/staff/premium-refunds/refund-1/steps/1/undo", { note: "Correction de contrôle." }, "premium-refund-step-undo:super:refund-1:1"],
    ["POST", "/staff/premium-requests/premium-1/decision", { action: "REJECT", note: "Motif de refus détaillé." }, "premium-decision:super:premium-1:REJECT"],
  ]) {
    for (const userId of ["user", "moderator", "adminNoModule", "adminPayments"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " ne doit pas accéder à " + path);
    }
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.error?.status ?? allowed.status, 200, "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.includes(marker));
  }
});

test("HTTP P0 : les exports du répertoire utilisateurs et du journal d'activité sont délégués, protégés et no-store", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", adminNoModule: "ADMIN",
      adminUsers: "ADMIN", adminActivityNoAudit: "ADMIN",
      adminActivityAudit: "ADMIN", super: "SUPERADMIN",
    },
    delegations: {
      adminUsers: ["users"],
      adminActivityNoAudit: ["activity"],
      adminActivityAudit: ["activity"],
    },
    permissions: { adminActivityAudit: ["audit.read"] },
  });
  const userExport = "/staff/owner/users/export.csv";
  for (const userId of ["user", "moderator", "adminNoModule"]) {
    const denied = await call(h.router, "GET", userExport, userId);
    assert.equal(denied.error?.status ?? denied.status, 403, userId + " ne doit pas exporter le répertoire utilisateurs");
  }
  for (const userId of ["adminUsers", "super"]) {
    const out = await call(h.router, "GET", userExport, userId);
    assert.equal(out.status, 200);
    assert.equal(out.headers["cache-control"], "no-store");
    assert.ok(h.reached.includes("users-export:" + userId));
  }

  for (const [path, marker] of [
    ["/staff/owner/activity/export.csv", "activity-export-csv:"],
    ["/staff/owner/activity/export.pdf", "activity-export-pdf:"],
  ]) {
    for (const userId of ["user", "moderator", "adminNoModule", "adminActivityNoAudit"]) {
      const denied = await call(h.router, "GET", path, userId);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " doit être refusé sur " + path);
    }
    for (const userId of ["adminActivityAudit", "super"]) {
      const out = await call(h.router, "GET", path, userId);
      assert.equal(out.status, 200);
      assert.equal(out.headers["cache-control"], "no-store");
      assert.ok(h.reached.includes(marker + userId));
    }
  }
});


test("HTTP P0 : la lecture des offres et toute modification tarifaire restent réservées au SUPERADMIN", async () => {
  const h = harness({
    roles: {
      user: "USER", moderator: "MODERATOR", admin: "ADMIN",
      adminPayments: "ADMIN", super: "SUPERADMIN",
    },
    delegations: { adminPayments: ["payments"] },
  });
  const routes = [
    ["GET", "/staff/offers", undefined, "offers-list:super"],
    ["GET", "/staff/owner/offers", undefined, "offers-list:super"],
    ["POST", "/staff/offers/offer-1", { priceXof: 5000, active: true }, "offer-set:super"],
    ["POST", "/staff/owner/offers", { code: "TEST", label: "Offre de test", days: 30, priceXof: 5000 }, "offer-create:super"],
    ["POST", "/staff/owner/offers/toggle", { code: "TEST" }, "offer-toggle:super"],
  ];
  for (const [method, path, body, marker] of routes) {
    for (const userId of ["user", "moderator", "admin", "adminPayments"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403, userId + " ne doit pas accéder à " + path);
    }
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.error?.status ?? allowed.status, method === "POST" && path === "/staff/owner/offers" ? 201 : 200);
    assert.ok(h.reached.includes(marker), "l'appel de service attendu doit être exécuté pour " + path);
  }
});


test("HTTP P0 : le rapprochement et le marquage d'un remboursement de paiement sont réservés au SUPERADMIN", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      adminNoModule: "ADMIN",
      adminPayments: "ADMIN",
      super: "SUPERADMIN",
    },
    delegations: { adminPayments: ["payments"] },
  });
  const routes = [
    ["GET", "/staff/payments/reconcile", undefined, "reconcile:"],
    ["POST", "/staff/payments/payment-1/refund", { reason: "Remboursement de test suffisamment justifié.", refundRef: "REF-TEST-1" }, "refund:"],
  ];
  for (const [method, path, body, marker] of routes) {
    for (const userId of ["user", "moderator", "adminNoModule", "adminPayments"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403,
        userId + " ne doit pas accéder à " + path + " ; la délégation payments ne confère pas payments.manage");
    }
    assert.equal(h.reached.some((entry) => entry.startsWith(marker)), false,
      "aucune opération de rapprochement/remboursement ne doit être appelée avant l'autorisation");
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.status, 200, "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.includes(marker + "super"), "le service doit être atteint pour SUPERADMIN");
  }
});


test("HTTP P0 : facturation des notifications et crédits manuels réservés au SUPERADMIN", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      adminNoModule: "ADMIN",
      adminPayments: "ADMIN",
      super: "SUPERADMIN",
    },
    delegations: { adminPayments: ["payments"] },
  });
  const routes = [
    ["GET", "/staff/notification-billing", undefined, "notification-overview:super", 200],
    ["POST", "/staff/notification-billing/reservations/reservation-1/reconcile",
      { sent: true, reason: "Confirmation fournisseur vérifiée." },
      "notification-reconcile:super:reservation-1", 200],
    ["PUT", "/staff/notification-billing/prices/SMS",
      { priceXof: 25, enabled: true }, "notification-price:super:SMS", 200],
    ["POST", "/staff/notification-wallet/user-1/credit",
      { amountXof: 500, reason: "Geste commercial validé." },
      "notification-credit:super:user-1", 201],
  ];
  for (const [method, path, body, marker, expectedStatus] of routes) {
    for (const userId of ["user", "moderator", "adminNoModule", "adminPayments"]) {
      const reachedBefore = h.reached.length;
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403,
        userId + " ne doit pas accéder à " + path + " ; ces opérations exigent SUPERADMIN");
      assert.equal(h.reached.length, reachedBefore,
        "le service ne doit pas être appelé après le refus de " + userId);
    }
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.status, expectedStatus, "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.includes(marker), "le service doit être atteint pour " + path);
  }
});


test("HTTP P0 : les commandes du Monetization Manager exigent economie.modules (SUPERADMIN seulement)", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      admin: "ADMIN",
      adminGranted: "ADMIN",
      adminPayments: "ADMIN",
      super: "SUPERADMIN",
    },
    permissions: { adminGranted: ["economie.modules"] },
    delegations: { adminPayments: ["payments"] },
  });
  const routes = [
    ["GET", "/staff/economy/monetization", undefined, "monetization-overview:super"],
    ["PUT", "/staff/economy/monetization/global", { enabled: false, confirm: false }, "monetization-global:super"],
    ["PUT", "/staff/economy/monetization/modules/SPONSORED", { enabled: false, confirm: false }, "monetization-module:super:SPONSORED"],
    ["PUT", "/staff/economy/monetization/modules/SPONSORED/categories/STANDARD",
      { enabled: false, confirm: false }, "monetization-category:super:SPONSORED:STANDARD"],
    ["PUT", "/staff/economy/monetization/modules/SPONSORED/countries/ML",
      { enabled: false, confirm: false }, "monetization-country:super:SPONSORED:ML"],
    ["POST", "/staff/economy/monetization/simulate",
      { userId: "target-user", module: "SPONSORED", country: "ML" }, "monetization-simulate:super"],
  ];
  for (const [method, path, body, marker] of routes) {
    for (const userId of ["user", "moderator", "admin", "adminGranted", "adminPayments"]) {
      const reachedBefore = h.reached.length;
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403,
        userId + " ne doit pas accéder à " + path + " ; economie.modules est SUPERADMIN-only et non délégable");
      assert.equal(h.reached.length, reachedBefore,
        "le service de monétisation ne doit pas être appelé après refus");
    }
    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.error?.status ?? allowed.status, 200,
      "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.includes(marker), "le service doit être atteint pour " + path);
  }
});


test("HTTP P0 : toutes les routes du Centre des activations sont réservées au SUPERADMIN", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      admin: "ADMIN",
      super: "SUPERADMIN",
    },
  });
  const routes = [
    ["GET", "/staff/owner/activations", undefined, "activations-overview:super"],
    ["PUT", "/staff/owner/activations/comments", { enabled: false, expected: true, reason: "Contrôle HTTP" },
      "activations-set:super:comments:false"],
    ["POST", "/staff/owner/activations/comments/verify", {}, "activations-verify:super:comments"],
    ["GET", "/staff/owner/activations/comments/guide", undefined, "activations-guide:super:comments"],
    ["POST", "/staff/owner/activations/comments/activate", { confirm: true, reason: "Contrôle HTTP" },
      "activations-activate:super:comments:true"],
  ];
  for (const [method, path, body, marker] of routes) {
    const before = h.reached.length;
    const anonymous = await call(h.router, method, path, undefined, body);
    assert.equal(anonymous.error?.status ?? anonymous.status, 401,
      "une requête anonyme doit être refusée sur " + path);
    assert.equal(h.reached.length, before, "aucune opération privilégiée ne doit être exécutée sans session");

    for (const userId of ["user", "moderator", "admin"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403,
        userId + " doit être refusé sur " + path + " ; le Centre des activations est SUPERADMIN-only");
      assert.equal(h.reached.length, before,
        "aucune opération privilégiée ne doit être exécutée après le refus de " + userId);
    }

    const allowed = await call(h.router, method, path, "super", body);
    assert.equal(allowed.error?.status ?? allowed.status, 200,
      "SUPERADMIN doit accéder à " + path);
    assert.ok(h.reached.includes(marker), "l'opération attendue doit être atteinte pour " + path);
  }
});


test("HTTP P0 : la modération Découvrir exige le module moderation et une session d'équipe", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      adminNoModule: "ADMIN",
      adminOtherModule: "ADMIN",
      adminModeration: "ADMIN",
      super: "SUPERADMIN",
    },
    delegations: {
      adminOtherModule: ["trust"],
      adminModeration: ["moderation"],
    },
  });
  const routes = [
    ["GET", "/staff/discover/reports", undefined, "discover-reported:"],
    ["POST", "/staff/discover/publication-1/hide", { reason: "Publication non conforme." }, "discover-hide:"],
    ["POST", "/staff/discover/publication-1/dismiss", {}, "discover-dismiss:"],
    ["POST", "/staff/discover/publication-1/restore", {}, "discover-restore:"],
  ];
  for (const [method, path, body, marker] of routes) {
    const before = h.reached.length;
    const anonymous = await call(h.router, method, path, undefined, body);
    assert.equal(anonymous.error?.status ?? anonymous.status, 401,
      "une requête anonyme doit être refusée sur " + path);
    assert.equal(h.reached.length, before,
      "aucun service Découvrir ne doit être atteint sans session");

    for (const userId of ["user", "adminNoModule", "adminOtherModule"]) {
      const denied = await call(h.router, method, path, userId, body);
      assert.equal(denied.error?.status ?? denied.status, 403,
        userId + " doit être refusé sur " + path + " sans le module moderation");
      assert.equal(h.reached.length, before,
        "le service Découvrir ne doit pas être appelé après refus de " + userId);
    }

    for (const userId of ["moderator", "adminModeration", "super"]) {
      const allowed = await call(h.router, method, path, userId, body);
      assert.equal(allowed.error?.status ?? allowed.status, 200,
        userId + " doit accéder à " + path + " dans son périmètre moderation");
      assert.ok(h.reached.some((entry) => entry.startsWith(marker + userId)),
        "le service attendu doit être atteint pour " + userId);
    }
  }
});


test("HTTP P0 : la lecture de la localisation exacte d'une annonce est réservée au personnel", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      admin: "ADMIN",
      super: "SUPERADMIN",
    },
  });
  const path = "/staff/listings/listing-geo-1/geo";
  const before = h.reached.length;

  const anonymous = await call(h.router, "GET", path, undefined);
  assert.equal(anonymous.error?.status ?? anonymous.status, 401,
    "une requête anonyme doit être refusée");
  assert.equal(h.reached.length, before,
    "le service de géolocalisation ne doit pas être atteint sans session");

  const denied = await call(h.router, "GET", path, "user");
  assert.equal(denied.error?.status ?? denied.status, 403,
    "un compte USER ne doit pas lire la localisation exacte du bien");
  assert.equal(h.reached.length, before,
    "le service de géolocalisation ne doit pas être atteint après refus");

  for (const userId of ["moderator", "admin", "super"]) {
    const allowed = await call(h.router, "GET", path, userId);
    assert.equal(allowed.error?.status ?? allowed.status, 200,
      userId + " doit pouvoir consulter la localisation dans le cadre de ses fonctions");
    assert.ok(h.reached.includes("geo-staff:" + userId + ":listing-geo-1"),
      "le service de lecture staff doit être atteint pour " + userId);
  }

  const writeAttempt = await call(h.router, "POST", path, "super", { point: { lat: 0, lng: 0 } });
  assert.equal(writeAttempt.error?.status ?? writeAttempt.status, 404,
    "aucune route HTTP staff ne doit permettre de modifier la localisation");
  assert.equal(h.reached.filter((entry) => entry.startsWith("geo-staff:")).length, 3,
    "la tentative POST ne doit pas atteindre le service de lecture");
});


test("HTTP P0 : le pied de page staff exige contenu.gerer en lecture comme en écriture", async () => {
  const h = harness({
    roles: {
      user: "USER",
      moderator: "MODERATOR",
      adminNoPermission: "ADMIN",
      adminContent: "ADMIN",
      super: "SUPERADMIN",
    },
    permissions: {
      adminContent: ["contenu.gerer"],
    },
  });
  const deniedActors = ["user", "moderator", "adminNoPermission"];
  const payload = {
    intro: "Pied de page autorisé",
    copyright: "IKA SÔ",
    columns: [],
  };

  for (const method of ["GET", "PUT"]) {
    const anonymous = await call(h.router, method, "/staff/site-footer", undefined, payload);
    assert.equal(anonymous.error?.status ?? anonymous.status, 401,
      "une requête anonyme doit être refusée sur le pied de page staff");
  }

  for (const userId of deniedActors) {
    const before = h.reached.length;
    const read = await call(h.router, "GET", "/staff/site-footer", userId);
    assert.equal(read.error?.status ?? read.status, 403,
      userId + " ne doit pas lire le pied de page sans contenu.gerer");
    assert.equal(h.reached.length, before,
      "la lecture ne doit pas atteindre le service après un refus");

    const write = await call(h.router, "PUT", "/staff/site-footer", userId, payload);
    assert.equal(write.error?.status ?? write.status, 403,
      userId + " ne doit pas modifier le pied de page sans contenu.gerer");
    assert.equal(h.reached.length, before,
      "l'écriture ne doit pas atteindre le service après un refus");
  }

  for (const userId of ["adminContent", "super"]) {
    const read = await call(h.router, "GET", "/staff/site-footer", userId);
    assert.equal(read.error?.status ?? read.status, 200,
      userId + " doit lire le pied de page avec le droit attendu");
    assert.ok(h.reached.includes("site-footer-read"));

    const write = await call(h.router, "PUT", "/staff/site-footer", userId, payload);
    assert.equal(write.error?.status ?? write.status, 200,
      userId + " doit modifier le pied de page avec le droit attendu");
    assert.ok(h.reached.includes("site-footer-save:" + userId));
    assert.deepEqual(write.body, payload);
  }
});
