// TASK-025 : les mutations partenaires et leur journal d'audit doivent réussir ou échouer ensemble.
import test from "node:test";
import assert from "node:assert/strict";
import { createPartners, PARTNER_CATEGORIES } from "../server/services/partners.js";

const input = { name: "Banque X", category: PARTNER_CATEGORIES[3], description: "Crédits.", websiteUrl: "bhm.example.ml" };
const partner = { id: "par-1", name: "Banque X", category: input.category, description: "", website_url: null, logo_url: null, status: "ACTIVE", position: 1 };

function harness({ failAudit = false } = {}) {
  const committed = [];
  const db = {
    async query() { return []; },
    async transaction(callback) {
      const pending = [];
      const tx = {
        async query(sql, params = []) {
          pending.push({ sql, params });
          if (/select count\(\*\)/i.test(sql)) return [{ n: 0, next: 1 }];
          if (/select \* from ika_partners where id/i.test(sql)) return [partner];
          if (/insert into ika_partners/i.test(sql)) return [{ ...partner, id: params[0], website_url: params[4], position: params[6] }];
          if (/update ika_partners set status/i.test(sql)) return [{ ...partner, status: params[1] }];
          if (/update ika_partners set name/i.test(sql)) return [{ ...partner, name: params[1], status: params[6] }];
          if (/delete from ika_partners/i.test(sql)) return [{ name: partner.name }];
          if (/insert into ika_audit/i.test(sql)) return [];
          assert.fail("requête inattendue : " + sql);
        },
      };
      const result = await callback(tx);
      committed.push(...pending);
      return result;
    },
  };
  const accounts = {
    async requirePermission(userId, permission) {
      assert.equal(userId, "admin");
      assert.equal(permission, "contenu.gerer");
    },
    async audit(_userId, action, _listingId, _note, tx) {
      assert.ok(tx, "l'audit doit recevoir la transaction métier");
      await tx.query("insert into ika_audit (action) values ($1)", [action]);
      if (failAudit) throw new Error("audit indisponible");
    },
  };
  return { service: createPartners({ db, accounts }), committed };
}

const cases = [
  ["création", (s) => s.create("admin", input), "PARTNER_CREATE"],
  ["modification", (s) => s.update("admin", "par-1", input), "PARTNER_UPDATE"],
  ["changement de statut", (s) => s.setStatus("admin", "par-1", "HIDDEN"), "PARTNER_STATUS"],
  ["suppression", (s) => s.remove("admin", "par-1"), "PARTNER_DELETE"],
];

for (const [label, invoke, action] of cases) {
  test(`partenaires — ${label} et audit partagent une transaction`, async () => {
    const h = harness();
    await invoke(h.service);
    const business = h.committed.find((q) => /(?:insert into|update|delete from) ika_partners/i.test(q.sql));
    const audit = h.committed.find((q) => /insert into ika_audit/i.test(q.sql));
    assert.ok(business, "écriture métier attendue");
    assert.ok(audit, "écriture d'audit attendue");
    assert.equal(audit.params[0], action);
  });

  test(`partenaires — un échec d'audit annule ${label}`, async () => {
    const h = harness({ failAudit: true });
    await assert.rejects(invoke(h.service), /audit indisponible/);
    assert.deepEqual(h.committed, [], "aucune requête de la transaction ne doit être validée");
  });
}
