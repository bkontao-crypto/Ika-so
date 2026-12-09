import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createSiteHeader } from "../server/services/site-header.js";
import { createHomepageSettings } from "../server/services/homepage-settings.js";
import { createAnalytics } from "../server/services/analytics.js";
import { DEFAULT_HOMEPAGE_SETTINGS } from "../public/js/shared/homepage-defaults.js";

test("les valeurs de repli du serveur sont la source commune de l'accueil", async () => {
  let config = {};
  const db = {
    query: async (sql) => {
      assert.match(sql, /select config from ika_homepage_settings/);
      return [{ config }];
    },
  };
  const service = createHomepageSettings({ db, accounts: {} });
  assert.deepEqual(await service.get(), DEFAULT_HOMEPAGE_SETTINGS);

  config = { titleLine1: "Un titre conservé", pending_image: "/api/media/pending" };
  const result = await service.get();
  assert.equal(result.titleLine1, "Un titre conservé");
  assert.equal(result.image, DEFAULT_HOMEPAGE_SETTINGS.image);
  assert.ok(!Object.hasOwn(result, "pending_image"));
});

test("la publication du logo passe par site-header et conserve la permission contenu.gerer", async () => {
  const values = new Map([
    ["platform_logo", "/media/ancien-logo.png"],
    ["site_header_logo_pending", "/api/media/12345678-1234-1234-1234-123456789abc"],
  ]);
  const writes = [];
  const permissions = [];
  const audits = [];
  let changed = 0;
  const db = {
    query: async (sql, params = []) => {
      if (/^select value from ika_settings/.test(sql)) {
        return values.has(params[0]) ? [{ value: values.get(params[0]) }] : [];
      }
      if (/^insert into ika_settings/.test(sql)) {
        values.set(params[0], params[1]);
        writes.push([params[0], params[1]]);
        return [];
      }
      throw new Error("Requête inattendue dans le test : " + sql);
    },
  };
  const accounts = {
    requirePermission: async (_userId, permission) => permissions.push(permission),
    audit: async (...args) => audits.push(args),
  };
  const service = createSiteHeader({ db, accounts, onChanged: () => { changed += 1; } });

  const result = await service.saveLogo("staff-1", { logoUrl: "/api/media/12345678-1234-1234-1234-123456789abc" });
  assert.equal(result.logoUrl, "/api/media/12345678-1234-1234-1234-123456789abc");
  assert.deepEqual(permissions, ["contenu.gerer"]);
  assert.deepEqual(writes, [
    ["platform_logo", "/api/media/12345678-1234-1234-1234-123456789abc"],
    ["site_header_logo_pending", ""],
  ]);
  assert.equal(changed, 1);
  assert.equal(audits.length, 1);
  assert.equal(audits[0][1], "SITE_LOGO_PUBLISH");
});

test("le service d'en-tête refuse une seconde écriture du logo", async () => {
  const db = { query: async () => [] };
  const accounts = { requirePermission: async () => {}, audit: async () => {} };
  const service = createSiteHeader({ db, accounts });
  await assert.rejects(
    service.save("staff-1", { logoUrl: "/media/autre-logo.png" }),
    /logo se gère dans l’onglet Logo/i,
  );
});

test("le refus du consentement analytique anonymise les événements historiques", async () => {
  const statements = [];
  const db = {
    query: async () => [],
    transaction: async (fn) => fn({
      query: async (sql, params) => { statements.push({ sql, params }); return []; },
    }),
  };
  const analytics = createAnalytics({ db, config: { analytics: { enabled: true } } });
  const result = await analytics.setConsent("user-42", false);
  assert.equal(result.accepted, false);
  assert.equal(statements.length, 2);
  assert.match(statements[0].sql, /insert into ika_analytics_consent/);
  assert.deepEqual(statements[0].params.slice(0, 2), ["user-42", false]);
  assert.match(statements[1].sql, /update ika_analytics_events set user_id = null/);
  assert.deepEqual(statements[1].params, ["user-42"]);
});

test("les vues et routes du Lot 1 n'exposent qu'un éditeur canonique", async () => {
  const read = async (path) => readFile(new URL(path, import.meta.url), "utf8");
  const [customize, header, modules, routes, activations, profile, home, ownerModules, legacyHome, serviceWorker, capabilities] = await Promise.all([
    read("../public/js/owner/v-customize.js"),
    read("../public/js/owner/v-header.js"),
    read("../public/js/owner/v-modules.js"),
    read("../server/routes/index.js"),
    read("../server/services/activations.js"),
    read("../public/js/pages/mon-profil.js"),
    read("../public/js/pages/home-sections.js"),
    read("../public/js/owner/v-modules.js"),
    read("../public/js/pages/home.js"),
    read("../public/sw.js"),
    read("../server/lib/capabilities.js"),
  ]);
  assert.doesNotMatch(customize, /api\("\/staff\/owner\/logo"\)/);
  assert.doesNotMatch(header, /\/staff\/site-header\/logo/);
  assert.match(modules, /api\("\/staff\/site-header\/logo", \{ method: "PUT"/);
  assert.match(routes, /router\.put\("\/staff\/site-header\/logo".*siteHeader\.saveLogo/);
  assert.match(routes, /router\.put\("\/staff\/owner\/logo".*siteHeader\.saveLogo/);
  assert.doesNotMatch(routes, /stats\.saveLogo/);
  assert.match(activations, /key: "onlinePayment"[^\n]*screen: "#\/payment-settings"/);
  assert.match(activations, /key: "starBadge"[^\n]*screen: "#\/star-settings"/);
  assert.match(capabilities, /id: "onlinePayment"[\s\S]{0,300}command: "#\/payment-settings",[\s\S]{0,80}screen: "#\/payment-settings"/);
  assert.match(capabilities, /id: "starBadge"[\s\S]{0,250}command: "#\/star-settings",[\s\S]{0,80}screen: "#\/star-settings"/);
  assert.doesNotMatch(activations, /key: "onlinePayment"[^\n]*screen: "#\/payments"/);
  assert.doesNotMatch(activations, /key: "starBadge"[^\n]*screen: "#\/trust"/);
  assert.equal((profile.match(/method: "PUT", body: \{ accepted: consent\.accepted !== true \}/g) ?? []).length, 1);
  assert.match(home, /DEFAULT_HOMEPAGE_SETTINGS as DEFAULT_HERO/);
  assert.match(legacyHome, /DEFAULT_HOMEPAGE_SETTINGS as DEFAULT_HOME_HERO_CONFIG/);
  assert.match(ownerModules, /DEFAULT_HOMEPAGE_SETTINGS/);
  assert.match(serviceWorker, /"\/js\/shared\/homepage-defaults\.js"/);
});
