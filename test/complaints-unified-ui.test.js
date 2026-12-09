import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ownerUi = await readFile(new URL("../public/js/owner/v-modules.js", import.meta.url), "utf8");
const routes = await readFile(new URL("../server/routes/index.js", import.meta.url), "utf8");
const stats = await readFile(new URL("../server/services/stats.js", import.meta.url), "utf8");

const section = (source, start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.notEqual(from, -1, `Section introuvable : ${start}`);
  assert.notEqual(to, -1, `Fin de section introuvable : ${end}`);
  return source.slice(from, to);
};

test("Lot 3 : les signalements ne sont plus affichés dans Annonces ni Confiance", () => {
  const listings = section(ownerUi, "export const listingsView", "// ---------- Permissions du personnel");
  const trust = section(ownerUi, "export const trustView", "export const complaintsView");
  assert.doesNotMatch(listings, /d\.reports|staff\/reports\//);
  assert.match(listings, /href: "#\/complaints"/);
  assert.doesNotMatch(trust, /commentReports|userReports|reviewReports/);
  assert.match(trust, /blacklistPanel/);
  assert.match(trust, /Alertes de confiance/);
});

test("Lot 3 : la file unique filtre les quatre catégories et les statuts de dossiers", () => {
  const complaints = section(ownerUi, "export const complaintsView", "async function openComplaint");
  for (const label of ["Annonces", "Personnes", "Commentaires", "Avis"]) assert.ok(complaints.includes(label));
  assert.match(complaints, /Filtrer les dossiers d'annonces par statut/);
  assert.match(complaints, /IN_PROGRESS/);
  assert.match(complaints, /staff\/owner\/complaints/);
  assert.match(complaints, /staff\/user-reports/);
  assert.match(complaints, /staff\/comments/);
  assert.match(complaints, /staff\/reviews/);
});

test("Lot 3 : les endpoints d'action sont gardés par le module correspondant et les services", () => {
  assert.match(routes, /reviews\.hide\(await requireOwnerModule\(req, "complaints"\)/);
  assert.match(routes, /moderation\.dismissReport\(staffId, id\(req\)\)/);
  assert.match(routes, /const staffId = await requireOwnerModule\(req, "complaints"\);[\s\S]{0,120}moderation\.dismissReport/);
  assert.match(routes, /trust\.closeAlert\(await requireTrustAccess\(req\)/);
  assert.match(routes, /Cache-Control", "no-store"[\s\S]{0,180}stats\.complaintsOverview/);
});

test("Lot 3 : le résumé des réclamations exige la permission de modération, pas analytics.read", () => {
  const overview = section(stats, "async complaintsOverview(userId)", "async autoBackup");
  assert.match(overview, /requirePermission\(userId, "moderation\.review"\)/);
  assert.doesNotMatch(overview, /analytics\.read/);
});
