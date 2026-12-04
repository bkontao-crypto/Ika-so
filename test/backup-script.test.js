import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/backup.sh", import.meta.url));
const bash = spawnSync("bash", ["-n", script], { encoding: "utf8" });
const hasBash = bash.error == null;
const pythonProbe = spawnSync("python3", ["-c", "import sys; print(sys.executable)"], { encoding: "utf8" });
const pythonExecutable = pythonProbe.status === 0 ? pythonProbe.stdout.trim() : "python3";

test("backup.sh ne transmet jamais l'URL PostgreSQL aux commandes système", { skip: !hasBash }, () => {
  const root = mkdtempSync(join(tmpdir(), "ika-backup-script-test-"));
  try {
    const bin = join(root, "bin");
    mkdirSync(bin);
    const calls = join(root, "calls.log");
    const processAudit = join(root, "process-audit.log");
    const commands = {
      python3: `#!/bin/sh
printf 'python3 DATABASE_URL=%s\\n' "\${DATABASE_URL-}" >> "$BACKUP_TEST_PROCESS_AUDIT"
exec ${JSON.stringify(pythonExecutable)} "$@"
`,
      pg_dump: `#!/bin/sh
printf 'pg_dump %s PGPASSWORD=%s PGHOSTADDR=%s\\n' "$*" "\${PGPASSWORD-}" "\${PGHOSTADDR-}" >> "$BACKUP_TEST_CALLS"
for arg in "$@"; do case "$arg" in --file=*) file=$(printf '%s' "$arg" | cut -d= -f2-); : > "$file";; esac; done
`,
      pg_restore: `#!/bin/sh
printf 'pg_restore %s PGPASSWORD=%s PGHOSTADDR=%s\\n' "$*" "\${PGPASSWORD-}" "\${PGHOSTADDR-}" >> "$BACKUP_TEST_CALLS"
exit 0
`,
      age: `#!/bin/sh
printf 'age %s\\n' "$*" >> "$BACKUP_TEST_CALLS"
while [ "$#" -gt 0 ]; do
  if [ "$1" = "--output" ]; then shift; printf "encrypted-fixture" > "$1"; fi
  shift
done
`,
      sha256sum: `#!/bin/sh
printf 'sha256-fixture  %s\\n' "$1"
`,
      rclone: `#!/bin/sh
printf 'rclone %s PGPASSWORD=%s\\n' "$*" "\${PGPASSWORD-}" >> "$BACKUP_TEST_CALLS"
exit 0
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
      DATABASE_URL: "postgresql://test-user:test-password@database-test.example:5432/ika_so?sslmode=require",
      PGHOSTADDR: "198.51.100.99",
      BACKUP_REMOTE: "r2:ika-so-test/backups",
      BACKUP_AGE_RECIPIENT: "age1testrecipient",
      BACKUP_TEST_CALLS: calls,
      BACKUP_TEST_PROCESS_AUDIT: processAudit,
    };
    const out = spawnSync("bash", [script], { env, encoding: "utf8" });
    assert.equal(out.status, 0, [out.stderr, out.stdout, readFileSync(calls, "utf8")].filter(Boolean).join("\\n"));
    assert.match(out.stdout, /SAUVEGARDE CHIFFRÉE ET VÉRIFIÉE/);
    const log = readFileSync(calls, "utf8");
    const argumentLog = log.split("\n").map((line) => line.replace(/ PGPASSWORD=.*$/, "")).join("\n");
    assert.doesNotMatch(argumentLog, /test-password|database-test\.example/);
    assert.match(log, /pg_dump .*PGPASSWORD=test-password PGHOSTADDR=$/m);
    assert.match(log, /pg_restore --list .*PGPASSWORD= PGHOSTADDR=$/m);
    assert.match(log, /rclone/);
    assert.match(log, /PGPASSWORD=$/m);
    assert.match(readFileSync(processAudit, "utf8"), /python3 DATABASE_URL=$/m);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
