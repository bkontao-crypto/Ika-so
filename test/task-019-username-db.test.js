// TASK-019 : inscription sans e-mail et connexion par identifiant / e-mail / téléphone vérifié.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";
const outcome = async (p) => { try { return { ok: true, value: await p }; } catch (e) { return { ok: false, status: e.status, message: e.message }; } };

test("TASK-019 : compte sans e-mail, @identifiant, e-mail et téléphone SMS vérifié", { skip }, async () => {
  const dbName = new URL(url).pathname.slice(1);
  assert.match(dbName, /test/i, "la base doit avoir « test » dans son nom");
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createAccounts } = await import("../server/services/accounts.js");
  const db = createDb(url);
  await migrate(db, () => {});
  const accounts = createAccounts({ db, config: {} });
  const tag = `u19${Date.now()}`.slice(0, 20);
  const email = `${tag}@test.invalid`;
  const phone = `+2237${String(Date.now()).slice(-7)}`;
  const userIds = [];
  try {
    const created = await accounts.register({ name: "Compte Identifiant", username: tag, password: "motdepasse1", acceptTerms: true, dataConsent: "essential" });
    const userId = created.user.id;
    userIds.push(userId);
    assert.equal(created.user.email, null);
    assert.equal(created.user.username, tag);
    assert.ok(created.token);
    const individualProfile = (await db.query("select account_kind, marketplace_role from ika_profiles where user_id = $1", [userId]))[0];
    assert.deepEqual(individualProfile, { account_kind: "INDIVIDUAL", marketplace_role: "BUYER" });

    const professional = await accounts.register({ name: "Professionnel Test", username: `${tag}p`.slice(0, 24), password: "motdepasse1", acceptTerms: true, accountKind: "PROFESSIONAL", marketplaceRole: "BROKER" });
    userIds.push(professional.user.id);
    const professionalProfile = (await db.query("select account_kind, marketplace_role from ika_profiles where user_id = $1", [professional.user.id]))[0];
    assert.deepEqual(professionalProfile, { account_kind: "PROFESSIONAL", marketplace_role: "BROKER" });

    const invalidRole = await outcome(accounts.register({ name: "Type incohérent", username: `${tag}x`.slice(0, 24), password: "motdepasse1", acceptTerms: true, accountKind: "INDIVIDUAL", marketplaceRole: "AGENCY" }));
    assert.equal(invalidRole.ok, false);
    assert.equal(invalidRole.status, 400);

    assert.equal((await accounts.login({ identifier: `@${tag}`, password: "motdepasse1" })).user.id, userId);
    const unverified = await outcome(accounts.login({ identifier: phone, password: "motdepasse1" }));
    assert.equal(unverified.ok, false);
    assert.equal(unverified.status, 401);

    await db.query("update ika_users set email = $2 where id = $1", [userId, email]);
    assert.equal((await accounts.login({ identifier: email, password: "motdepasse1" })).user.id, userId);

    await db.query("update ika_profiles set phone = $2, phone_verified_at = now(), phone_channel = 'SMS' where user_id = $1", [userId, phone]);
    assert.equal((await accounts.login({ identifier: phone, password: "motdepasse1" })).user.id, userId);

    const duplicate = await outcome(accounts.register({ name: "Doublon", username: tag, password: "motdepasse1", acceptTerms: true }));
    assert.equal(duplicate.ok, false);
    assert.equal(duplicate.status, 409);

    const bad = await outcome(accounts.login({ identifier: `@${tag}`, password: "mauvais-mot-de-passe" }));
    assert.equal(bad.status, 401);
  } finally {
    for (const userId of userIds) await db.query("delete from ika_users where id = $1", [userId]).catch(() => undefined);
    await db.close();
  }
});
