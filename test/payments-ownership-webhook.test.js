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


test("webhook : la notification de remboursement part seulement après validation de la transaction", async () => {
  let committed = false;
  let notified = false;
  const payment = {
    id: "pay-refund-1", user_id: "user-refund-1", kind: "ORDER", status: "PAID",
    amount_xof: 2500, order_id: "order-refund-1", listing_id: null,
  };
  const db = {
    async transaction(work) {
      const result = await work({
        async query(sql) {
          if (/insert into ika_payment_events/i.test(sql)) return [{ event_id: "evt-refund-1" }];
          if (/select \* from ika_payments where provider =/i.test(sql)) return [payment];
          return [];
        },
      });
      committed = true;
      return result;
    },
  };
  const accounts = { async audit() {} };
  const provider = {
    name: "TEST",
    async parseWebhook() {
      return { eventId: "evt-refund-1", providerRef: "provider-refund-1", status: "REFUNDED", amountXof: 2500, refundRef: "refund-ref-1" };
    },
  };
  const payments = createPayments({ db }, accounts, provider);
  payments.setOrderHooks({
    async onRefunded() {
      return { userId: payment.user_id, orderReference: "IKA-2026-000042", reason: "Remboursement confirmé" };
    },
    async afterRefund(receivedPayment, notice) {
      assert.equal(committed, true, "la transaction doit être validée avant la notification");
      assert.equal(receivedPayment.id, payment.id);
      assert.equal(notice.userId, payment.user_id);
      notified = true;
    },
  });

  const result = await payments.webhook("{}", {});
  assert.deepEqual(result, { ok: true });
  assert.equal(notified, true);
});


test("webhook : l'échec de paiement notifie le client après validation de la transaction", async () => {
  let committed = false;
  let notified = false;
  const payment = {
    id: "pay-failed-1", user_id: "user-failed-1", kind: "ORDER", status: "PENDING",
    amount_xof: 1800, order_id: "order-failed-1", listing_id: null,
  };
  const db = {
    async transaction(work) {
      const result = await work({
        async query(sql) {
          if (/insert into ika_payment_events/i.test(sql)) return [{ event_id: "evt-failed-1" }];
          if (/select \* from ika_payments where provider =/i.test(sql)) return [payment];
          if (/update ika_payments set status = 'FAILED'/i.test(sql)) return [{ id: payment.id }];
          return [];
        },
      });
      committed = true;
      return result;
    },
  };
  const provider = {
    name: "TEST",
    async parseWebhook() {
      return { eventId: "evt-failed-1", providerRef: "provider-failed-1", status: "FAILED", amountXof: 1800 };
    },
  };
  const payments = createPayments({ db }, { async audit() {} }, provider);
  payments.setOrderHooks({
    async onFailed() {
      return { userId: payment.user_id, orderReference: "IKA-2026-000044", note: "Paiement refusé" };
    },
    async afterFailed(receivedPayment, failure) {
      assert.equal(committed, true, "la transaction doit être validée avant la notification");
      assert.equal(receivedPayment.id, payment.id);
      assert.equal(failure.userId, payment.user_id);
      notified = true;
    },
  });

  const result = await payments.webhook("{}", {});
  assert.deepEqual(result, { ok: true });
  assert.equal(notified, true);
});

async function runRefundAmountWebhook(amountXof) {
  const payment = {
    id: "pay-refund-amount", user_id: "user-refund-amount", kind: "ORDER",
    status: "PAID", amount_xof: 2500, order_id: "order-refund-amount", listing_id: null,
  };
  const audits = [];
  let refundApplied = false;
  const db = {
    async transaction(work) {
      return work({
        async query(sql) {
          if (/insert into ika_payment_events/i.test(sql)) return [{ event_id: "evt-refund-amount" }];
          if (/select \\* from ika_payments where provider =/i.test(sql)) return [payment];
          return [];
        },
      });
    },
  };
  const provider = {
    name: "TEST",
    async parseWebhook() {
      return { eventId: "evt-refund-amount", providerRef: "provider-refund-amount", status: "REFUNDED", amountXof };
    },
  };
  const payments = createPayments({ db }, {
    async audit(actor, action, objectId, message) { audits.push({ actor, action, objectId, message }); },
  }, provider);
  payments.setOrderHooks({
    async onRefunded() { refundApplied = true; return null; },
  });
  const result = await payments.webhook("{}", {});
  return { result, audits, refundApplied };
}

test("webhook : un remboursement partiel positif est conservé pour rapprochement manuel", async () => {
  const out = await runRefundAmountWebhook(1000);
  assert.deepEqual(out.result, { ok: true, ignored: "partial" });
  assert.equal(out.audits[0]?.action, "PAYMENT_REFUND_PARTIAL");
  assert.match(out.audits[0]?.message ?? "", /1000 sur 2500 FCFA/);
  assert.equal(out.refundApplied, false);
});

test("webhook : un remboursement supérieur au paiement est signalé comme anomalie", async () => {
  const out = await runRefundAmountWebhook(3000);
  assert.deepEqual(out.result, { ok: true, mismatch: true });
  assert.equal(out.audits[0]?.action, "PAYMENT_REFUND_AMOUNT_MISMATCH");
  assert.equal(out.refundApplied, false);
});

test("webhook : un remboursement nul est signalé comme montant invalide", async () => {
  const out = await runRefundAmountWebhook(0);
  assert.deepEqual(out.result, { ok: true, mismatch: true });
  assert.equal(out.audits[0]?.action, "PAYMENT_REFUND_AMOUNT_MISMATCH");
  assert.equal(out.refundApplied, false);
});