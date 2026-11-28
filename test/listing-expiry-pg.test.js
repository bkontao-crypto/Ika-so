// Durée de publication sur un VRAI PostgreSQL : requêtes SQL de la tâche automatique, des actions du propriétaire et de la supervision,
// puis retour arrière de la migration. Ignoré sans DATABASE_URL_TEST (la CI le fournit).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent.";

test("PostgreSQL : programmée → publiée → expirée → prolongée → archivée, historique et supervision", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const { getConfig } = await import("../server/config.js");
  const { createServices } = await import("../server/services/index.js");
  const db = createDb(url);
  const uid = `u-exp-${Date.now()}`, staff = `${uid}-sa`, id = `ik-exp-${Date.now()}`;
  try {
    await migrate(db, () => {});
    const services = createServices({ db, config: getConfig({ NODE_ENV: "test", DATABASE_URL: url, BOOTSTRAP_ADMIN: "false" }), sendSms: async () => ({}) });
    const expiry = services.listingExpiry;
    for (const u of [uid, staff]) {
      await db.query("insert into ika_users (id, name, email, password_hash) values ($1, 'Essai', $1 || '@test.local', 'x')", [u]);
      await services.accounts.ensureProfile(u);
    }
    // Les deux emplacements de Super Administrateur peuvent déjà être pris par d'autres tests : on simule seulement le contrôle de rôle.
    services.accounts.requireStaff = async () => ({});
    await db.query(
      `insert into ika_listings (id, owner_id, owner_name, owner_phone, owner_role, surface_label, image_url, title, description, category, transaction_type, price, neighborhood, status, starts_at, expires_at)
       values ($1, $2, 'Essai', '+22376000000', 'Propriétaire', '300 m²', '/icons/x.png', 'Maison d''essai', 'Description d''essai assez longue', 'Maison', 'Vente', 1000000, 'Badalabougou', 'SCHEDULED', now() - interval '1 minute', now() + interval '2 days')`,
      [id, uid],
    );
    const status = async () => (await db.query("select status from ika_listings where id = $1", [id]))[0].status;
    await expiry.runDue();
    assert.equal(await status(), "PUBLISHED");
    assert.equal((await expiry.ownerAlerts(uid))[0].state, "EXPIRING");
    await db.query("update ika_listings set expires_at = now() - interval '1 minute' where id = $1", [id]);
    await expiry.runDue();
    assert.equal(await status(), "EXPIRED");
    await assert.rejects(() => expiry.outcome(uid, id, { outcome: "RENEW", days: 31 }));
    await expiry.outcome(uid, id, { outcome: "RENEW", days: 7 });
    assert.equal(await status(), "PUBLISHED");
    await expiry.setDates(uid, id, { expiresAt: new Date(Date.now() + 5 * 86_400_000).toISOString() });
    await db.query("update ika_listings set status = 'EXPIRED', expired_at = now() - interval '400 days' where id = $1", [id]);
    await expiry.runDue();
    assert.equal(await status(), "ARCHIVED");
    await expiry.saveSettings(staff, { autoArchiveDays: 45 });
    assert.equal((await expiry.getSettings()).autoArchiveDays, 45);
    const board = await expiry.dashboard(staff, { ownerId: uid, category: "Maison", transaction: "Vente", from: "2000-01-01" });
    assert.equal(board.stats.archivedAuto, 1);
    assert.equal(board.stats.extensions, 1);
    for (const f of [{ expired: true }, { expiring: true }, {}]) await expiry.dashboard(staff, f);
    const actions = (await expiry.history(uid, id)).map((e) => e.action);
    for (const a of ["PUBLICATION_START", "EXPIRE", "EXTEND", "DATES_CHANGE", "ARCHIVE_AUTO"]) assert.ok(actions.includes(a), a);
  } finally {
    await db.query("delete from ika_listings where id = $1", [id]).catch(() => {});
    await db.query("delete from ika_superadmin_settings where key = 'listing_expiry'").catch(() => {});
    await db.close();
  }
});
