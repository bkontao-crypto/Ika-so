import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/restore-check.sh", import.meta.url));
const marker = "IKA_SO_RESTORE_TEST:0123456789abcdef01234567";
const bash = spawnSync("bash", ["-n", script], { encoding: "utf8" });
const hasBash = bash.error == null;
const pythonProbe = spawnSync("python3", ["-c", "import sys; print(sys.executable)"], { encoding: "utf8" });
const pythonExecutable = pythonProbe.status === 0 ? pythonProbe.stdout.trim() : "python3";

function fixture(overrides = {}) {
  const root = mkdtempSync(join(tmpdir(), "ika-restore-script-test-"));
  const bin = join(root, "bin");
  mkdirSync(bin);
  const calls = join(root, "psql-calls.log");
  const processAudit = join(root, "process-audit.log");
  const resolver = join(root, "resolver");
  mkdirSync(resolver);
  writeFileSync(join(resolver, "sitecustomize.py"), `import os
import socket
_original_getaddrinfo = socket.getaddrinfo
def _test_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    if os.environ.get("RESTORE_TEST_DNS_FAIL") == "1":
        raise OSError("simulated DNS failure")
    if host == "restore-test.example" and os.environ.get("RESTORE_TEST_DUAL_STACK") == "1":
        # Simule un DNS dual-stack dont la préférence système est IPv6.
        return [
            (socket.AF_INET6, type or socket.SOCK_STREAM, proto or socket.IPPROTO_TCP, "", ("2001:db8::10", port, 0, 0)),
            (socket.AF_INET, type or socket.SOCK_STREAM, proto or socket.IPPROTO_TCP, "", ("192.0.2.10", port)),
        ]
    addresses = {
        "restore-test.example": "192.0.2.10",
        "production.example": "192.0.2.20",
        "prod-alias.example": "192.0.2.10",
    }
    if host in addresses:
        return [(socket.AF_INET, type or socket.SOCK_STREAM, proto or socket.IPPROTO_TCP, "", (addresses[host], port))]
    return _original_getaddrinfo(host, port, family, type, proto, flags)
socket.getaddrinfo = _test_getaddrinfo
`);
  const archive = join(root, "backup.dump.age");
  const identity = join(root, "age-identity.txt");
  writeFileSync(archive, "encrypted fixture");
  writeFileSync(archive + ".sha256", "fixture");
  writeFileSync(identity, "private-key-fixture");
  const commands = {
    python3: `#!/bin/sh
printf 'python3 RESTORE_TEST_ADMIN_URL=%s RESTORE_TEST_PRODUCTION_URL=%s PGHOST=%s PGPASSWORD=%s\\n' "\${RESTORE_TEST_ADMIN_URL-}" "\${RESTORE_TEST_PRODUCTION_URL-}" "\${PGHOST-}" "\${PGPASSWORD-}" >> "$RESTORE_TEST_PROCESS_AUDIT"
exec ${JSON.stringify(pythonExecutable)} "$@"
`,
    psql: `#!/bin/sh
printf 'psql args=%s PGHOSTADDR=%s\\n' "$*" "$PGHOSTADDR" >> "$RESTORE_TEST_CALLS"
case "$*" in
  *"current_database()"*) printf '%s|%s\\n' "$RESTORE_TEST_EXPECTED_DB" "$RESTORE_TEST_MARKER_ACTUAL" ;;
  *"information_schema.tables"*) echo 5 ;;
  *"SELECT (SELECT count(*) FROM ika_users"*) echo "2|2|1|1|3" ;;
esac
`,
    pg_restore: `#!/bin/sh
printf 'pg_restore args=%s PGPASSWORD=%s PGHOSTADDR=%s\\n' "$*" "$PGPASSWORD" "$PGHOSTADDR" >> "$RESTORE_TEST_CALLS"
exit 0
`,
    sha256sum: `#!/bin/sh
printf 'sha256sum PGPASSWORD=%s\\n' "\${PGPASSWORD-}" >> "$RESTORE_TEST_CALLS"
exit 0
`,
    age: `#!/bin/sh
printf 'age PGPASSWORD=%s\\n' "\${PGPASSWORD-}" >> "$RESTORE_TEST_CALLS"
while [ "$#" -gt 0 ]; do
  if [ "$1" = "--output" ]; then shift; : > "$1"; fi
  shift
done
`,
  };
  for (const [name, body] of Object.entries(commands)) {
    const path = join(bin, name);
    writeFileSync(path, body);
    chmodSync(path, 0o700);
  }
  const env = {
    ...process.env,
    PATH: bin + ":" + process.env.PATH,
    PYTHONPATH: resolver + (process.env.PYTHONPATH ? ":" + process.env.PYTHONPATH : ""),
    RESTORE_TEST_ADMIN_URL: "postgresql://test-user:test-password@restore-test.example:5432/postgres?sslmode=require",
    RESTORE_TEST_PRODUCTION_URL: "postgresql://production.example:5432/ika_so?sslmode=require",
    RESTORE_TEST_EXPECTED_HOST: "restore-test.example",
    RESTORE_TEST_EXPECTED_DB: "postgres",
    RESTORE_TEST_EXPECTED_MARKER: marker,
    RESTORE_TEST_MARKER_ACTUAL: marker,
    RESTORE_TEST_CALLS: calls,
    RESTORE_TEST_PROCESS_AUDIT: processAudit,
    PGHOST: "inherited-parent-db.example",
    PGHOSTADDR: "198.51.100.99",
    PGPASSWORD: "inherited-parent-password",
    BACKUP_AGE_IDENTITY: identity,
    RESTORE_TEST_ALLOW_CREATE_DATABASE: "YES_I_UNDERSTAND_THIS_IS_A_DISPOSABLE_TEST_SERVER",
    ...overrides,
  };
  return { root, calls, processAudit, archive, env };
}

test("restore-check.sh respecte la syntaxe Bash", { skip: !hasBash }, () => {
  assert.equal(bash.status, 0, bash.stderr);
});

test("restore-check.sh refuse un hôte différent avant toute connexion PostgreSQL", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_EXPECTED_HOST: "production.example" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /hôte PostgreSQL ne correspond pas/);
    assert.ok(!existsSync(f.calls) || readFileSync(f.calls, "utf8").trim() === "");
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});


test("restore-check.sh refuse une URL de production contenant des identifiants", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_PRODUCTION_URL: "postgresql://prod-user:prod-password@production.example:5432/ika_so?sslmode=require" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /RESTORE_TEST_PRODUCTION_URL doit être sans identifiants/);
    assert.ok(!existsSync(f.calls) || readFileSync(f.calls, "utf8").trim() === "");
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh refuse un hôte identique à la production avant toute connexion PostgreSQL", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_PRODUCTION_URL: "postgresql://restore-test.example:5432/ika_so?sslmode=require" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /serveur de test est identique au serveur de production/);
    assert.ok(!existsSync(f.calls) || readFileSync(f.calls, "utf8").trim() === "");
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh refuse un alias DNS qui pointe vers le même point de terminaison que la production", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_PRODUCTION_URL: "postgresql://prod-alias.example:5432/ika_so?sslmode=require" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /même via un alias DNS/);
    assert.ok(!existsSync(f.calls) || readFileSync(f.calls, "utf8").trim() === "");
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh échoue de façon sûre si la résolution DNS ne permet pas de comparer les serveurs", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_DNS_FAIL: "1" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /résolution DNS indisponible/);
    assert.ok(!existsSync(f.calls) || readFileSync(f.calls, "utf8").trim() === "");
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh conserve la préférence DNS entre IPv6 et IPv4 lors de l'épinglage", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_DUAL_STACK: "1" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.equal(out.status, 0, out.stderr + out.stdout);
    const calls = readFileSync(f.calls, "utf8");
    assert.match(calls, /PGHOSTADDR=2001:db8::10/);
    assert.doesNotMatch(calls, /PGHOSTADDR=192\.0\.2\.10/);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh refuse un marqueur de base incorrect avant CREATE DATABASE", { skip: !hasBash }, () => {
  const f = fixture({ RESTORE_TEST_MARKER_ACTUAL: "IKA_SO_RESTORE_TEST:autre-marqueur-invalide-0000" });
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.notEqual(out.status, 0);
    assert.match(out.stderr, /marqueur de la base PostgreSQL ne correspond pas/);
    assert.doesNotMatch(readFileSync(f.calls, "utf8"), /CREATE DATABASE/);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test("restore-check.sh restaure dans une base temporaire et affiche les volumes métier", { skip: !hasBash }, () => {
  const f = fixture();
  try {
    const out = spawnSync("bash", [script, f.archive], { env: f.env, encoding: "utf8" });
    assert.equal(out.status, 0, out.stderr + out.stdout);
    assert.match(out.stdout, /Utilisateurs : 2/);
    assert.match(out.stdout, /Annonces : 1/);
    assert.match(out.stdout, /Justificatifs : 1/);
    assert.match(out.stdout, /Fichiers stockés : 3/);
    const calls = readFileSync(f.calls, "utf8");
    assert.match(calls, /CREATE DATABASE/);
    const nonPostgresCalls = calls.split("\n").filter((line) =>
      line.startsWith("sha256sum ") || line.startsWith("age ") || line.startsWith("pg_restore args=--list ")
    ).join("\n");
    assert.doesNotMatch(nonPostgresCalls, /test-password|restore-test\.example/);
    assert.match(calls, /DROP DATABASE IF EXISTS/);
    assert.match(calls, /age PGPASSWORD=$/m);
    assert.match(calls, /sha256sum PGPASSWORD=$/m);
    assert.match(calls, /pg_restore args=--list .*PGPASSWORD= PGHOSTADDR=$/m);
    assert.match(calls, /pg_restore args=--exit-on-error .*PGPASSWORD=test-password PGHOSTADDR=192\.0\.2\.10$/m);
    assert.match(calls, /psql args=.*PGHOSTADDR=192\.0\.2\.10/m);
    const processAudit = readFileSync(f.processAudit, "utf8");
    assert.match(processAudit, /python3 RESTORE_TEST_ADMIN_URL= RESTORE_TEST_PRODUCTION_URL= PGHOST= PGPASSWORD=$/m);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});
