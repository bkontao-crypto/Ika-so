// Permissions nommées contre un vrai PostgreSQL : migrations 025/065/117/118, requirePermission et retours arrière.
// Ignoré tant que DATABASE_URL_TEST est absent ; la base doit avoir « test » dans son nom (même garde-fou que integration-pg).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ROLE_PERMISSIONS, ALL_PERMISSIONS, NON_DELEGABLE } from "../server/lib/permissions.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test PostgreSQL ignoré.";

function guard() {
  const name = new URL(url).pathname.replace(/^\//, "");
  assert.match(name, /test/i, `Base « ${name} » refusée : DATABASE_URL_TEST doit viser une base dont le nom contient « test ».`);
}
async function open() {
  guard();
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const db = createDb(url);
  await migrate(db, () => {});
  return { db, migrate };
}
const sorted = (a) => [...a].sort();
const outcome = async (p) => { try { await p; return "ok"; } catch (e) { return `${e.status ?? "err"}:${e.message}`; } };

test("PostgreSQL : la base et server/lib/permissions.js sont strictement concordants", { skip }, async () => {
  const { db } = await open();
  try {
    const perms = await db.query("select code, delegable from ika_permissions");
    assert.deepEqual(sorted(perms.map((p) => p.code)), sorted(ALL_PERMISSIONS), "mêmes codes en base et dans le code");
    assert.deepEqual(sorted(perms.filter((p) => !p.delegable).map((p) => p.code)), sorted(NON_DELEGABLE), "mêmes permissions non délégables");
    for (const role of ["MODERATOR", "ADMIN", "SUPERADMIN"]) {
      const rows = await db.query("select permission_code from ika_role_permissions where role = $1", [role]);
      assert.deepEqual(sorted(rows.map((r) => r.permission_code)), sorted(ROLE_PERMISSIONS[role]), `droits de ${role}`);
    }
  } finally { await db.close(); }
});

test("PostgreSQL : requirePermission avec de vraies lignes (accordée, expirée, non délégable, rôle ordinaire)", { skip }, async () => {
  const { db } = await open();
  const { createAccounts } = await import("../server/services/accounts.js");
  const tag = `tperm${Date.now()}`;
  const ids = { mod: `${tag}-mod`, adm: `${tag}-adm`, usr: `${tag}-usr`, boss: `${tag}-boss` };
  // Pour isoler la matrice de permissions, ce test simule un slot valide au retour du profil boss ;
  // la vraie contrainte de slot et le refus d'un profil sans slot sont vérifiés dans superadmin-mfa-db.test.js.
  const query = db.query.bind(db);
  const accountDb = {
    query: async (sql, params = []) => {
      const rows = await query(sql, params);
      if (sql.includes("select * from ika_profiles") && params[0] === ids.boss) {
        return rows.map((row) => ({ ...row, superadmin_slot: "PRINCIPAL" }));
      }
      return rows;
    },
    transaction: db.transaction.bind(db),
  };
  const acc = createAccounts({ db: accountDb, config: {} });
  try {
    for (const [k, id] of Object.entries(ids)) {
      await db.query("insert into ika_users (id, email, password_hash) values ($1, $2, 'x')", [id, `${id}@test.invalid`]);
      const role = { mod: "MODERATOR", adm: "ADMIN", usr: "USER", boss: "SUPERADMIN" }[k];
      await db.query("insert into ika_profiles (user_id, staff_role) values ($1, $2)", [id, role]);
    }
    const grant = (userId, code, expiresSql = "null") =>
      db.query(`insert into ika_user_permissions (user_id, permission_code, granted_by, reason, expires_at) values ($1, $2, $3, 'test', ${expiresSql})`, [userId, code, ids.boss]);

    // droits par rôle, sans aucune permission accordée
    assert.equal(await outcome(acc.requirePermission(ids.adm, "contenu.gerer")), "403:Réservé aux administrateurs.");
    await grant(ids.adm, "contenu.gerer");
    assert.equal(await outcome(acc.requirePermission(ids.adm, "contenu.gerer")), "ok", "ADMIN doit recevoir contenu.gerer explicitement");
    assert.equal(await outcome(acc.requirePermission(ids.mod, "contenu.gerer")), "403:Réservé aux administrateurs.");
    assert.equal(await outcome(acc.requirePermission(ids.adm, "offres.tarifs")), "403:Réservé aux administrateurs.");
    assert.equal(await outcome(acc.requirePermission(ids.adm, "payments.manage")), "403:Réservé aux administrateurs.");
    assert.equal(await outcome(acc.requirePermission(ids.boss, "payments.manage")), "ok");
    assert.equal(await outcome(acc.requirePermission(ids.boss, "offres.tarifs")), "ok");
    // Option A : toutes les permissions du système économique restent SUPERADMIN-only,
    // même si un ADMIN dispose d'une délégation de module Owner ailleurs.
    for (const code of [
      "economie.modules", "economie.revenus", "economie.paiements", "economie.tarifs",
      "economie.produits", "economie.commissions", "economie.retraits",
      "economie.remboursements", "economie.partenaires", "economie.campagnes", "economie.rapports",
    ]) {
      assert.equal(await outcome(acc.requirePermission(ids.adm, code)), "403:Réservé aux administrateurs.", code);
      assert.equal(await outcome(acc.requirePermission(ids.boss, code)), "ok", code);
    }
    assert.equal(await outcome(acc.requirePermission(ids.usr, "moderation.review")), "403:Réservé à la modération.");

    // Les droits financiers sensibles ne sont plus accordables à un administrateur.
    // Une permission métier ordinaire reste accordable à un modérateur.
    await grant(ids.mod, "contenu.gerer");
    assert.equal(await outcome(acc.requirePermission(ids.mod, "contenu.gerer")), "ok");
    // expirée : refusée par la requête SQL réelle
    await db.query("delete from ika_user_permissions where user_id = $1", [ids.mod]);
    await grant(ids.mod, "contenu.gerer", "now() - interval '1 hour'");
    assert.equal(await outcome(acc.requirePermission(ids.mod, "contenu.gerer")), "403:Réservé aux administrateurs.");
    // non expirée (dans le futur) : acceptée
    await db.query("delete from ika_user_permissions where user_id = $1", [ids.mod]);
    await grant(ids.mod, "contenu.gerer", "now() + interval '1 hour'");
    assert.equal(await outcome(acc.requirePermission(ids.mod, "contenu.gerer")), "ok");

    // la base refuse d'accorder une permission non délégable (déclencheur de la migration 025)
    for (const code of ["owner.stats", "permissions.grant", "offres.tarifs", "payments.manage", "premium.decide", "economie.tarifs", "economie.commissions"]) {
      assert.match(await outcome(grant(ids.adm, code)), /non délégable/, code);
    }
    // un compte ordinaire ne reçoit rien d'une ligne de permission
    await grant(ids.usr, "moderation.review");
    assert.equal(await outcome(acc.requirePermission(ids.usr, "moderation.review")), "403:Réservé à la modération.");
  } finally {
    for (const id of Object.values(ids)) await db.query("delete from ika_users where id = $1", [id]);
    await db.close();
  }
});

test("PostgreSQL : la migration 065 est relançable sans effet, et son retour arrière puis sa réapplication restaurent l'état", { skip }, async () => {
  const { db, migrate } = await open();
  try {
    const NEW = ["contenu.gerer", "offres.tarifs", "owner.stats"];
    const snapshot = async () => ({
      perms: (await db.query("select code, delegable from ika_permissions where code = any($1) order by code", [NEW])),
      roles: (await db.query("select role, permission_code from ika_role_permissions where permission_code = any($1) order by role, permission_code", [NEW])),
    });
    const before = await snapshot();
    assert.equal(before.perms.length, 3);
    assert.equal(before.roles.length, 3, "contenu.gerer ne doit plus être hérité automatiquement par ADMIN");

    // relançable : rejouer le fichier tel quel ne change rien
    const up = await readFile(new URL("../migrations/065_permissions_contenu_offres_owner.sql", import.meta.url), "utf8");
    await db.query(up);
    assert.deepEqual(await snapshot(), before);

    // retour arrière : les 3 codes disparaissent, la migration est « à refaire », rien d'autre n'est touché
    const [{ n: otherBefore }] = await db.query("select count(*)::int as n from ika_permissions where code <> all($1)", [NEW]);
    const down = await readFile(new URL("../scripts/rollback/065_permissions_contenu_offres_owner_down.sql", import.meta.url), "utf8");
    await db.query(down);
    assert.equal((await snapshot()).perms.length, 0);
    const [{ n: otherAfter }] = await db.query("select count(*)::int as n from ika_permissions where code <> all($1)", [NEW]);
    assert.equal(otherAfter, otherBefore, "les permissions de la migration 025 sont intactes");

    // réapplication : la migration redevient « à appliquer » et l'état initial est restauré
    assert.deepEqual(await migrate(db, () => {}), ["065_permissions_contenu_offres_owner.sql"]);
    // Réapplique les verrous financiers et le régime Option A après le test isolé du retour arrière de 065.
    const lock = await readFile(new URL("../migrations/117_security_p0_lock_financial_permissions.sql", import.meta.url), "utf8");
    await db.query(lock);
    const explicit = await readFile(new URL("../migrations/118_admin_permissions_explicit.sql", import.meta.url), "utf8");
    await db.query(explicit);
    assert.deepEqual(await snapshot(), before);
  } finally { await db.close(); }
});


test("PostgreSQL : migration 117 verrouille les droits financiers et son rollback restaure exactement l'état antérieur", { skip }, async () => {
  const { db } = await open();
  const codes = [
    "premium.decide", "payments.manage", "offres.tarifs",
    "economie.modules", "economie.revenus", "economie.paiements",
    "economie.tarifs", "economie.produits", "economie.commissions",
    "economie.retraits", "economie.remboursements", "economie.partenaires",
    "economie.campagnes", "economie.rapports",
  ];
  try {
    const locked = await db.query("select code, delegable from ika_permissions where code = any($1) order by code", [codes]);
    assert.equal(locked.length, codes.length);
    assert.ok(locked.every((p) => p.delegable === false), "tous les droits sensibles sont verrouillés après migration");
    const adminGrant = await db.query("select 1 from ika_role_permissions where role = 'ADMIN' and permission_code = 'payments.manage'");
    assert.equal(adminGrant.length, 0, "payments.manage n'est plus attribué par défaut à ADMIN");

    // Respecter l'ordre inverse : rollback 118, puis 117.
    const down118 = await readFile(new URL("../scripts/rollback/118_admin_permissions_explicit_down.sql", import.meta.url), "utf8");
    await db.query(down118);
    const down = await readFile(new URL("../scripts/rollback/117_security_p0_lock_financial_permissions_down.sql", import.meta.url), "utf8");
    await db.query(down);
    const restored = await db.query("select code, delegable from ika_permissions where code = any($1) order by code", [codes]);
    const restoredMap = Object.fromEntries(restored.map((p) => [p.code, p.delegable]));
    assert.equal(restoredMap["economie.modules"], false, "le droit déjà non délégable avant 117 reste non délégable");
    for (const code of codes.filter((c) => c !== "economie.modules")) {
      assert.equal(restoredMap[code], true, `${code} retrouve sa délégabilité antérieure`);
    }
    const adminGrantRestored = await db.query("select 1 from ika_role_permissions where role = 'ADMIN' and permission_code = 'payments.manage'");
    assert.equal(adminGrantRestored.length, 1, "le rollback restaure le droit ADMIN antérieur");

    const up = await readFile(new URL("../migrations/117_security_p0_lock_financial_permissions.sql", import.meta.url), "utf8");
    await db.query(up);
    const up118 = await readFile(new URL("../migrations/118_admin_permissions_explicit.sql", import.meta.url), "utf8");
    await db.query(up118);
    const relocked = await db.query("select code, delegable from ika_permissions where code = any($1) order by code", [codes]);
    assert.ok(relocked.every((p) => p.delegable === false), "la réapplication restaure les verrous");
    const adminGrantRelocked = await db.query("select 1 from ika_role_permissions where role = 'ADMIN' and permission_code = 'payments.manage'");
    assert.equal(adminGrantRelocked.length, 0);
  } finally { await db.close(); }
});
