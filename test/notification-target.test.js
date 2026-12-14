import test from "node:test";
import assert from "node:assert/strict";
import { notificationTarget } from "../public/js/core/notification-target.js";

test("les notifications de modération ouvrent le dossier indiqué", () => {
  for (const kind of ["CAMPAIGN_REVIEW", "CAMPAIGN_APPEAL", "CAMPAIGN_APPEAL_ESCALATED"]) {
    assert.equal(notificationTarget({ kind, link: "/owner.html#/campaigns?case=case-42" }), "/owner.html#/campaigns?case=case-42");
  }
});

test("les anciennes notifications sans identifiant ouvrent la file des campagnes", () => {
  for (const kind of ["CAMPAIGN_REVIEW", "CAMPAIGN_APPEAL", "CAMPAIGN_APPEAL_ESCALATED"]) {
    assert.equal(notificationTarget({ kind, link: "/owner#/requests" }), "/owner.html#/campaigns");
  }
});

test("les autres notifications conservent leur destination existante", () => {
  assert.equal(notificationTarget({ kind: "MESSAGE", link: "#/boite/thread-1" }), "#/boite/thread-1");
  assert.equal(notificationTarget({ kind: "SEARCH_MATCH", link: "#/annonce/listing-1" }), "#/annonce/listing-1");
  assert.equal(notificationTarget({ kind: "INFO", link: null }), "");
});
