import test from "node:test";
import assert from "node:assert/strict";
import { campaignLocation } from "../public/js/components/campaign-location.js";

test("page de diffusion d'une campagne", () => {
  assert.equal(campaignLocation({ sponsored_placement: "CATEGORY", sponsored_category: "Maison" }), "#/annonces?category=Maison");
  assert.equal(campaignLocation({ sponsored_placement: "CITY", sponsored_city: "Kati" }), "#/annonces?zone=Kati");
  assert.equal(campaignLocation({ sponsored_placement: null }), "#/");
  assert.equal(campaignLocation({ sponsored_placement: "CITY", sponsored_city: "Sikasso" }), null);
});
