import { test } from "node:test";
import assert from "node:assert/strict";
import { sortValue, toCsv } from "../public/js/owner/table-utils.js";

test("export CSV : séparateur « ; », guillemets doublés et formules neutralisées", () => {
  const csv = toCsv([["Nom", "Note"], ['=HYPERLINK("x")', "+223"], ["a;b", 'dit "oui"']]);
  assert.ok(csv.startsWith("\ufeff"));
  assert.deepEqual(csv.slice(1).split("\r\n"), ['"Nom";"Note"', `"'=HYPERLINK(""x"")";"'+223"`, '"a;b";"dit ""oui"""']);
});

test("tri : dates, anciennetés, montants puis texte", () => {
  assert.ok(sortValue("23 déc. 2026, 07:19") < sortValue("25 déc. 2026, 01:06"));
  assert.ok(sortValue("il y a 3 j") < sortValue("il y a 2 h"));
  assert.equal(sortValue("200 000 FCFA"), 200000);
  assert.equal(typeof sortValue("Bien 33"), "string");
});
