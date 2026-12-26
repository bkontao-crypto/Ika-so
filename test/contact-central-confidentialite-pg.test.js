// Contacts centralisés, sur un VRAI PostgreSQL : le propriétaire du bien ne voit la conversation centralisée nulle part
// (tableau de bord annonceur, export de ses données, actions sur le fil). Le visiteur, lui, la garde. Ignoré sans DATABASE_URL_TEST.
import test from "node:test";
import assert from "node:assert/strict";
import { ownDatabase } from "./helpers/pg-app.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent.";

test("PostgreSQL : une conversation centralisée reste invisible pour le propriétaire", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const db = createDb(await ownDatabase());
  const stamp = Date.now(), owner = `u-cc-o-${stamp}`, visitor = `u-cc-v-${stamp}`, id = `ik-cc-${stamp}`, thread = `th-cc-${stamp}`;
  const SECRET = `message-central-${stamp}`;
  try {
    await migrate(db, () => {});
    const services = createServices({ db, config: getConfig({ NODE_ENV: "test", DATABASE_URL: url, BOOTSTRAP_ADMIN: "false" }), sendSms: async () => ({}) });
    for (const u of [owner, visitor]) {
      await db.query("insert into ika_users (id, name, email, password_hash) values ($1, 'Essai', $1 || '@test.local', 'x')", [u]);
      await services.accounts.ensureProfile(u);
    }
    await db.query(
      `insert into ika_listings (id, owner_id, owner_name, owner_phone, owner_role, surface_label, image_url, title, description, category, transaction_type, price, neighborhood, status)
       values ($1, $2, 'Essai', '+22376000000', 'Propriétaire', '300 m²', '/favicon.svg', 'Maison d''essai', 'Description d''essai assez longue', 'Maison', 'Vente', 1000000, 'Badalabougou', 'PUBLISHED')`, [id, owner]);
    await db.query("insert into ika_threads (id, listing_id, owner_id, visitor_id, central) values ($1,$2,$3,$4,true)", [thread, id, owner, visitor]);
    await db.query("insert into ika_messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)", [`ms-${stamp}`, thread, visitor, SECRET]);

    const visit = `vi-cc-${stamp}`;
    await db.query("insert into ika_visit_requests (id, listing_id, requester_id, owner_id, proposed_at, note, central) values ($1,$2,$3,$4, now() + interval '3 days', $5, true)", [visit, id, visitor, owner, `note-${SECRET}`]);
    const { createVisitPlanning } = await import("../server/services/visit-planning.js");
    const visitPlanning = createVisitPlanning({ db, accounts: services.accounts, notify: services.engagement.notify });

    // Le tableau de bord complet est réservé aux comptes Premium ; le Super Administrateur y accède aussi : cela permet de contrôler ses requêtes.
    await db.query("update ika_profiles set staff_role = 'SUPERADMIN', superadmin_slot = 'PRINCIPAL' where user_id = $1", [owner]);
    const seenBy = async (user) => JSON.stringify([
      await services.advertiserCenter.overview(user, { days: 7 }),
      await services.advertiserCenter.standardOverview(user),
      await services.rights.exportData(user),
      await services.engagement.threads(user),
      await services.engagement.visits(user),
      await visitPlanning.list(user),
    ]);
    const ownerView = await seenBy(owner);
    assert.ok(!ownerView.includes(SECRET), "message visible par le propriétaire");
    assert.ok(!ownerView.includes(thread), "identifiant du fil visible par le propriétaire");
    for (const action of ["thread", "blockFromThread", "unblockFromThread"]) await assert.rejects(() => services.engagement[action](owner, thread), (e) => e.status === 404, action);
    assert.ok(!ownerView.includes(visit), "visite centralisée visible par le propriétaire");
    await assert.rejects(() => services.engagement.answerVisit(owner, visit, { accept: true }), (e) => [403, 404].includes(e.status));
    await assert.rejects(() => visitPlanning.reschedule(owner, visit, { proposedAt: new Date(Date.now() + 5 * 86400000) }), (e) => e.status === 404);
    assert.ok(JSON.stringify(await services.rights.exportData(visitor)).includes(SECRET), "le visiteur garde son message");
    assert.equal((await services.engagement.thread(visitor, thread)).messages.length, 1);
  } finally {
    await db.query("update ika_profiles set staff_role = 'USER' where user_id = $1", [owner]).catch(() => {});
    await db.query("delete from ika_listings where id = $1", [id]).catch(() => {});
    await db.close();
  }
});
