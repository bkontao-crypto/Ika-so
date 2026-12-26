import test from "node:test";
import assert from "node:assert/strict";
import { registerEconomyActivators } from "../server/services/economy-activators.js";

function setup(profile) {
  const activators = {};
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select p\.account_status/.test(sql)) return profile ? [profile] : [];
    if (/insert into ika_advertiser_profiles/.test(sql)) return [{ partner_boost_until: new Date("2027-01-02T00:00:00Z") }];
    return [];
  };
  const orders = { registerActivator: (module, activator) => { activators[module] = activator; } };
  registerEconomyActivators({ orders, payments: {} });
  return { activator: activators.SPONSORED, calls, query, tx: { query } };
}

const certifiedAgency = {
  account_status: "ACTIVE",
  agency_verified_at: new Date("2026-12-01T00:00:00Z"),
  agency_application_approved: true,
  title_checked: 0,
};

test("la formule partenaire accepte uniquement le profil actif et certifié de son propriétaire", async () => {
  const { activator } = setup(certifiedAgency);
  await activator.validate({ query: async () => [certifiedAgency] }, "u1",
    { type: "professional", id: "u1" }, { code: "PARTNER_BOOST_7D", durationDays: 7 });
  await assert.rejects(
    activator.validate({ query: async () => [certifiedAgency] }, "u1",
      { type: "professional", id: "u2" }, { code: "PARTNER_BOOST_7D", durationDays: 7 }),
    /votre propre profil professionnel/i,
  );
});

test("un compte non certifié ou inactif ne peut ni acheter ni activer le boost partenaire", async () => {
  for (const profile of [
    { ...certifiedAgency, account_status: "SUSPENDED" },
    { ...certifiedAgency, agency_verified_at: null, agency_application_approved: false, title_checked: 0 },
  ]) {
    const { activator } = setup(profile);
    await assert.rejects(
      activator.validate({ query: async () => [profile] }, "u1",
        { type: "professional", id: "u1" }, { code: "PARTNER_BOOST_7D", durationDays: 7 }),
      /actifs et certifiés/i,
    );
  }
});

test("le paiement confirmé ajoute les jours à l'échéance du profil et le remboursement les retire", async () => {
  const { activator, tx, calls } = setup(certifiedAgency);
  const result = await activator.activate(tx, {
    user_id: "u1", target_type: "professional", target_id: "u1",
  }, [{ product_code: "PARTNER_BOOST_7D", duration_days: 7, quantity: 1 }]);
  assert.equal(result.expiresAt.toISOString(), "2027-01-02T00:00:00.000Z");
  assert.ok(calls.some(({ sql }) => /greatest\(coalesce\(ika_advertiser_profiles\.partner_boost_until/.test(sql)));

  await activator.deactivate(tx, { user_id: "u1" }, [
    { product_code: "PARTNER_BOOST_7D", duration_days: 7, quantity: 1 },
  ]);
  assert.ok(calls.some(({ sql }) => /partner_boost_until = case/.test(sql)));
});
