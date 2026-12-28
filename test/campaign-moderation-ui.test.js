import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
test("le parcours annonceur est relié aux routes de campagne existantes", async () => {
  const [app, page, profile, routes, moderation] = await Promise.all([read("public/js/app.js"), read("public/js/pages/campaigns.js"), read("public/js/pages/mon-profil.js"), read("server/routes/index.js"), read("server/services/campaign-moderation.js")]);
  assert.match(app, /mes-campagnes-publicitaires/);
  assert.match(page, /\/me\/sponsored-campaigns/);
  assert.match(page, /\/resubmit/);
  assert.match(page, /value: initial\.content \|\| ""/);
  assert.match(page, /content: row\.content/);
  assert.match(page, /placement: row\.sponsored_placement/);
  assert.match(moderation, /c\.content, c\.listing_id, c\.image_url/);
  assert.match(page, /sponsored-campaign-cases/);
  assert.match(page, /row\.can_renew === true/);
  assert.match(page, /Campagne expirée — choisissez une nouvelle durée/);
  assert.match(page, /type: "file"/);
  assert.match(page, /\["VIDEO", "Vidéo publicitaire"\]/);
  assert.match(moderation, /new Set\(\["IMAGE", "BANNER", "SPONSORED_POST", "VIDEO"\]\)/);
  assert.ok(moderation.includes('["INTERNAL", "EXTERNAL", "PHONE", "WHATSAPP"].includes(destinationType)'));
  assert.match(moderation, /Saisissez un numéro valide/);
  assert.match(page, /DESTINATIONS/);
  assert.match(page, /imageData/);
  assert.match(page, /Options avancées/);
  assert.match(page, /uploadCampaignVideo/);\n  assert.match(page, /Joindre la vidéo/);
  assert.match(page, /poster est obligatoire/);
  assert.match(routes, /campaignModeration\.attachVideo/);
  assert.doesNotMatch(page, /name: "imageUrl"/);
  assert.match(profile, /Mes campagnes publicitaires/);
  const legacyCreate = routes.slice(routes.indexOf('router.post("/me/campaigns"'), routes.indexOf('router.get("/staff/economy/agency-plans"'));
  assert.match(legacyCreate, /campaignModeration\.submit/);
  assert.match(legacyCreate, /campaignModeration\.createSponsorshipOrder/);
  assert.doesNotMatch(legacyCreate, /agencySubscriptions\.createCampaign|agencySubscriptions\.createSponsorshipOrder/);
});
test("la file de modération utilise la permission modération et les endpoints protégés", async () => {
  const [view, shell, access] = await Promise.all([read("public/js/owner/v-modules.js"), read("public/js/owner/main.js"), read("server/services/owner-delegations.js")]);
  assert.match(view, /export const campaignsView/);
  assert.match(view, /Vidéo complémentaire/);
  assert.match(view, /\/staff\/sponsored-campaigns/);
  assert.match(view, /appeal\/decision/);
  assert.match(shell, /campaigns: M\.campaignsView/);
  assert.match(access, /campaigns: "moderation"/);
});


test("la file admin ouvre et met en évidence le dossier ciblé par une notification", async () => {
  const view = await read("public/js/owner/v-modules.js");
  assert.match(view, /new URLSearchParams\(location\.hash\.split\("\?"\)\[1\] \|\| ""\)\.get\("case"\)/);
  assert.match(view, /Ouvrir ce dossier/);
  assert.match(view, /data-case-id/);
  assert.match(view, /scrollIntoView/);
});
