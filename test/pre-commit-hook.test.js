// Vérifie le hook sur l'index Git, sans écraser les modifications non indexées.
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
const packageJson = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));

const gitProbe = spawnSync("git", ["--version"], { encoding: "utf8" });
const hasGit = gitProbe.status === 0;

function git(cwd, args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} : ${r.stderr || r.stdout}`);
  return r.stdout;
}

function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), "ika-hook-test-"));
  mkdirSync(join(root, "public", "css"), { recursive: true });
  mkdirSync(join(root, "public", "media"), { recursive: true });
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, ".githooks"), { recursive: true });
  writeFileSync(join(root, "public", "index.html"), "<!doctype html><title>t</title>\n");
  writeFileSync(join(root, "public", "css", "a.css"), "body{color:#000}\n");
  writeFileSync(join(root, "public", "media", "a.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]));
  writeFileSync(join(root, "public", "sw.js"), 'const VERSION = "ika-so-0000000000";\nconst SHELL = ["/", "/css/a.css", "/media/a.png"];\n');
  cpSync(stampSource, join(root, "scripts", "stamp-sw.mjs"));
  cpSync(installerSource, join(root, "scripts", "install-hooks.mjs"));
  cpSync(hookSource, join(root, ".githooks", "pre-commit"));
  git(root, ["init", "--quiet"]);
  git(root, ["config", "user.email", "test@example.com"]);
  git(root, ["config", "user.name", "Test"]);
  git(root, ["config", "commit.gpgsign", "false"]);
  return root;
}

function installHook(root) {
  const r = spawnSync(process.execPath, [join(root, "scripts", "install-hooks.mjs")], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(root, ["config", "core.hooksPath"]).trim(), ".githooks");
}

test("npm install/ci ne déclenche plus l'installation automatique du hook", () => {
  assert.equal(packageJson.scripts.prepare, undefined);
  assert.equal(packageJson.scripts["hooks:install"], "node scripts/install-hooks.mjs");
});

test("le hook calcule depuis les blobs indexés et préserve les modifications non indexées", { skip: !hasGit }, () => {
  const root = makeRepo();
  try {
    installHook(root);
    git(root, ["add", "-A"]);
    const base = spawnSync("git", ["commit", "--quiet", "-m", "base"], { cwd: root, encoding: "utf8" });
    assert.equal(base.status, 0, base.stderr);
    const baseVersion = /const VERSION = "([^"]*)"/.exec(git(root, ["show", "HEAD:public/sw.js"]))[1];

    writeFileSync(join(root, "public", "css", "a.css"), "body{color:#111}\n");
    const stagedImage = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x01, 0x02]);
    writeFileSync(join(root, "public", "media", "a.png"), stagedImage);
    git(root, ["add", "public/css/a.css", "public/media/a.png"]);

    writeFileSync(join(root, "public", "css", "a.css"), "body{color:#222}\n");
    writeFileSync(join(root, "public", "media", "a.png"), Buffer.from([0x00, 0xfe, 0x80, 0x01]));
    writeFileSync(join(root, "public", "sw.js"), 'const VERSION = "unstaged-edit";\nconst SHELL = ["/", "/css/a.css", "/media/a.png"];\n');

    const commit = spawnSync("git", ["commit", "-m", "staged assets"], { cwd: root, encoding: "utf8" });
    assert.equal(commit.status, 0, `${commit.stdout}\n${commit.stderr}`);

    const committedCss = git(root, ["show", "HEAD:public/css/a.css"]);
    const committedImage = spawnSync("git", ["show", "HEAD:public/media/a.png"], { cwd: root }).stdout;
    const committedSw = git(root, ["show", "HEAD:public/sw.js"]);
    const version = /const VERSION = "([^"]*)"/.exec(committedSw)[1];
    assert.equal(committedCss, "body{color:#111}\n");
    assert.deepEqual(committedImage, stagedImage);
    assert.notEqual(version, baseVersion);
    assert.equal(readFileSync(join(root, "public", "css", "a.css"), "utf8"), "body{color:#222}\n");
    assert.deepEqual(readFileSync(join(root, "public", "media", "a.png")), Buffer.from([0x00, 0xfe, 0x80, 0x01]));
    assert.match(readFileSync(join(root, "public", "sw.js"), "utf8"), /unstaged-edit/);
    assert.match(git(root, ["status", "--porcelain"]), /public\/css\/a\.css/);
    assert.match(git(root, ["status", "--porcelain"]), /public\/media\/a\.png/);
    assert.match(git(root, ["status", "--porcelain"]), /public\/sw\.js/);

    const check = spawnSync(process.execPath, [join(root, "scripts", "stamp-sw.mjs"), "--staged", "--check"], { cwd: root, encoding: "utf8" });
    assert.equal(check.status, 0, check.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("un commit hors de public/ n'est pas bloqué", { skip: !hasGit }, () => {
  const root = makeRepo();
  try {
    installHook(root);
    git(root, ["add", "-A"]);
    const base = spawnSync("git", ["commit", "--quiet", "-m", "base"], { cwd: root, encoding: "utf8" });
    assert.equal(base.status, 0, base.stderr);
    writeFileSync(join(root, "notes.txt"), "hors public\n");
    git(root, ["add", "notes.txt"]);
    const commit = spawnSync("git", ["commit", "-m", "notes"], { cwd: root, encoding: "utf8" });
    assert.equal(commit.status, 0, `${commit.stdout}\n${commit.stderr}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("l'installateur ne casse rien hors d'un dépôt git", { skip: !hasGit }, () => {
  const root = mkdtempSync(join(tmpdir(), "ika-hook-nogit-"));
  try {
    mkdirSync(join(root, "scripts"), { recursive: true });
    cpSync(installerSource, join(root, "scripts", "install-hooks.mjs"));
    const r = spawnSync(process.execPath, [join(root, "scripts", "install-hooks.mjs")], { cwd: root, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
