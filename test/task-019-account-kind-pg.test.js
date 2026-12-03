// TASK-019 : persistance PostgreSQL du type de compte et du rôle métier, sans effet sur les permissions staff.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";

test("TASK-019 : persistance des identités Particulier/Professionnel et de leurs rôles", { skip }, async () => {
  const dbName = new URL(url).pathname.slice(1);
  assert.match(dbName, /test/i, "la base doit avoir « test » dans son nom");
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createAccounts } = await import("../server/services/accounts.js");
  const db = createDb(url);
  await migrate(db, () => {});
  const accounts = createAccounts({ db, config: {} });
  const suffix = String(Date.now());
  const users = [];
  try {
    for (const [kind, role] of [["INDIVIDUAL", "TENANT"], ["PROFESSIONAL", "AGENT"], ["PROFESSIONAL", "BROKER"], ["PROFESSIONAL", "AGENCY"]]) {
      const username = `k${suffix.slice(-10)}${role.toLowerCase().slice(0, 3)}`;
      const created = await accounts.register({
        name: "Compte test",
        username,
        password: "motdepasse1",
        acceptTerms: true,
        accountKind: kind,
        marketplaceRole: role,
      });
      users.push(created.user.id);
      const [profile] = await db.query(
        "select account_kind, marketplace_role, account_type, staff_role from ika_profiles where user_id = $1",
        [created.user.id],
      );
      assert.equal(profile.account_kind, kind);
      assert.equal(profile.marketplace_role, role);
      assert.equal(profile.account_type, "CLIENT", "la déclaration ne confère pas le statut annonceur validé");
      assert.equal(profile.staff_role, "USER", "la déclaration ne confère aucun rôle de sécurité");
    }

    await assert.rejects(
      () => accounts.register({
        name: "Rôle incohérent",
        username: `bad${suffix.slice(-8)}`,
        password: "motdepasse1",
        acceptTerms: true,
        accountKind: "INDIVIDUAL",
        marketplaceRole: "AGENCY",
      }),
      (error) => error.status === 400,
    );
  } finally {
    for (const userId of users) await db.query("delete from ika_users where id = $1", [userId]).catch(() => undefined);
    await db.close();
  }
});
