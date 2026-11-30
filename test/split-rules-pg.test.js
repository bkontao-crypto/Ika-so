// Répartition des revenus, étape 2 (migration 107) sur PostgreSQL réel : tables vides et inactives par défaut, contraintes alignées sur
// server/lib/split-rules.js, versions de règles figées, répartitions en ajout seul, retour arrière puis réapplication. Aucun argent réel.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ruleErrors } from "../server/lib/split-rules.js";

const url = process.env.DATABASE_URL_TEST;
const skip = url ? false : "DATABASE_URL_TEST absent : test d'intégration PostgreSQL ignoré.";

test("Migration 107 : règles et répartitions", { skip }, async () => {
  assert.match(new URL(url).pathname, /test/i);
  const { createDb } = await import("../server/db.js");
  const { migrate } = await import("../server/migrate.js");
  const name = `ika_test_split_${process.pid}`;
  const admin = createDb(url);
  await admin.query(`create database ${name}`);
  const target = new URL(url); target.pathname = `/${name}`;
  const db = createDb(target.href);
  try {
    await migrate(db, () => {});

    // 1. Rien n'est créé ni actif par défaut.
    assert.equal((await db.query("select count(*)::int as n from ika_split_rules"))[0].n, 0);
    assert.equal((await db.query("select count(*)::int as n from ika_split_allocations"))[0].n, 0);

    // 2. Les contraintes de la base donnent la même réponse que ruleErrors (aucune règle valable refusée, aucune règle invalide admise).
    const insert = (key, r) => db.query(
      `insert into ika_split_rules (rule_key, version, beneficiary, kind, bps, amount, currency, priority, cap, threshold, conditions)
       values ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)`,
      [key, r.beneficiary, r.kind, r.bps ?? null, r.amount ?? null, r.currency ?? null, r.priority ?? 0, r.cap ?? null, r.threshold ?? null, JSON.stringify(r.conditions ?? {})]);
    const cases = {
      pourcentage: { beneficiary: "partenaire-1", kind: "PERCENT", bps: 4000 },
      fixe: { beneficiary: "agence-9", kind: "FIXED", amount: 500, currency: "XOF" },
      "plafond nul": { beneficiary: "b", kind: "PERCENT", bps: 100, cap: 0 },
      "seuil nul": { beneficiary: "b", kind: "PERCENT", bps: 100, threshold: 0 },
      conditions: { beneficiary: "b", kind: "PERCENT", bps: 100, conditions: { countries: ["ML"], productCodes: ["PUB_PRO"], modules: [], categories: ["STANDARD"] } },
      "bénéficiaire IKA": { beneficiary: "IKA", kind: "PERCENT", bps: 100 },
      "bénéficiaire ika espaces": { beneficiary: " ika ", kind: "PERCENT", bps: 100 },
      "bénéficiaire vide": { beneficiary: "   ", kind: "PERCENT", bps: 100 },
      "bps nul": { beneficiary: "b", kind: "PERCENT", bps: 0 },
      "bps trop grand": { beneficiary: "b", kind: "PERCENT", bps: 10001 },
      "fixe sans devise": { beneficiary: "b", kind: "FIXED", amount: 100 },
      "fixe nul": { beneficiary: "b", kind: "FIXED", amount: 0, currency: "XOF" },
      "plafond négatif": { beneficiary: "b", kind: "PERCENT", bps: 100, cap: -1 },
      "seuil négatif": { beneficiary: "b", kind: "PERCENT", bps: 100, threshold: -1 },
      "condition inconnue": { beneficiary: "b", kind: "PERCENT", bps: 100, conditions: { regions: ["ML"] } },
      "condition toString": { beneficiary: "b", kind: "PERCENT", bps: 100, conditions: { toString: ["x"] } },
      "condition pas une liste": { beneficiary: "b", kind: "PERCENT", bps: 100, conditions: { countries: "ML" } },
      "conditions pas un objet": { beneficiary: "b", kind: "PERCENT", bps: 100, conditions: [] },
    };
    let i = 0;
    for (const [label, rule] of Object.entries(cases)) {
      i += 1;
      const expected = ruleErrors(rule).length === 0;
      let accepted = true;
      try { await insert(`CAS_${i}`, rule); } catch { accepted = false; }
      assert.equal(accepted, expected, `${label} : base ${accepted ? "accepte" : "refuse"}, ruleErrors ${expected ? "accepte" : "refuse"}`);
    }
    assert.equal((await db.query("select count(*)::int as n from ika_split_rules where active"))[0].n, 0);

    // 3. Versions figées : seule l'activation change ; une seule version active par règle ; jamais de suppression.
    const [{ id }] = await db.query("select id from ika_split_rules where rule_key = 'CAS_1'");
    await assert.rejects(db.query("update ika_split_rules set bps = 5000 where id = $1", [id]), /figée/);
    await assert.rejects(db.query("update ika_split_rules set conditions = '{\"countries\":[\"SN\"]}' where id = $1", [id]), /figée/);
    await db.query("update ika_split_rules set active = true, activated_at = now(), updated_by = 'essai' where id = $1", [id]);
    await db.query("insert into ika_split_rules (rule_key, version, beneficiary, kind, bps) values ('CAS_1', 2, 'partenaire-1', 'PERCENT', 5000)");
    await assert.rejects(db.query("update ika_split_rules set active = true where rule_key = 'CAS_1' and version = 2"), /ika_split_rules_active_idx/);
    await db.query("update ika_split_rules set active = false where rule_key = 'CAS_1' and version = 1");
    await db.query("update ika_split_rules set active = true where rule_key = 'CAS_1' and version = 2");
    await assert.rejects(db.query("delete from ika_split_rules where id = $1", [id]), /ne se supprime pas/);
    await assert.rejects(db.query("truncate ika_split_rules"), /TRUNCATE refusé/);

    // 4. Répartitions : une seule par encaissement, en ajout seul.
    const allocate = (paymentId) => db.query(
      "insert into ika_split_allocations (payment_id, amount, currency, rules_snapshot, result, platform_amount) values ($1, 10000, 'XOF', '[]'::jsonb, '{}'::jsonb, 6000)", [paymentId]);
    await allocate("p-1");
    await assert.rejects(allocate("p-1"), /ika_split_allocations_payment_idx/);
    await assert.rejects(db.query("update ika_split_allocations set platform_amount = 1"), /ajout seul/);
    await assert.rejects(db.query("delete from ika_split_allocations"), /ajout seul/);
    await assert.rejects(db.query("truncate ika_split_allocations"), /ajout seul/);
    await assert.rejects(db.query("insert into ika_split_allocations (payment_id, amount, currency, rules_snapshot, result, platform_amount) values ('p-2', 0, 'XOF', '[]'::jsonb, '{}'::jsonb, 0)"), /check/);
    await assert.rejects(db.query("insert into ika_split_allocations (payment_id, amount, currency, rules_snapshot, result, platform_amount) values ('p-3', 100, 'XOF', '{}'::jsonb, '{}'::jsonb, 0)"), /check/);

    // 5. Retour arrière puis réapplication : seules les tables de la 107 disparaissent, la 107 se rejoue seule, tables vides.
    await db.query(await readFile(new URL("../scripts/rollback/107_repartition_revenus_down.sql", import.meta.url), "utf8"));
    assert.equal((await db.query("select count(*)::int as n from pg_tables where tablename like 'ika_split_%'"))[0].n, 0);
    assert.equal((await db.query("select count(*)::int as n from pg_proc where proname like 'ika_split_%'"))[0].n, 0);
    assert.equal((await db.query("select count(*)::int as n from pg_tables where tablename = 'ika_financial_entries'"))[0].n, 1);
    assert.deepEqual(await migrate(db, () => {}), ["107_repartition_revenus.sql"]);
    assert.equal((await db.query("select count(*)::int as n from ika_split_rules"))[0].n, 0);
    assert.equal((await db.query("select count(*)::int as n from ika_split_allocations"))[0].n, 0);
  } finally {
    await db.close();
    for (let essai = 0; ; essai += 1) {
      try { await admin.query(`drop database if exists ${name}`); break; } catch (error) {
        if (essai >= 50) throw error;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    await admin.close();
  }
});
