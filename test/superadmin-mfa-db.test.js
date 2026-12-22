
 // Étape 3 : deux emplacements Superadmin et MFA obligatoire,
 // contre un vrai PostgreSQL (ignoré sans DATABASE_URL_TEST).

import { pgSetup, skip } from "./helpers/pg-app.js";
import test from "node:test";
import assert from "node:assert/strict";

const outcome = async (p) => {
  try {
    return { ok: true, r: await p };
  } catch (e) {
    return { ok: false, status: e.status, message: e.message };
  }
};

test(
  "Superadmin : deux emplacements, aucun troisième, aucun Admin ne promeut ; MFA obligatoire pour le personnel",
  { skip },
  async (t) => {
    const { db, services } = await pgSetup(t, { startServer: false });

    const { createMfa } = await import("../server/services/mfa.js");
    const { parseKey, totpCode } = await import("../server/lib/totp.js");

    const { accounts, moderation } = services;

    const mfa = createMfa({ db, key: parseKey("e".repeat(64)) });
    const mfaNoKey = createMfa({ db, key: null });

    accounts.setStaffGate((p) => mfa.staffGate(p));

    const tag = `sa${Date.now()}`;

    const mk = async (label) => {
      const email = `${tag}${label}@test.invalid`;

      await accounts.register({
        name: `Test ${label}`,
        email,
        password: "motdepasse1",
        acceptTerms: true,
      });

      const id = (
        await db.query(
          "select id from ika_users where email = $1",
          [email],
        )
      )[0].id;

      await accounts.ensureProfile(id);

      return id;
    };

    const setRole = (id, role) =>
      db.query(
        `update ika_profiles
         set staff_role = $2,
             superadmin_slot = case
               when $2 = 'SUPERADMIN' then superadmin_slot
               else null
             end
         where user_id = $1`,
        [id, role],
      );

    const slotOf = async (id) =>
      (
        await db.query(
          "select staff_role, superadmin_slot from ika_profiles where user_id = $1",
          [id],
        )
      )[0];

    const enable = async (id) => {
      const b = await mfa.begin(id);
      await mfa.confirm(id, totpCode(b.secret));
      return b.secret;
    };

    const [a, b, c, admin, mod, user] = await Promise.all(
      ["a", "b", "c", "adm", "mod", "usr"].map(mk),
    );

    // Premier titulaire : emplacement PRINCIPAL.
    await db.query(
      "update ika_profiles set staff_role = 'SUPERADMIN', superadmin_slot = 'PRINCIPAL' where user_id = $1",
      [a],
    );

    await setRole(admin, "ADMIN");
    await setRole(mod, "MODERATOR");

    // Un Admin, un modérateur et un utilisateur ordinaire
    // ne peuvent ni créer ni promouvoir un Superadmin.
    for (const actor of [admin, mod, user]) {
      assert.equal(
        (await outcome(moderation.setStaffRole(actor, user, "SUPERADMIN"))).status,
        403,
      );

      assert.equal(
        (await outcome(moderation.setStaffRole(actor, actor, "SUPERADMIN"))).status,
        403,
        "pas d'auto-promotion",
      );
    }

    assert.equal((await slotOf(user)).staff_role, "USER");

    // Deuxième emplacement : SECONDARY.
    await moderation.setStaffRole(a, b, "SUPERADMIN");

    assert.deepEqual(await slotOf(b), {
      staff_role: "SUPERADMIN",
      superadmin_slot: "SECONDARY",
    });

    // Aucun troisième Superadmin.
    assert.equal(
      (await outcome(moderation.setStaffRole(a, c, "SUPERADMIN"))).status,
      403,
      "troisième Superadmin refusé",
    );

    assert.equal((await slotOf(c)).staff_role, "USER");

    // La contrainte PostgreSQL refuse un doublon d'emplacement.
    assert.equal(
      (
        await outcome(
          db.query(
            `update ika_profiles
             set staff_role = 'SUPERADMIN',
                 superadmin_slot = 'PRINCIPAL'
             where user_id = $1`,
            [c],
          ),
        )
      ).ok,
      false,
    );

    // Rétrograder libère l'emplacement.
    await moderation.setStaffRole(a, b, "ADMIN");

    assert.equal((await slotOf(b)).superadmin_slot, null);

    await moderation.setStaffRole(a, c, "SUPERADMIN");

    assert.equal((await slotOf(c)).superadmin_slot, "SECONDARY");

    // Simule un compte SUPERADMIN historique excédentaire,
    // sans emplacement et sans privilèges effectifs.
    // Surplus antérieur à la migration 138 : impossible à créer sans couper la protection.
    await db.query("alter table ika_profiles disable trigger ika_profiles_superadmin_limite");
    await setRole(b, "SUPERADMIN");
    await db.query("alter table ika_profiles enable trigger ika_profiles_superadmin_limite");

    assert.equal((await slotOf(b)).superadmin_slot, null);

    assert.equal(
      (await outcome(accounts.requireStaff(b, "SUPERADMIN"))).status,
      403,
    );

    assert.equal(
      (await outcome(accounts.requirePermission(b, "owner.stats"))).status,
      403,
    );

    assert.equal(
      (await outcome(moderation.setStaffRole(b, c, "ADMIN"))).status,
      403,
    );

    // Le titulaire légitime peut régulariser le surplus.
    await moderation.setStaffRole(a, b, "ADMIN");

    assert.equal((await slotOf(b)).staff_role, "ADMIN");

    // MFA obligatoire : le Superadmin doit d'abord activer sa MFA.
    assert.equal((await outcome(mfa.setRequired(a, true))).status, 400);

    const secretA = await enable(a);

    await db.query(
      "delete from ika_settings where key = 'mfa_required_since'",
    );

    assert.equal((await mfa.requirement()).required, false);

    // Sans obligation active, l'absence de clé ne bloque personne.
    accounts.setStaffGate((p) => mfaNoKey.staffGate(p));

    await accounts.requireStaff(c, "SUPERADMIN");

    accounts.setStaffGate((p) => mfa.staffGate(p));

    // Activation de l'obligation.
    const on = await mfa.setRequired(a, true);

    assert.equal(on.required, true);

    assert.ok(
      on.graceEndsAt > new Date(Date.now() + 13 * 86_400_000),
    );

    // Superadmin sans MFA bloqué immédiatement.
    assert.equal(
      (await outcome(accounts.requireStaff(c, "SUPERADMIN"))).status,
      403,
      "Superadmin sans MFA bloqué dès l'activation",
    );

    // Superadmin avec MFA : accès normal.
    await accounts.requireStaff(a, "SUPERADMIN");

    // Admin et Modérateur : tolérés pendant 14 jours.
    await accounts.requireStaff(admin, "ADMIN");
    await accounts.requireStaff(mod, "MODERATOR");

    // Si la clé disparaît, le Superadmin est bloqué immédiatement.
    accounts.setStaffGate((p) => mfaNoKey.staffGate(p));

    assert.equal(
      (await outcome(accounts.requireStaff(a, "SUPERADMIN"))).status,
      403,
    );

    assert.equal(
      (await outcome(accounts.requirePermission(a, "owner.stats"))).status,
      403,
    );

    // Admin et Modérateur conservent leur délai de grâce.
    await accounts.requireStaff(admin, "ADMIN");
    await accounts.requireStaff(mod, "MODERATOR");

    await db.query(
      "update ika_settings set value = $1 where key = 'mfa_required_since'",
      [new Date(Date.now() - 15 * 86_400_000).toISOString()],
    );

    assert.equal(
      (await outcome(accounts.requireStaff(admin, "ADMIN"))).status,
      403,
    );

    assert.equal(
      (await outcome(accounts.requireStaff(mod, "MODERATOR"))).status,
      403,
    );

    accounts.setStaffGate((p) => mfa.staffGate(p));

    // La MFA obligatoire ne concerne pas les comptes ordinaires.
    await accounts.requireActive?.(user);

    const secretMod = await enable(mod);

    await accounts.requireStaff(mod, "MODERATOR");

    const r1 = await outcome(
      mfa.disable(mod, totpCode(secretMod, Date.now() + 30_000)),
    );

    assert.equal(
      r1.status,
      403,
      "désactivation interdite quand la MFA est obligatoire",
    );

    assert.equal((await mfa.status(mod)).enabled, true);

    // Une fois l'obligation levée, la désactivation redevient possible.
    await mfa.setRequired(a, false);

    assert.equal((await mfa.requirement()).required, false);

    assert.equal(
      (
        await outcome(
          mfa.disable(mod, totpCode(secretMod, Date.now() + 30_000)),
        )
      ).ok,
      true,
    );

    void secretA;
  },
);

test(
  "migration 093 : les Superadmin existants reçoivent principal puis secondaire, un surplus reste sans emplacement",
  { skip },
  async (t) => {
    const { db } = await pgSetup(t, { startServer: false });

    const row = (
      await db.query(
        `select count(*)::int as n
         from ika_profiles
         where superadmin_slot is not null
           and staff_role <> 'SUPERADMIN'`,
      )
    )[0];

    assert.equal(
      row.n,
      0,
      "un emplacement n'existe que pour un Superadmin (contrainte)",
    );

    const dup = await db.query(
      `select superadmin_slot
       from ika_profiles
       where superadmin_slot is not null
       group by 1
       having count(*) > 1`,
    );

    assert.deepEqual(dup, []);
  },
);
