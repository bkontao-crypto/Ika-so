// Répartition des revenus, étape 3 (TASK-011 ; cahier d'ordonnance §21) : écrit les parts au journal financier à l'encaissement d'une commande
// et les reprend au remboursement. S'appuie sur les règles pures de server/lib/split-rules.js et sur la migration 107/108.
// Rien n'est actif par défaut : il faut le réglage « revenue_split » = { "enabled": true } ET au moins une règle active qui s'applique.
// Décisions du propriétaire (2026-11-29 et 2026-11-30) : montant brut ; restes d'arrondi à IKA SÔ ; remboursement : parts reprises ;
// parts en ventilation à part (origine SPLIT, exclues des totaux du journal) ; une répartition qui échoue NE BLOQUE JAMAIS le paiement.
// Branchement : sur les crochets des commandes (payments.setOrderHooks, voir server/services/index.js) ; payments.js n'est pas modifié.
// Les conditions « categories » des règles ne sont pas encore évaluées : une règle qui en porte ne se déclenche pas (catégorie inconnue ici).
import { computeSplit } from "../lib/split-rules.js";

export const SETTING_KEY = "revenue_split";
/** Type de bénéficiaire de la règle -> type d'écriture du journal. */
export const ENTRY_TYPE_OF = Object.freeze({ PARTNER: "PARTNER_COMMISSION", AGENCY: "AGENCY_COMMISSION", THIRD_PARTY: "THIRD_PARTY_DUE" });
const FIELD = Object.freeze({ productCodes: "productCode", modules: "module", countries: "country", categories: "category" });

const ruleOf = (r) => ({
  id: String(r.id), beneficiary: r.beneficiary, kind: r.kind, bps: r.bps ?? undefined, amount: r.amount ?? undefined, currency: r.currency ?? undefined,
  priority: r.priority, cap: r.cap, threshold: r.threshold, conditions: r.conditions ?? {}, beneficiaryType: r.beneficiary_type ?? "THIRD_PARTY",
});

/** Une règle ne concerne une ligne de commande que si toutes ses conditions renseignées correspondent. Clé inconnue : jamais. */
const matches = (rule, context) => Object.entries(rule.conditions ?? {}).every(([key, values]) => Object.hasOwn(FIELD, key) && Array.isArray(values) && values.includes(context[FIELD[key]]));

export function createRevenueSplit({ db, accounts }) {
  async function enabled(q) {
    const row = (await q.query("select value from ika_superadmin_settings where key = $1", [SETTING_KEY]))[0];
    let value = row?.value;
    if (typeof value === "string") { try { value = JSON.parse(value); } catch { value = null; } }
    return value?.enabled === true;
  }

  /** Une seule répartition par encaissement (index unique sur le paiement). `p` : ligne ika_payments d'un paiement PAID. */
  async function allocate(tx, p) {
    if (p.kind !== "ORDER" || !p.order_id) return { skipped: "pas une commande" };
    if (!(await enabled(tx))) return { skipped: "répartition désactivée" };
    const rows = await tx.query("select * from ika_split_rules where active order by priority, id");
    if (!rows.length) return { skipped: "aucune règle active" };
    const rules = rows.map(ruleOf);
    const amount = Number(p.amount_xof);
    const currency = String(p.currency ?? "XOF");
    const order = (await tx.query("select country_code from ika_commercial_orders where id = $1", [p.order_id]))[0];
    if (!order) throw new Error("commande introuvable");
    const items = (await tx.query("select product_code, module_code, line_amount, currency from ika_order_items where order_id = $1 order by id", [p.order_id])).filter((i) => Number(i.line_amount) > 0);
    const sum = items.reduce((s, i) => s + Number(i.line_amount), 0);
    if (!items.length || sum !== amount) throw new Error(`lignes de commande (${sum}) différentes du montant encaissé (${amount})`);
    if (items.some((i) => String(i.currency) !== currency)) throw new Error("devise des lignes différente de celle du paiement");

    // Chaque ligne est répartie avec les seules règles qui la concernent (produit, module, pays) ; les parts d'un même bénéficiaire s'additionnent.
    const byBeneficiary = new Map();
    const lines = [];
    let platform = 0;
    for (const it of items) {
      const context = { productCode: it.product_code, module: it.module_code, country: order.country_code, category: undefined };
      const applicable = rules.filter((r) => matches(r, context));
      const lineAmount = Number(it.line_amount);
      const split = applicable.length ? computeSplit({ amount: lineAmount, currency, rules: applicable, context }) : { shares: [], platform: lineAmount, skipped: [] };
      platform += split.platform;
      for (const s of split.shares) {
        const type = applicable.find((r) => r.id === s.ruleId)?.beneficiaryType ?? "THIRD_PARTY";
        const cur = byBeneficiary.get(s.beneficiary) ?? { beneficiary: s.beneficiary, type, amount: 0, ruleIds: [] };
        if (cur.type !== type) throw new Error(`type de bénéficiaire différent pour ${s.beneficiary}`);
        cur.amount += s.amount;
        if (!cur.ruleIds.includes(s.ruleId)) cur.ruleIds.push(s.ruleId);
        byBeneficiary.set(s.beneficiary, cur);
      }
      lines.push({ productCode: it.product_code, module: it.module_code, amount: lineAmount, platform: split.platform, shares: split.shares, skipped: split.skipped });
    }
    const shares = [...byBeneficiary.values()];
    if (!shares.length) return { skipped: "aucune règle applicable" };
    if (shares.reduce((s, x) => s + x.amount, 0) + platform !== amount) throw new Error("la somme des parts ne correspond pas au montant encaissé");

    const created = await tx.query(
      `insert into ika_split_allocations (payment_id, order_id, amount, currency, context, rules_snapshot, result, platform_amount)
       values ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8) on conflict (payment_id) do nothing returning id`,
      [p.id, p.order_id, amount, currency, JSON.stringify({ country: order.country_code, lines: lines.map((l) => ({ productCode: l.productCode, module: l.module, amount: l.amount })) }),
        JSON.stringify(rules), JSON.stringify({ lines, shares, platform }), platform]);
    if (!created[0]) return { skipped: "déjà répartie" };

    const write = (type, value, beneficiary, why) => tx.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, payment_id, order_id, payer_id, beneficiary, provider, provider_ref, author, justification, occurred_at)
       values ($1, $2, $3, 'SPLIT', $4, $5, $6, $7, $8, $9, 'system', $10, coalesce($11::timestamptz, now()))`,
      [type, value, currency, p.id, p.order_id, p.user_id, beneficiary, p.provider ?? null, p.provider_ref ?? null, why, p.paid_at ?? null]);
    if (platform > 0) await write("PLATFORM_REVENUE", platform, "IKA", "Solde de la répartition (part de la plateforme)");
    for (const s of shares) await write(ENTRY_TYPE_OF[s.type] ?? "THIRD_PARTY_DUE", s.amount, s.beneficiary, `Règle ${s.ruleIds.join(", ")}`.slice(0, 300));
    return { allocated: true, paymentId: p.id, shares: shares.length, platform };
  }

  /** Remboursement : chaque écriture de répartition est reprise par une écriture inverse liée (reverses_id). Rejouable : une écriture déjà reprise est ignorée. */
  async function reverse(tx, p, info = {}) {
    if (p.kind !== "ORDER") return { skipped: "pas une commande" };
    const rows = await tx.query(
      `select s.* from ika_financial_entries s
        where s.payment_id = $1 and s.origin = 'SPLIT' and s.reverses_id is null
          and not exists (select 1 from ika_financial_entries r where r.reverses_id = s.id)
        order by s.id`, [p.id]);
    for (const s of rows) {
      await tx.query(
        `insert into ika_financial_entries (entry_type, amount, currency, origin, payment_id, order_id, payer_id, beneficiary, provider, provider_ref, author, justification, reverses_id, occurred_at)
         values ($1, $2, $3, 'SPLIT', $4, $5, $6, $7, $8, $9, $10, $11, $12, now())`,
        [s.entry_type, -Number(s.amount), s.currency, s.payment_id, s.order_id, s.payer_id, s.beneficiary, s.provider, s.provider_ref, String(info.by ?? "system").slice(0, 80), String(info.reason ?? "Remboursement du paiement").slice(0, 300), s.id]);
    }
    return { reversed: rows.length };
  }

  /** Une répartition qui échoue ne bloque jamais le paiement : point de reprise, erreur tracée dans le journal d'audit, puis le paiement continue. */
  async function guarded(tx, action, p, fn) {
    await tx.query("savepoint ika_split");
    try {
      const out = await fn();
      await tx.query("release savepoint ika_split");
      return out;
    } catch (error) {
      await tx.query("rollback to savepoint ika_split");
      await tx.query("savepoint ika_split_trace");
      try {
        await accounts.audit("system", action, null, `${p.id} : ${String(error?.message ?? error)}`.slice(0, 300), tx);
        await tx.query("release savepoint ika_split_trace");
      } catch {
        await tx.query("rollback to savepoint ika_split_trace").catch(() => undefined);
      }
      return { failed: true };
    }
  }

  return {
    enabled: () => enabled(db),
    allocate,
    reverse,
    /** Enveloppe les crochets des commandes : le comportement d'origine est conservé, la répartition s'ajoute après lui, dans la même transaction. */
    wrapHooks(h) {
      const bound = Object.fromEntries(Object.entries(h).map(([key, fn]) => [key, typeof fn === "function" ? fn.bind(h) : fn]));
      return {
        ...bound,
        onPaid: async (tx, p) => {
          const label = await h.onPaid(tx, p);
          await guarded(tx, "SPLIT_FAILED", p, () => allocate(tx, p));
          return label;
        },
        onRefunded: async (tx, p, info) => {
          await h.onRefunded(tx, p, info);
          await guarded(tx, "SPLIT_REVERSE_FAILED", p, () => reverse(tx, p, info));
        },
      };
    },
    /** Reprise après un échec (ou après activation) : répartit un paiement confirmé qui ne l'est pas encore. Les erreurs remontent à l'appelant. */
    async replay(paymentId) {
      return db.transaction(async (tx) => {
        const p = (await tx.query("select * from ika_payments where id = $1 for update", [String(paymentId ?? "").slice(0, 80)]))[0];
        if (!p || p.status !== "PAID" || p.kind !== "ORDER") return { skipped: "paiement non répartissable" };
        return allocate(tx, p);
      });
    },
  };
}
