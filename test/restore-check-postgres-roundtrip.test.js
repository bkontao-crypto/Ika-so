import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const databaseUrl = process.env.DATABASE_URL_TEST;
let parsedDatabaseUrl;
try { parsedDatabaseUrl = databaseUrl ? new URL(databaseUrl) : null; } catch {}
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
const enabled = Boolean(parsedDatabaseUrl && localHosts.has(parsedDatabaseUrl.hostname)
  && /test/i.test(parsedDatabaseUrl.pathname));
const skip = enabled ? false : "Nécessite DATABASE_URL_TEST vers une base locale dont le nom contient « test ».";

const restoreScript = fileURLToPath(new URL("../scripts/restore-check.sh", import.meta.url));
const marker = "IKA_SO_RESTORE_TEST:0123456789abcdef01234567";

function run(command, args, env) {
  const out = spawnSync(command, args, { env, encoding: "utf8" });
  assert.equal(out.status, 0, [out.stderr, out.stdout].filter(Boolean).join("\n"));
  return out.stdout.trim();
}

test("restore-check.sh restaure réellement un dump PostgreSQL dans une base temporaire jetable", { skip }, () => {
  const root = mkdtempSync(join(tmpdir(), "ika-restore-postgres-roundtrip-"));
  const shimDir = join(root, "shim");
  mkdirSync(shimDir);
  const archive = join(root, "fixture.dump.age");
  const identity = join(root, "age-identity.txt");
  const sourceDb = "ika_restore_source_" + process.pid + "_" + Date.now();
  const adminDb = "ika_restore_admin_" + process.pid + "_" + Date.now();
  const baseAdminUrl = new URL(parsedDatabaseUrl);
  baseAdminUrl.pathname = "/postgres";
  baseAdminUrl.search = "";
  const adminEnv = {
    ...process.env,
    PGHOST: baseAdminUrl.hostname,
    PGPORT: String(baseAdminUrl.port || 5432),
    PGUSER: decodeURIComponent(baseAdminUrl.username),
    PGPASSWORD: decodeURIComponent(baseAdminUrl.password),
    PGDATABASE: "postgres",
  };
  const psql = (database, sql) => run("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-d", database, "-c", sql], {
    ...adminEnv, PGDATABASE: database,
  });

  try {
    // Le test utilise uniquement le PostgreSQL local fourni par la CI.
    assert.ok(localHosts.has(baseAdminUrl.hostname));
    psql("postgres", 'CREATE DATABASE "' + adminDb + '"');
    psql(adminDb, "COMMENT ON DATABASE " + adminDb + " IS '" + marker + "'");
    psql("postgres", 'CREATE DATABASE "' + sourceDb + '"');

    psql(sourceDb, [
      "CREATE TABLE ika_users (id integer PRIMARY KEY);",
      "CREATE TABLE ika_profiles (id integer PRIMARY KEY);",
      "CREATE TABLE ika_listings (id integer PRIMARY KEY);",
      "CREATE TABLE ika_proofs (id integer PRIMARY KEY);",
      "CREATE TABLE stored_files (id integer PRIMARY KEY);",
      "INSERT INTO ika_users VALUES (1), (2);",
      "INSERT INTO ika_profiles VALUES (1), (2);",
      "INSERT INTO ika_listings VALUES (1);",
      "INSERT INTO ika_proofs VALUES (1);",
      "INSERT INTO stored_files VALUES (1), (2), (3);",
    ].join("\n"));

    run("pg_dump", [
      "--format=custom", "--no-owner", "--no-privileges",
      "--file=" + archive, sourceDb,
    ], { ...adminEnv, PGDATABASE: sourceDb });

    const checksum = run("sha256sum", [archive], process.env).split(/\s+/)[0];
    writeFileSync(archive + ".sha256", checksum + "  " + archive.split(/[\\/]/).pop() + "\n");
    writeFileSync(identity, "test-only-age-identity");

    // age est simulé uniquement pour isoler le déchiffrement.
    // pg_dump, pg_restore, psql et sha256sum restent les vrais outils.
    const fakeAge = [
      "#!/bin/sh",
      "set -eu",
      'output=""',
      'input=""',
      'while [ "$#" -gt 0 ]; do',
      '  case "$1" in',
      "    --decrypt) ;;",
      "    --identity) shift ;;",
      '    --output) shift; output="$1" ;;',
      '    *) input="$1" ;;',
      "  esac",
      "  shift",
      "done",
      'test -n "$output"',
      'test -f "$input"',
      'cp "$input" "$output"',
      "",
    ].join("\n");
    const shimAge = join(shimDir, "age");
    writeFileSync(shimAge, fakeAge);
    chmodSync(shimAge, 0o700);

    const adminUrl = new URL(baseAdminUrl);
    adminUrl.pathname = "/" + adminDb;
    const restoreEnv = { ...process.env };
    delete restoreEnv.DATABASE_URL_TEST;
    for (const key of ["PGHOST", "PGHOSTADDR", "PGPORT", "PGUSER", "PGPASSWORD", "PGDATABASE", "PGSSLMODE", "PGSSLROOTCERT", "PGSSLCERT", "PGSSLKEY", "PGPASSFILE"]) {
      delete restoreEnv[key];
    }
    Object.assign(restoreEnv, {
      PATH: shimDir + ":" + (process.env.PATH || ""),
      RESTORE_TEST_ADMIN_URL: adminUrl.toString(),
      RESTORE_TEST_PRODUCTION_URL: "postgresql://127.0.0.2:5432/ika_so",
      RESTORE_TEST_EXPECTED_HOST: adminUrl.hostname,
      RESTORE_TEST_EXPECTED_DB: adminDb,
      RESTORE_TEST_EXPECTED_MARKER: marker,
      RESTORE_TEST_ALLOW_CREATE_DATABASE: "YES_I_UNDERSTAND_THIS_IS_A_DISPOSABLE_TEST_SERVER",
      BACKUP_AGE_IDENTITY: identity,
    });

    const out = run("bash", [restoreScript, archive], restoreEnv);
    assert.match(out, /Tables applicatives : 5/);
    assert.match(out, /Utilisateurs : 2/);
    assert.match(out, /Profils : 2/);
    assert.match(out, /Annonces : 1/);
    assert.match(out, /Justificatifs : 1/);
    assert.match(out, /Fichiers stockés : 3/);
    assert.match(out, /RESTAURATION DE TEST RÉUSSIE/);

    const restoredDb = out.match(/Base restaurée : ([A-Za-z0-9_]+)/)?.[1];
    assert.ok(restoredDb, "le nom de la base temporaire doit être annoncé");
    const remaining = run("psql", ["-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-d", "postgres", "-c", "SELECT count(*) FROM pg_database WHERE datname = '" + restoredDb + "'"], adminEnv);
    assert.equal(remaining, "0", "la base temporaire doit être supprimée par le trap de nettoyage");
  } finally {
    try { psql("postgres", 'DROP DATABASE IF EXISTS "' + sourceDb + '"'); } catch {}
    try { psql("postgres", 'DROP DATABASE IF EXISTS "' + adminDb + '"'); } catch {}
    rmSync(root, { recursive: true, force: true });
  }
});
