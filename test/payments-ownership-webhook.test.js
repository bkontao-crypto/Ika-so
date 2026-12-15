import test from "node:test";
import assert from "node:assert/strict";
import { createPayments } from "../server/services/payments.js";

test("facture : la recherche est limitée au paiement ET à son propriétaire", async () => {
  let captured;
  const payments = createPayments({
    db: {
      async query(sql, params) {
        captured = { sql, params };
        return [{
          number: "IKA-2026-000001", label: "Offre test", amount_xof: 5000,
          currency: "XOF", issued_at: new Date("2026-12-15T00:00:00Z"),
          customer_name: "Client A",
        }];
      },
    },
  }, {}, null);

  const invoice = await payments.invoice("user-a", "pay-1");
  assert.match(captured.sql, /where i\.payment_id = \$1 and i\.user_id = \$2/i);
  assert.deepEqual(captured.params, ["pay-1", "user-a"]);
  assert.equal(invoice.number, "IKA-2026-000001");
});

test("facture : une facture absente pour ce propriétaire est introuvable", async () => {
  const payments = createPayments({ db: { async query() { return []; } } }, {}, null);
  await assert.rejects(
    payments.invoice("user-b", "pay-1"),
    (error) => error.status === 404,
  );
});

test("webhook : une signature invalide est refusée avant toute transaction", async () => {
  let transactions = 0;
  const payments = createPayments({
    db: { async transaction() { transactions += 1; } },
  }, {}, {
    name: "TEST",
    async parseWebhook() { throw new Error("signature invalide"); },
  });

  await assert.rejects(
    payments.webhook('{"event":"paid"}', {}),
    (error) => error.status === 403,
  );
  assert.equal(transactions, 0);
});

test("webhook : un événement déjà enregistré est traité comme doublon sans retraitement", async () => {
  let queries = 0;
  const payments = createPayments({
    db: {
      async transaction(work) {
        return work({
          async query(sql) {
            queries += 1;
            assert.match(sql, /insert into ika_payment_events/i);
            return [];
          },
        });
      },
    },
  }, {}, {
    name: "TEST",
    async parseWebhook() {
      return { eventId: "evt-duplicate", providerRef: "provider-ref", status: "PAID", amountXof: 5000 };
    },
  });

  const result = await payments.webhook('{"event":"paid"}', {});
  assert.deepEqual(result, { ok: true, duplicate: true });
  assert.equal(queries, 1);
});
