// Le hook pre-commit doit régénérer l'empreinte du service worker tout seul.
// Sinon la CI s'arrête à « npm run stamp-sw:check » et « npm test » ne tourne jamais.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
const hookSource = join(repo, ".githooks", "pre-commit");
const stampSource = join(repo, "scripts", "stamp-sw.mjs");
const installerSource = join(repo, "scripts", "install-hooks.mjs");

const gitProbe = spawnSync("git", ["--version"], { encoding: "utf8" });
const hasGit = gitProbe.status === 0;

function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} : ${r.stderr || r.stdout}`);
  return r.stdout;
}

/** Dépôt jetable minimal : sw.js, un fichier de SHELL, le hook et stamp-sw. */
function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), "ika-hook-test-"));
  mkdirSync(join(root, "public", "css"), { recursive: true });
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, ".githooks"), { recursive: true });

  writeFileSync(join(root, "public", "index.html"), "<!doctype html><title>t</title>\n");
  writeFileSync(join(root, "public", "css", "a.css"), "body{color:#000}\n");
  writeFileSync(
    join(root, "public", "sw.js"),
    'const VERSION = "ika-so-0000000000";\nconst SHELL = ["/", "/css/a.css"];\n',
  );
  cpSync(stampSource, join(root, "scripts", "stamp-sw.mjs"));
  cpSync(installerSource, join(root, "scripts", "install-hooks.mjs"));
  cpSync(hookSource, join(root, ".githooks", "pre-commit"));

  git(root, ["init", "--quiet"]);
  git(root, ["config", "user.email", "test@example.com"]);
  git(root, ["config", "user.name", "Test"]);
  git(root, ["config", "commit.gpgsign", "false"]);
  return root;
}

test("le hook pre-commit régénère et commite l'empreinte du service worker", { skip: !hasGit }, () => {
  const root = makeRepo();
  try {
    // Installation telle que la fait « npm install » (script prepare).
    const install = spawnSync(process.execPath, [join(root, "scripts", "install-hooks.mjs")], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(install.status, 0, install.stderr);
    assert.equal(git(root, ["config", "core.hooksPath"]).trim(), ".githooks");

    git(root, ["add", "-A"]);
    git(root, ["commit", "--quiet", "-m", "base"]);
    const baseVersion = /const VERSION = "([^"]*)"/.exec(readFileSync(join(root, "public", "sw.js"), "utf8"))[1];

    // Un fichier préchargé change, sans lancer stamp-sw à la main.
    writeFileSync(join(root, "public", "css", "a.css"), "body{color:#111}\n");
    git(root, ["add", "public/css/a.css"]);
    const commit = spawnSync("git", ["commit", "-m", "css"], { cwd: root, encoding: "utf8" });
    assert.equal(commit.status, 0, `${commit.stdout}\n${commit.stderr}`);

    const committed = git(root, ["show", "HEAD:public/sw.js"]);
    const version = /const VERSION = "([^"]*)"/.exec(committed)[1];
    assert.notEqual(version, baseVersion, "l'empreinte doit changer avec le contenu livré");

    // Le fichier régénéré est bien DANS le commit, pas seulement sur le disque.
    assert.equal(git(root, ["status", "--porcelain"]).trim(), "", "l'arbre doit être propre après le commit");

    // Et le contrôle de la CI passe sur ce commit.
    const check = spawnSync(process.execPath, [join(root, "scripts", "stamp-sw.mjs"), "--check"], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(check.status, 0, check.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("le hook ne bloque pas un commit qui ne touche pas public/", { skip: !hasGit }, () => {
  const root = makeRepo();
  try {
    spawnSync(process.execPath, [join(root, "scripts", "install-hooks.mjs")], { cwd: root, encoding: "utf8" });
    git(root, ["add", "-A"]);
    git(root, ["commit", "--quiet", "-m", "base"]);

    writeFileSync(join(root, "notes.txt"), "hors public\n");
    git(root, ["add", "notes.txt"]);
    const commit = spawnSync("git", ["commit", "-m", "notes"], { cwd: root, encoding: "utf8" });
    assert.equal(commit.status, 0, `${commit.stdout}\n${commit.stderr}`);
    assert.equal(git(root, ["status", "--porcelain"]).trim(), "");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("l'installateur ne casse rien hors d'un dépôt git", { skip: !hasGit }, () => {
  const root = mkdtempSync(join(tmpdir(), "ika-hook-nogit-"));
  try {
    mkdirSync(join(root, "scripts"), { recursive: true });
    cpSync(installerSource, join(root, "scripts", "install-hooks.mjs"));
    const r = spawnSync(process.execPath, [join(root, "scripts", "install-hooks.mjs")], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
