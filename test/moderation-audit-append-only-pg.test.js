// TASK-025 : protection append-only du journal E09 sur PostgreSQL réel.
import test from "node:test";
import assert from "node:assert/strict";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";

function guard() {
  const name = new URL(url).pathname.replace(/^\//, "");
  assert.match(name, /test/i, `Base « ${name} » refusée : DATABASE_URL_TEST doit viser une base dont le nom contient « test ».`);
}

test("PostgreSQL E09 : INSERT permis, UPDATE/DELETE/TRUNCATE refusés", { skip }, async () => {
  guard();
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const db = createDb(url);
  try {
    await migrate(db, () => {});

    const applied = await db.query("select 1 from _migrations where name = $1", ["121_moderation_audit_append_only.sql"]);
    assert.equal(applied.length, 1, "la migration 121 doit être enregistrée");

    const triggers = await db.query(
      `select tgname, pg_get_triggerdef(oid) as definition
         from pg_trigger
        where tgrelid = 'ika_moderation_audit'::regclass
          and not tgisinternal
        order by tgname`,
    );
    assert.deepEqual(triggers.map((row) => row.tgname), [
      "ika_moderation_audit_no_change",
      "ika_moderation_audit_no_truncate",
    ]);
    assert.match(triggers[0].definition + triggers[1].definition, /ika_moderation_audit_guard/);

    // La fonction réelle est testée sur une table temporaire afin de ne dépendre
    // d'aucun compte métier ni d'aucune donnée préexistante dans la base CI.
    await db.transaction(async (tx) => {
      await tx.query("create temporary table moderation_audit_probe (id integer primary key, value text)");
      await tx.query(`create trigger probe_no_change before update or delete on moderation_audit_probe
        for each row execute function ika_moderation_audit_guard()`);
      await tx.query(`create trigger probe_no_truncate before truncate on moderation_audit_probe
        for each statement execute function ika_moderation_audit_guard()`);

      await tx.query("insert into moderation_audit_probe (id, value) values (1, 'insert autorisé')");
      await tx.query("savepoint before_update");
      await assert.rejects(
        () => tx.query("update moderation_audit_probe set value = 'modifié' where id = 1"),
        /ajout seul/,
      );
      await tx.query("rollback to savepoint before_update");

      await tx.query("savepoint before_delete");
      await assert.rejects(
        () => tx.query("delete from moderation_audit_probe where id = 1"),
        /ajout seul/,
      );
      await tx.query("rollback to savepoint before_delete");

      await tx.query("savepoint before_truncate");
      await assert.rejects(
        () => tx.query("truncate moderation_audit_probe"),
        /ajout seul/,
      );
      await tx.query("rollback to savepoint before_truncate");

      const rows = await tx.query("select id, value from moderation_audit_probe");
      assert.deepEqual(rows, [{ id: 1, value: "insert autorisé" }]);
    });
  } finally {
    await db.close();
  }
});
