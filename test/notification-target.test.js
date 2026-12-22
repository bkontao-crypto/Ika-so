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

test("« Campagne reçue » : le personnel ouvre le centre d'administration, l'annonceur son suivi", () => {
  for (const kind of ["CAMPAIGN_SUBMITTED", "CAMPAIGN_RESUBMITTED", "CAMPAIGN_DECISION", "CAMPAIGN_APPEAL_DECISION"]) {
    const note = { kind, link: "#/mes-campagnes-publicitaires?case=case-7" };
    for (const staffRole of ["MODERATOR", "ADMIN", "SUPERADMIN"]) {
      assert.equal(notificationTarget(note, { staffRole }), "/owner.html#/campaigns?case=case-7");
    }
    for (const staffRole of ["USER", null, undefined]) {
      assert.equal(notificationTarget(note, { staffRole }), "#/mes-campagnes-publicitaires?case=case-7");
    }
  }
});

test("anciennes alertes « Campagne reçue » (lien « #/ », sans dossier) : même règle par rôle", () => {
  const old = { kind: "CAMPAIGN_SUBMITTED", link: "#/" };
  assert.equal(notificationTarget(old, { staffRole: "SUPERADMIN" }), "/owner.html#/campaigns");
  assert.equal(notificationTarget(old, { staffRole: "USER" }), "#/mes-campagnes-publicitaires");
  assert.equal(notificationTarget(old), "#/mes-campagnes-publicitaires");
});
