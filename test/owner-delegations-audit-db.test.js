// TASK-025 : traçabilité PostgreSQL des délégations Owner.
// Ignoré sans DATABASE_URL_TEST ; refuse toute base dont le nom ne contient pas « test ».
import test from "node:test";
import assert from "node:assert/strict";
import { createOwnerDelegations } from "../server/services/owner-delegations.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";

test("délégation Owner : attribution et retrait sont tracés atomiquement dans ika_audit", { skip }, async () => {
  const databaseName = new URL(url).pathname.replace(/^\//, "");
  assert.match(databaseName, /test/i, `Base « ${databaseName} » refusée : DATABASE_URL_TEST doit viser une base de test.`);

  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const db = createDb(url);
  await migrate(db, () => {});

  const tag = `ownerdeleg${Date.now()}`;
  const actorId = `${tag}-actor`;
  const targetId = `${tag}-target`;
  const email = (id) => `${id}@test.invalid`;
  let failAudit = false;

  const accounts = {
    async requireStaff(userId, minimum) {
      assert.equal(userId, actorId);
      assert.equal(minimum, "SUPERADMIN");
      return { user_id: actorId, staff_role: "SUPERADMIN" };
    },
    async audit(userId, action, listingId, note, tx) {
      if (failAudit) throw new Error("audit indisponible");
      await tx.query(
        "insert into ika_audit (id, actor_id, action, listing_id, note) values ($1, $2, $3, $4, $5)",
        [`${tag}-${action}`, userId, action, listingId, note],
      );
    },
  };

  try {
    await db.query(
      "insert into ika_users (id, email, name, password_hash) values ($1, $2, $3, 'x'), ($4, $5, $6, 'x')",
      [actorId, email(actorId), "Superadmin test", targetId, email(targetId), "Admin test"],
    );
    const service = createOwnerDelegations({ db, accounts });

    await service.grant(actorId, targetId, "moderation");
    const grantAudit = await db.query(
      "select action, note from ika_audit where actor_id = $1 and action = 'OWNER_DELEGATION_GRANT'",
      [actorId],
    );
    assert.equal(grantAudit.length, 1);
    assert.equal(grantAudit[0].note, `moderation ${targetId}`);

    await service.revoke(actorId, targetId, "moderation");
    const remaining = await db.query(
      "select user_id from ika_owner_delegations where user_id = $1 and module = 'moderation'",
      [targetId],
    );
    assert.equal(remaining.length, 0);
    const actions = await db.query(
      "select action from ika_audit where actor_id = $1 and action like 'OWNER_DELEGATION_%' order by action",
      [actorId],
    );
    assert.deepEqual(actions.map((row) => row.action), ["OWNER_DELEGATION_GRANT", "OWNER_DELEGATION_REVOKE"]);

    // Si l'écriture d'audit échoue, l'attribution doit être annulée avec la transaction.
    failAudit = true;
    await assert.rejects(service.grant(actorId, targetId, "payments"), /audit indisponible/);
    const rolledBack = await db.query(
      "select user_id from ika_owner_delegations where user_id = $1 and module = 'payments'",
      [targetId],
    );
    assert.equal(rolledBack.length, 0);
  } finally {
    await db.query("delete from ika_audit where actor_id = $1", [actorId]);
    await db.query("delete from ika_owner_delegations where user_id = $1", [targetId]);
    await db.query("delete from ika_users where id = any($1)", [[actorId, targetId]]);
    await db.close();
  }
});
