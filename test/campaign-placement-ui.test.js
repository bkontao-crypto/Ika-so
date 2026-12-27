import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");

test("les pages publiques réutilisent la diffusion sponsorisée côté serveur", async () => {
  const paths = ["public/js/pages/decouvrir.js", "public/js/pages/annonceurs.js", "public/js/pages/partners.js", "public/js/pages/listing.js", "public/js/pages/localisation.js"];
  const pages = await Promise.all(paths.map(read)); for (const page of pages) assert.match(page, /sponsoredPlacement/);
  const helper = await read("public/js/components/sponsored-placement.js");
  assert.match(helper, /\/campaigns\/sponsored/); assert.match(helper, /RECOMMENDATIONS/);
  assert.match(helper, /noopener noreferrer sponsored/); assert.match(helper, /PUBLICITÉ SPONSORISÉE/);
  assert.match(helper, /country, city, commune, neighborhood, category/);
  const backend = await read("server/services/stats.js");
  assert.match(backend, /ika_campaign_visitor_impressions/);
  assert.match(backend, /impressions_count asc, c.last_shown_at asc/);
  assert.match(backend, /sponsored_commune/);
  assert.match(backend, /target.audience/);
  assert.match(backend, /interval '24 hours'/);
  assert.match(backend, /ceil\(3\.0 \/ greatest\(1, ac\.total\)\)/);
  assert.match(backend, /enabledPlacements = null/);
  assert.match(backend, /filter\(\(item\) => enabled\.has\(item\)\)/);
  assert.match(backend, /ika_campaign_visitor_impressions/);
  const moderation = await read("server/services/campaign-moderation.js");
  assert.match(moderation, /normalizeAudience/);
  assert.match(moderation, /sponsored_country/);
  const advertiserForm = await read("public/js/pages/campaigns.js");
  assert.match(advertiserForm, /audienceContexts/);
  assert.match(advertiserForm, /audienceCategories/);
});

test("une fiche n’affiche pas de publicité qui renvoie vers elle-même", async () => {
  assert.match(await read("public/js/pages/listing.js"), /excludeListing: item\.id/);
  assert.match(await read("public/js/components/sponsored-placement.js"), /row\.listing\?\.id === excludeListing/);
});

test("les accès annonceur personnel et professionnel ouvrent le même espace de campagnes", async () => {
  const [profile, agency, campaigns] = await Promise.all([read("public/js/pages/mon-profil.js"), read("public/js/pages/agency.js"), read("public/js/pages/campaigns.js")]);
  assert.match(profile, /#\/mes-campagnes-publicitaires/); assert.match(agency, /#\/mes-campagnes-publicitaires/);
  assert.match(campaigns, /\/me\/sponsored-campaigns/);
});

test("les pages Acheter/Louer/Terrains et l’accueil conservent leur diffusion contextuelle existante", async () => {
  const [home, homeSections] = await Promise.all([read("public/js/pages/home.js"), read("public/js/pages/home-sections.js")]);
  assert.match(home, /campaigns\/sponsored/); assert.match(home, /CATEGORY/); assert.match(homeSections, /campaigns\/sponsored/);
  assert.match(home, /À la une/); assert.match(home, /Publicité/); assert.match(homeSections, /À la une/);
});


test("le Superadmin peut couper séparément les emplacements publicitaires existants", async () => {
  const [customize, routes, sidebar] = await Promise.all([read("public/js/owner/v-customize.js"), read("server/routes/index.js"), read("public/js/components/sidebar-ads.js")]);
  assert.match(customize, /Emplacements publicitaires/);
  assert.match(customize, /sponsored_placements/);
  assert.match(customize, /LISTING_DETAIL: true/);
  assert.match(customize, /Page — Acheter/);
  assert.match(routes, /placementSettings\?\.surfaces\?\.\[surface\] === false/);
  assert.match(sidebar, /LISTING_DETAIL/);
  assert.match(sidebar, /ADVERTISERS/);
  assert.match(sidebar, /context=\$\{surface\}/);
  assert.match(customize, /HOMEPAGE: true, CITY: true, NEIGHBORHOOD: true, CATEGORY: true, RECOMMENDATIONS: true/);
  assert.match(routes, /placementSettings\?\.sponsored\?\.\[placement\] === false/);
  assert.match(routes, /placementSettings\?\.sidebar\?\.\[placement\] === false/);
  assert.match(routes, /placementSettings\?\.sidebar\?\.home !== false/);
  assert.match(routes, /placementSettings\?\.sidebar\?\.annonces !== false/);
});


test("les clics sponsorisés sont enregistrés avant la redirection et restent pseudonymisés", async () => {
  const [routes, stats, migration, rollback, helper] = await Promise.all([
    read("server/routes/index.js"), read("server/services/stats.js"),
    read("migrations/147_campaign_events.sql"), read("scripts/rollback/147_campaign_events_down.sql"),
    read("public/js/components/sponsored-placement.js"),
  ]);
  assert.match(routes, /campaigns\/sponsored\/:id\/click/);
  assert.match(routes, /stats\.recordSponsoredClick/);
  assert.match(stats, /ika_campaign_events/);
  assert.match(stats, /visitor_hash/);
  assert.match(stats, /destinationType/);
  assert.match(stats, /recordSponsoredContact/);
  assert.match(stats, /CONTACT_CLICK/);
  assert.match(helper, /row\.listing\?\.id === excludeListing/);
  assert.match(migration, /create table if not exists ika_campaign_events/);
  assert.match(migration, /WHATSAPP_CLICK/);
  assert.match(rollback, /delete from _migrations where name = '147_campaign_events\.sql'/);
});


test("les annonceurs consultent leurs statistiques et téléchargent des rapports", async () => {
  const [routes, service, page] = await Promise.all([
    read("server/routes/index.js"), read("server/services/campaign-moderation.js"), read("public/js/pages/campaigns.js"),
  ]);
  assert.match(routes, /sponsored-campaigns\/:id\/metrics/);
  assert.match(routes, /metrics\.csv/);
  assert.match(routes, /metrics\.xlsx/);
  assert.match(routes, /buildXlsx\(/);
  assert.match(routes, /metrics\.pdf/);
  assert.match(routes, /buildPdf\(/);
  assert.match(service, /count\(distinct visitor_hash\)/);
  assert.match(service, /external_clicks/);
  assert.match(page, /Voir les statistiques/);
  assert.match(page, /Appliquer la période/);
  assert.match(page, /new URLSearchParams\(\{ from, to \}\)/);
  assert.match(page, /Exporter CSV/);
  assert.match(page, /Exporter Excel/);
  assert.match(page, /Contacts initiés/);
  const listing = await read("public/js/pages/listing.js");
  assert.match(listing, /campaignId/);
  assert.match(page, /Rapport PDF/);
  assert.match(page, /data\.definitions\.conversions/);
});


test("l'accueil dispose des trois zones publicitaires et partenaires, y compris le repli mobile", async () => {
  const home = await read("public/js/pages/home-sections.js");
  assert.match(home, /withColumns\(/);
  assert.match(home, /sidebarAds\(\{ column: "left", placement: "home" \}\)/);
  assert.match(home, /boostedPartners\(\)/);
  assert.match(home, /boostedPartners\(\{ inline: true \}\)/);
});

test("les rapports annonceur proposent CSV, Excel et PDF sans inventer un budget restant", async () => {
  const routes = await read("server/routes/index.js");
  const service = await read("server/services/campaign-moderation.js");
  const ui = await read("public/js/pages/campaigns.js");
  for (const format of ["csv", "xlsx", "pdf"]) {
    assert.match(routes, new RegExp("metrics\\." + format));
    assert.match(ui, new RegExp("exportUrl\\(\"" + format + "\"\\)"));
  }
  assert.match(service, /remainingBudget: null/);
  assert.match(service, /Aucun budget prévisionnel ou solde restant n'est enregistré/);
  assert.match(routes, /Budget restant.*Non défini dans le modèle actuel/);
});
