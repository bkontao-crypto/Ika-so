import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createStats } from "../server/services/stats.js";

function fakeDb() {
  const calls = [];
  const query = async (sql, params = []) => {
    calls.push({ sql, params });
    if (/select c\.id from ika_campaigns/.test(sql)) return [{ id: "campaign-1" }];
    if (/event_type = 'CLICK'/.test(sql)) return [{ id: 1 }];
    return [];
  };
  return { calls, query, transaction: async (fn) => fn({ query }) };
}

test("un message interne réellement enregistré est attribué sans stocker son contenu ni l'identité", async () => {
  const db = fakeDb();
  const stats = createStats({ db, accounts: {} });
  const visitorHash = "a".repeat(64);
  const recorded = await stats.recordSponsoredContact("campaign-1", "listing-1", "MESSAGE", visitorHash);

  assert.equal(recorded, true);
  const insert = db.calls.find(({ sql }) => /insert into ika_campaign_events/.test(sql));
  assert.ok(insert);
  assert.equal(insert.params[0], "campaign-1");
  assert.equal(insert.params[1], "MESSAGE_SENT");
  assert.equal(insert.params[2], visitorHash);
  assert.deepEqual(JSON.parse(insert.params[3]), { channel: "MESSAGE" });
  assert.ok(db.calls.some(({ sql, params }) => /event_type = 'CLICK'/.test(sql) && params[0] === "campaign-1" && params[1] === visitorHash), "l'attribution exige un clic antérieur du même navigateur");
  assert.equal(db.calls.some(({ sql }) => /pg_advisory_xact_lock/.test(sql)), false, "un message réel ne doit pas être dédupliqué comme un clic");
});

test("l'attribution du message ne se déclenche qu'après l'envoi et reçoit l'identifiant de campagne", () => {
  const route = readFileSync(new URL("../server/routes/index.js", import.meta.url), "utf8");
  const page = readFileSync(new URL("../public/js/pages/listing.js", import.meta.url), "utf8");
  const migration = readFileSync(new URL("../migrations/147_campaign_events.sql", import.meta.url), "utf8");
  const metrics = readFileSync(new URL("../server/services/campaign-moderation.js", import.meta.url), "utf8");
  const dashboard = readFileSync(new URL("../public/js/pages/campaigns.js", import.meta.url), "utf8");
  assert.match(route, /await engagement\.sendToListing[\s\S]*?stats\.recordSponsoredContact\(attributedCampaign, id\(req\), "MESSAGE"/);
  assert.match(page, /body: \{ body: msg\.value, campaignId \}/);
  assert.match(migration, /'MESSAGE_SENT'/);
  assert.match(metrics, /as attributed_messages[\s\S]*?messagesSent:/);
  assert.match(dashboard, /data\.conversions\.messagesSent/);
});
