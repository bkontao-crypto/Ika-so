// Migration 145 : présence réelle, réservée aux participants, masquée en cas de blocage.
import test from "node:test";
import assert from "node:assert/strict";
import { pgSetup, skip } from "./helpers/pg-app.js";

test("présence : en ligne, saisie, expiration, blocage, tiers refusé", { skip }, async (t) => {
  const { db, register } = await pgSetup(t, {});
  const a = await register(); const b = await register(); const c = await register();
  await db.query("insert into ika_publications (id, user_id, content) values ('p1', $1, 'Bien')", [a.id]);
  await db.query("insert into ika_threads (id, publication_id, owner_id, visitor_id) values ('t1', 'p1', $1, $2)", [a.id, b.id]);
  const beat = (who, typing = false) => who.call("/api/me/threads/t1/presence", "POST", { typing });
  assert.deepEqual((await beat(a)).body, { online: false, typing: false, lastSeenAt: null });
  await beat(b, true);
  let seen = (await beat(a)).body;
  assert.ok(seen.online && seen.typing);
  await db.query("update ika_presence set last_seen_at = now() - interval '2 minutes', typing_until = now() - interval '1 minute' where user_id = $1", [b.id]);
  seen = (await beat(a)).body;
  assert.ok(!seen.online && !seen.typing && seen.lastSeenAt);
  assert.equal((await beat(c)).status, 404);
  await db.query("insert into ika_user_blocks (blocker_id, blocked_id) values ($1, $2)", [b.id, a.id]);
  assert.deepEqual((await beat(a)).body, { online: false, typing: false, lastSeenAt: null });
});
