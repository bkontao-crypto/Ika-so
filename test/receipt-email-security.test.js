import test from "node:test";
import assert from "node:assert/strict";
import { formatReceiptEmail } from "../server/lib/receipt-email.js";

test("reçu HTML : échappe les champs de contenu non fiables", () => {
  const receipt = formatReceiptEmail({
    reference: 'REF"><img src=x onerror=alert(1)>',
    amountXof: 5000,
    offerName: "<script>alert(1)</script>",
    date: new Date("2026-12-05T10:00:00Z"),
    userName: "<svg onload=alert(1)>",
  });
  assert.doesNotMatch(receipt.html, /<script|<svg|<img/i);
  assert.match(receipt.html, /&lt;script&gt;/);
  assert.match(receipt.html, /&lt;svg/);
  assert.match(receipt.html, /&quot;&gt;/);
});

test("reçu HTML : refuse les URL dangereuses et échappe les URL HTTPS valides", () => {
  const dangerous = formatReceiptEmail({ reference: "R1", amountXof: 500, offerName: "Premium", invoiceUrl: "javascript:alert(1)" });
  assert.doesNotMatch(dangerous.html, /href=/i);
  const valid = formatReceiptEmail({ reference: "R1", amountXof: 500, offerName: "Premium", invoiceUrl: 'https://ika-so.test/invoice?id="x"' });
  assert.ok(valid.html.includes('href="https://ika-so.test/invoice?id=&quot;x&quot;"'));
});
