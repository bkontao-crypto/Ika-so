import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const main = readFileSync(new URL("../public/js/owner/main.js", import.meta.url), "utf8");
const routes = readFileSync(new URL("../server/routes/index.js", import.meta.url), "utf8");

test("Activité et Audit partagent une entrée canonique, les anciennes routes restent des alias", () => {
  const nav = /const NAV = \[([\s\S]*?)\n\];/.exec(main)?.[1] ?? "";
  assert.match(nav, /\["activity", "pulse", "Activité & audit"/);
  assert.doesNotMatch(nav, /\["audit",/);
  assert.match(main, /audit: \(c\) => activityView\(c, \{ preset: "audit" \}\)/);
  assert.match(main, /audit: "activity"/);
  assert.match(main, /routeId === "audit" \? "activity" : routeId/);
});

test("les lectures de journaux et les réglages du journal de connexions sont privés et non stockés", () => {
  const paths = [
    "/staff/owner/activity/catalog",
    "/staff/owner/activity/summary",
    "/staff/owner/activity/trace",
    "/staff/owner/security-log",
  ];
  for (const path of paths) {
    const line = routes.split("\n").find((entry) => entry.includes(path));
    assert.ok(line, `route absente : ${path}`);
    assert.match(line, /Cache-Control", "private, no-store/);
  }
});
