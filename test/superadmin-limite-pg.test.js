// Migration 138 : la base refuse tout Superadmin sans emplacement, donc un troisième.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

test("Superadmin : la base refuse un troisième compte, même en écriture directe", { skip }, async (t) => {
  const { db } = await pgSetup(t, { startServer: false });
  const tag = `lim${Date.now()}`;
  const ids = ["a", "b", "c"].map((x) => `${tag}${x}`);
  for (const id of ids) {
    await db.query("insert into ika_users (id, email, name, password_hash) values ($1, $2, 'Essai', 'x')", [id, `${id}@test.invalid`]);
    await db.query("insert into ika_profiles (user_id) values ($1)", [id]);
  }
  const promote = (id, slot) =>
    db.query("update ika_profiles set staff_role = 'SUPERADMIN', superadmin_slot = $2 where user_id = $1", [id, slot]);
  const before = await db.query("select user_id, superadmin_slot from ika_profiles where superadmin_slot is not null");
  const free = ["PRINCIPAL", "SECONDARY"].filter((s) => !before.some((r) => r.superadmin_slot === s));
  for (const [i, slot] of free.entries()) await promote(ids[i], slot);

  await assert.rejects(promote(ids[2], null), { code: "23514" });
  await assert.rejects(promote(ids[2], "PRINCIPAL"), { code: "23505" });
  await assert.rejects(
    db.query("insert into ika_profiles (user_id, staff_role) values ($1, 'SUPERADMIN')", [`${tag}d`]),
    { code: "23514" },
  );
});
