import { after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

const url = process.env.DATABASE_URL_TEST;
export const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";
let seq = 0;

export async function pgSetup(t, {
  env = {},
  mfaKey = null,
  sendEmail = null,
  startServer = true,
  fileStorage = undefined,
} = {}) {
  assert.match(new URL(url).pathname, /test/i);

  const { createDb } = await import("../../server/db.js");
  const { migrate } = await import("../../server/migrate.js");
  const { createApp } = await import("../../server/app.js");
  const { getConfig } = await import("../../server/config.js");
  const { createServices } = await import("../../server/services/index.js");
  const { createMfa } = await import("../../server/services/mfa.js");
  const { createMfaSessions } = await import("../../server/services/mfa-session.js");

  const name = `ika_test_audit_${process.pid}_${Date.now()}_${seq++}`;
  const admin = createDb(url);

  await admin.query(`create database ${name}`);

  const target = new URL(url);
  target.pathname = `/${name}`;

  const db = createDb(target.href);
  await migrate(db, () => {});

  const config = getConfig({
    NODE_ENV: "test",
    DATABASE_URL: target.href,
    BOOTSTRAP_ADMIN: "false",
    TRUST_PROXY: "1",
    PAYMENT_PROVIDER: "fake",
    PAYMENT_WEBHOOK_SECRET: "essai",
    ...env,
  });

  const services = createServices({
    db,
    config,
    sendSms: async () => ({}),
    ...(fileStorage ? { fileStorage } : {}),
  });

  const mfa = mfaKey
    ? {
        service: createMfa({ db, key: mfaKey, sendEmail }),
        sessions: createMfaSessions({ db }),
      }
    : null;

  let server = null;
  let origin = null;

  if (startServer) {
    const app = createApp({
      services,
      config,
      mfa,
      health: () => db.query("select 1"),
    });

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    origin = `http://127.0.0.1:${server.address().port}`;
  }

  let ip = 1;

  const client = () => {
    assert.ok(origin, "pgSetup a été appelé avec startServer:false : aucun client HTTP disponible.");

    let cookie = "";

    const call = async (path, method = "GET", body, headers = {}) => {
      const response = await fetch(origin + path, {
        method,
        redirect: "manual",
        headers: {
          "x-forwarded-for": `10.0.${(ip >> 8) & 255}.${ip++ & 255}`,
          ...(cookie ? { cookie } : {}),
          ...(body ? { "content-type": "application/json" } : {}),
          ...headers,
        },
        body: body && JSON.stringify(body),
      });

      const set = response.headers.get("set-cookie");
      if (set?.startsWith("ika_session=")) cookie = set.split(";")[0];

      const type = response.headers.get("content-type") ?? "";

      return {
        status: response.status,
        body: type.includes("json") ? await response.json() : await response.text(),
      };
    };

    return call;
  };

  let n = 0;

  const register = async ({ role = null, phone = null } = {}) => {
    const call = client();
    const i = ++n;

    const out = await call("/api/auth/register", "POST", {
      name: `Essai ${i}`,
      email: `essai${i}@ex.ml`,
      password: "Motdepasse123",
      acceptTerms: true,
    });

    assert.equal(out.status, 201, JSON.stringify(out.body));

    const id = out.body.user.id;

    if (role) {
      await db.query(
        `update ika_profiles set staff_role = $2, superadmin_slot = case when $2 = 'SUPERADMIN' then
           (select s from unnest(array['PRINCIPAL','SECONDARY']) s
             where not exists (select 1 from ika_profiles x where x.superadmin_slot = s) limit 1) end
         where user_id = $1`,
        [id, role],
      );
    }

    if (phone) {
      await db.query(
        "update ika_profiles set phone = $2, phone_verified_at = now(), phone_channel = 'SMS' where user_id = $1",
        [id, phone],
      );
    }

    return { id, call, email: `essai${i}@ex.ml` };
  };

  const user = async (options) => (await register(options)).id;

  const publish = async (ownerId) => {
    const id = `ik-essai-${++n}`;

    await db.query(
      `insert into ika_listings
       (id, owner_id, title, category, transaction_type, price, neighborhood,
        surface_label, description, declared_document, image_url, status,
        owner_name, owner_phone, owner_role)
       values
       ($1, $2, $3, 'Maison', 'Location', 100000, 'Badalabougou',
        '200 m²', 'Annonce de test pour la non-régression.', 'Bail',
        '/x.png', 'PUBLISHED', 'Essai', '+22370000000', 'Particulier')`,
      [id, ownerId, `Annonce ${n}`],
    );

    return id;
  };

  let closed = false;

  const close = async () => {
    if (closed) return;
    closed = true;

    if (server) {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
    }

    await db.close();

    for (let i = 0; i < 50; i++) {
      try {
        await admin.query(`drop database ${name}`);
        break;
      } catch {
        await new Promise((done) => setTimeout(done, 100));
      }
    }

    await admin.close();
  };

  t?.after(close);

  return {
    db,
    services,
    config,
    client,
    register,
    user,
    publish,
    close,
  };
}
// Base propre au fichier de test : les emplacements Superadmin sont uniques (migration 138),
// des fichiers exécutés en parallèle ne peuvent donc pas partager la même base.
let own = null;
if (url) after(async () => {
  if (!own) return;
  const { createDb } = await import("../../server/db.js");
  const admin = createDb(url);
  await admin.query(`drop database if exists ${own} with (force)`);
  await admin.close();
});
export async function ownDatabase() {
  const target = new URL(url);
  if (!own) {
    const { createDb } = await import("../../server/db.js");
    const admin = createDb(url);
    const name = `ika_test_own_${process.pid}_${Date.now()}`;
    await admin.query(`create database ${name}`);
    await admin.close();
    own = name;
  }
  target.pathname = `/${own}`;
  return target.href;
}
