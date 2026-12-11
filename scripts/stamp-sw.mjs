// Version automatique du cache hors connexion : empreinte des fichiers préchargés + de sw.js.
// Mode normal : lit le répertoire de travail (npm run stamp-sw / npm run stamp-sw:check).
// Mode --staged : calcule exclusivement depuis l'index Git et met à jour l'entrée index de sw.js.
// Le mode staged protège les modifications non indexées et ne réécrit pas le fichier de travail.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = join(ROOT, "public");
const VERSION_LINE = /^const VERSION = "[^"]*";$/m;

function shellPaths(sw) {
  const block = /const SHELL = \[([\s\S]*?)\];/.exec(sw);
  if (!block) throw new Error("Liste SHELL introuvable dans sw.js.");
  return [...block[1].matchAll(/"(\/[^"]*)"/g)].map((m) => m[1]);
}

function assetPath(path) {
  if (!path.startsWith("/") || path.includes("\\") || path.split("/").includes("..")) {
    throw new Error(`Chemin SHELL invalide : ${path}`);
  }
  return path === "/" ? "index.html" : path.slice(1);
}

function replaceVersion(sw, version) {
  if (!VERSION_LINE.test(sw)) throw new Error("Ligne VERSION introuvable dans sw.js.");
  return sw.replace(VERSION_LINE, `const VERSION = "${version}";`);
}

function computeVersionFromSources(sw, readAsset) {
  const paths = shellPaths(sw);
  const hash = createHash("sha256");
  hash.update(sw.replace(VERSION_LINE, 'const VERSION = "";'));
  for (const path of paths) {
    hash.update(`\n${path}\n`);
    hash.update(readAsset(path));
  }
  return `ika-so-${hash.digest("hex").slice(0, 10)}`;
}

export function computeVersion(publicDir = PUBLIC) {
  const sw = readFileSync(join(publicDir, "sw.js"), "utf8");
  return computeVersionFromSources(sw, (path) => readFileSync(join(publicDir, assetPath(path))));
}

export function currentVersion(publicDir = PUBLIC) {
  const m = /^const VERSION = "([^"]*)";$/m.exec(readFileSync(join(publicDir, "sw.js"), "utf8"));
  return m ? m[1] : null;
}

function git(args, input = null, bufferOutput = false) {
  const result = spawnSync("git", args, {
    cwd: ROOT,
    encoding: input !== null || bufferOutput ? null : "utf8",
    input,
  });
  if (result.status !== 0) {
    const stderr = result.stderr?.toString?.() ?? "";
    throw new Error(`git ${args.join(" ")} : ${stderr.trim() || "commande impossible"}`);
  }
  return result.stdout;
}

function readIndexFile(path) {
  return git(["show", `:${path}`], null, true);
}

function stagedVersion({ check }) {
  const sw = readIndexFile("public/sw.js").toString("utf8");
  const expected = computeVersionFromSources(sw, (path) => readIndexFile(`public/${assetPath(path)}`));
  const actual = /^const VERSION = "([^"]*)";$/m.exec(sw)?.[1] ?? null;

  if (actual === expected) {
    console.log(`[sw] index à jour : ${actual}`);
    return;
  }
  if (check) {
    console.error(`[sw] index périmé : ${actual} (attendue ${expected}).`);
    process.exitCode = 1;
    return;
  }

  const updated = Buffer.from(replaceVersion(sw, expected), "utf8");
  const indexEntry = git(["ls-files", "--stage", "--", "public/sw.js"]).trim();
  const mode = /^(\d{6}) [a-f0-9]+ 0\tpublic\/sw\.js$/.exec(indexEntry)?.[1];
  if (!mode) throw new Error("public/sw.js absent de l'index Git ; ajoutez-le avant le commit.");
  const blob = git(["hash-object", "-w", "--stdin"], updated).toString("utf8").trim();
  git(["update-index", "--cacheinfo", `${mode},${blob},public/sw.js`]);
  console.log(`[sw] index : ${actual} -> ${expected} (fichier de travail préservé)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.includes("--staged")) {
    stagedVersion({ check: args.includes("--check") });
  } else {
    const expected = computeVersion();
    const actual = currentVersion();
    if (args.includes("--check")) {
      if (actual !== expected) {
        console.error(`[sw] version périmée : ${actual} (attendue ${expected}). Lancez « npm run stamp-sw ».`);
        process.exit(1);
      }
      console.log(`[sw] version à jour : ${actual}`);
    } else if (actual === expected) {
      console.log(`[sw] déjà à jour : ${actual}`);
    } else {
      const path = join(PUBLIC, "sw.js");
      writeFileSync(path, replaceVersion(readFileSync(path, "utf8"), expected));
      console.log(`[sw] ${actual} -> ${expected}`);
    }
  }
}
