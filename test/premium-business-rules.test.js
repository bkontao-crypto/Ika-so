import test from "node:test";
import assert from "node:assert/strict";
import { createPayments } from "../server/services/payments.js";
import { createAdvertiserCenter } from "../server/services/advertiser-center.js";

function accountStub() {
  const audits = [];
  return {
    audits,
    requirePermission: async () => {},
    audit: async (...args) => audits.push(args),
  };
}

test("CinetPay : seuls les prix multiples de 5 FCFA sont acceptés", async () => {
  const accounts = accountStub();
  const db = {
    query: async (sql) => /update ika_offers/.test(sql) ? [{ code: "PREMIUM_30" }] : [],
    transaction: async (fn) => fn({ query: async (sql) => /update ika_offers/.test(sql) ? [{ code: "PREMIUM_30" }] : [] }),
  };
  const cinetpay = createPayments({ db }, accounts, { name: "cinetpay" });
  const paydunya = createPayments({ db }, accounts, { name: "paydunya" });
  await assert.rejects(cinetpay.setOffer("admin", "PREMIUM_30", { priceXof: 4999, active: true }), /multiples de 5/);
  assert.deepEqual(await cinetpay.setOffer("admin", "PREMIUM_30", { priceXof: 5000, active: true }), { ok: true });
  assert.deepEqual(await paydunya.setOffer("admin", "PREMIUM_30", { priceXof: 4999, active: true }), { ok: true });
});

test("dossier Premium refusé : le paiement est rapproché, les jours sont retirés et l'audit est tracé", async () => {
  const accounts = accountStub();
  const statements = [];
  const payment = {
    id: "pay-premium-1", user_id: "user-1", listing_id: null, kind: "PREMIUM",
    status: "PAID", applied_at: new Date("2026-11-20T10:00:00Z"), days: 30,
  };
  const q = async (sql, params = []) => {
    statements.push({ sql, params });
    if (/select \* from ika_payments where user_id/.test(sql)) return [payment];
    return [];
  };
  const payments = createPayments({ db: { query: q } }, accounts, null);
  const out = await payments.refundForRejectedPremium({ query: q }, {
    userId: "user-1", requestCreatedAt: new Date("2026-11-21T10:00:00Z"), by: "staff-1",
  });
  assert.deepEqual(out, { refunded: true, paymentId: "pay-premium-1" });
  assert.ok(statements.some((x) => /set status = 'REFUNDED'/.test(x.sql)));
  const expiry = statements.find((x) => /update ika_profiles set premium_until = case/.test(x.sql));
  assert.deepEqual(expiry.params, ["user-1", "30"]);
  assert.ok(statements.some((x) => /delete from ika_premium_grants where payment_id/.test(x.sql)));
  assert.equal(accounts.audits.length, 1);
  assert.equal(accounts.audits[0][1], "PAYMENT_REFUND");
});

test("exception téléphone : la demande et le paiement peuvent être autorisés sans ouvrir le centre", async () => {
  const db = {
    query: async () => [{
      staff_role: "USER", premium_until: null, phone_verified_at: null, phone_channel: null,
      agency_verified_at: null, agency_name: null, full_name: "Compte test", display_role: "Propriétaire direct",
      account_status: "ACTIVE", agency_application_approved: false, title_checked: 0,
    }],
  };
  const rules = {
    official: async () => ({ phoneConfirmedForPremium: true, certificationGroups: [["PHONE_VERIFIED"]] }),
    activeKeys: async () => new Set(["phone"]),
    acquired: async () => false,
  };
  const center = createAdvertiserCenter({ db, accounts: {}, ruleExceptions: rules });
  const access = await center.access("user-1");
  assert.equal(access.phoneVerified, false);
  assert.equal(access.phoneRequiredForPremium, false);
  assert.equal(access.eligible, false);
});

test("sans exception téléphone, la règle officielle reste obligatoire ; le Superadmin est dispensé", async () => {
  const profile = (staff_role = "USER") => ({
    staff_role, premium_until: null, phone_verified_at: null, phone_channel: null,
    agency_verified_at: null, agency_name: null, full_name: "Compte test", display_role: "Propriétaire direct",
    account_status: "ACTIVE", agency_application_approved: false, title_checked: 0,
  });
  const rules = {
    official: async () => ({ phoneConfirmedForPremium: true, certificationGroups: [["PHONE_VERIFIED"]] }),
    activeKeys: async () => new Set(),
    acquired: async () => false,
  };
  const user = await createAdvertiserCenter({ db: { query: async () => [profile()] }, accounts: {}, ruleExceptions: rules }).access("user-1");
  const admin = await createAdvertiserCenter({ db: { query: async () => [profile("SUPERADMIN")] }, accounts: {}, ruleExceptions: rules }).access("admin-1");
  assert.equal(user.phoneRequiredForPremium, true);
  assert.equal(admin.phoneRequiredForPremium, false);
});
