// TASK-025 : prouve le rollback PostgreSQL réel des octrois/retraits si leur audit échoue.
import test from "node:test";
import assert from "node:assert/strict";
import { ownDatabase } from "./helpers/pg-app.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";

test("permissions individuelles : l'échec de l'audit annule l'octroi et le retrait", { skip }, async () => {
  const name = new URL(url).pathname.replace(/^\//, "");
  assert.match(name, /test/i, `Base « ${name} » refusée : DATABASE_URL_TEST doit contenir « test ».`);

  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { createAccounts } = await import("../server/services/accounts.js");
  const { createPermissionGrants } = await import("../server/services/permission-grants.js");
  const db = createDb(await ownDatabase());
  await migrate(db, () => {});

  const tag = `tgrantrollback${Date.now()}`;
  const actorId = `${tag}-boss`;
  const targetId = `${tag}-mod`;
  const functionName = `${tag}_fail_audit`;
  const triggerName = `${tag}_audit_trigger`;
  let triggerInstalled = false;

  const query = db.query.bind(db);
  const accountDb = {
    query: async (sql, params = []) => {
      const rows = await query(sql, params);
      if (sql.includes("select * from ika_profiles") && params[0] === actorId) {
        return rows.map((row) => ({ ...row, superadmin_slot: "PRINCIPAL" }));
      }
      return rows;
    },
    transaction: db.transaction.bind(db),
  };
  const accounts = createAccounts({ db: accountDb, config: {} });
  const grants = createPermissionGrants({ db, accounts });

  const installFailure = async () => {
    await db.query(`create or replace function ${functionName}() returns trigger language plpgsql as $$ begin raise exception 'TASK-025 forced audit failure'; end $$`);
    await db.query(
      `create trigger ${triggerName} before insert on ika_audit
       for each row when (new.actor_id = '${actorId}' and new.action in ('PERMISSION_GRANT', 'PERMISSION_REVOKE'))
       execute function ${functionName}()`,
    );
    triggerInstalled = true;
  };
  const removeFailure = async () => {
    if (!triggerInstalled) return;
    await db.query(`drop trigger if exists ${triggerName} on ika_audit`);
    triggerInstalled = false;
  };
  const permissionCount = async () => (await db.query(
    "select count(*)::int as n from ika_user_permissions where user_id = $1 and permission_code = 'trust.blacklist'",
    [targetId],
  ))[0].n;
  const auditCount = async () => (await db.query(
    "select count(*)::int as n from ika_audit where actor_id = $1 and action in ('PERMISSION_GRANT', 'PERMISSION_REVOKE')",
    [actorId],
  ))[0].n;

  try {
    await db.query(
      "insert into ika_users (id, email, name, password_hash) values ($1, $2, $3, 'x'), ($4, $5, $6, 'x')",
      [actorId, `${actorId}@test.invalid`, "Superadmin test", targetId, `${targetId}@test.invalid`, "Modérateur test"],
    );
    await db.query(
      "insert into ika_profiles (user_id, staff_role, superadmin_slot) values ($1, 'SUPERADMIN', 'PRINCIPAL'), ($2, 'MODERATOR', null)",
      [actorId, targetId],
    );

    await installFailure();
    await assert.rejects(
      grants.grant(actorId, { userId: targetId, permission: "trust.blacklist", reason: "Test rollback octroi" }),
      /TASK-025 forced audit failure/,
    );
    assert.equal(await permissionCount(), 0, "l'octroi doit être annulé avec l'audit en échec");
    assert.equal(await auditCount(), 0, "aucune trace d'octroi ne doit subsister");

    await removeFailure();
    await grants.grant(actorId, { userId: targetId, permission: "trust.blacklist", reason: "Octroi avant test retrait" });
    assert.equal(await permissionCount(), 1);
    assert.equal(await auditCount(), 1);

    await installFailure();
    await assert.rejects(
      grants.revoke(actorId, { userId: targetId, permission: "trust.blacklist" }),
      /TASK-025 forced audit failure/,
    );
    assert.equal(await permissionCount(), 1, "le retrait doit être annulé avec l'audit en échec");
    assert.equal(await auditCount(), 1, "aucune trace de retrait ne doit subsister");

    await removeFailure();
    await grants.revoke(actorId, { userId: targetId, permission: "trust.blacklist" });
    assert.equal(await permissionCount(), 0);
    assert.equal(await auditCount(), 2);
  } finally {
    await removeFailure();
    await db.query(`drop function if exists ${functionName}()`);
    await db.query("delete from ika_audit where actor_id = $1", [actorId]);
    await db.query("delete from ika_users where id = any($1)", [[actorId, targetId]]);
    await db.close();
  }
});
