// TASK-025 : vérification réelle des garde-fous append-only du journal E09.
// Exécuté uniquement avec DATABASE_URL_TEST (base jetable dont le nom contient « test »).
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL append-only ignoré.";

function guard() {
  const name = new URL(url).pathname.replace(/^\\//, "");
  assert.match(name, /test/i, `Base « ${name} » refusée : DATABASE_URL_TEST doit viser une base dont le nom contient « test ».`);
}

test("PostgreSQL : ika_moderation_audit accepte INSERT et refuse UPDATE, DELETE et TRUNCATE", { skip }, async () => {
  guard();
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const db = createDb(url);
  const userId = `audit-append-only-${randomUUID()}`;
  const auditId = `audit-append-only-${randomUUID()}`;
  const rollbackMarker = new Error("ROLLBACK_TEST_FIXTURE");
  try {
    await migrate(db, () => {});
    try {
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_users (id, email, name, password_hash) values ($1, $2, $3, $4)",
          [userId, `${userId}@example.test`, "Audit append-only test", "not-a-real-password-hash"],
        );
        await tx.query(
          "insert into ika_moderation_audit (id, actor_id, action, target_type, target_id, details) values ($1, $2, $3, $4, $5, $6::jsonb)",
          [auditId, userId, "TEST_APPEND_ONLY", "TEST", "target-1", JSON.stringify({ fixture: true })],
        );

        await tx.query("savepoint before_update");
        await assert.rejects(
          tx.query("update ika_moderation_audit set action = 'ALTERED' where id = $1", [auditId]),
          /ika_moderation_audit est en ajout seul/,
        );
        await tx.query("rollback to savepoint before_update");

        await tx.query("savepoint before_delete");
        await assert.rejects(
          tx.query("delete from ika_moderation_audit where id = $1", [auditId]),
          /ika_moderation_audit est en ajout seul/,
        );
        await tx.query("rollback to savepoint before_delete");

        await tx.query("savepoint before_truncate");
        await assert.rejects(
          tx.query("truncate table ika_moderation_audit"),
          /ika_moderation_audit est en ajout seul/,
        );
        await tx.query("rollback to savepoint before_truncate");

        const rows = await tx.query("select action, details from ika_moderation_audit where id = $1", [auditId]);
        assert.equal(rows.length, 1, "la ligne initiale doit rester intacte");
        assert.equal(rows[0].action, "TEST_APPEND_ONLY");
        assert.deepEqual(rows[0].details, { fixture: true });
        throw rollbackMarker;
      });
    } catch (error) {
      if (error !== rollbackMarker) throw error;
    }
  } finally {
    await db.close();
  }
});
