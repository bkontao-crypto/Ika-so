// Moteur de répartition des revenus, étape 3 (cahier d'ordonnance §21 ; fiche AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md).
// Applique les règles actives (table ika_split_rules, migration 107) à chaque encaissement confirmé d'une commande, fige le résultat
// (ika_split_allocations, ajout seul) et écrit les parts au journal financier (ika_financial_entries, ajout seul, origine « SPLIT »).
// Décisions du propriétaire (29/11/2026) : montant BRUT ; reste d'arrondi à la plateforme ; remboursement repris AU PRORATA ;
// ventilation affichée à part des totaux du journal ; rien d'actif par défaut (interrupteur « revenue_split » désactivé, aucune règle).
// Appelé par orders.js DANS la transaction du paiement : une erreur annule tout, rien n'est écrit à moitié.
import { computeSplit, refundSplit, ruleErrors } from "../lib/split-rules.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";

export const SETTINGS_KEY = "revenue_split";
export const ORIGIN = "SPLIT";
const RULE_KEY = /^[A-Z0-9_]{3,40}$/;
const num = (v) => (v === null || v === undefined ? null : Number(v));

/** Règle de la base → règle de server/lib/split-rules.js (identifiant lisible « CLE@vN »). */
export function toRule(row) {
  return {
    id: `${row.rule_key}@v${row.version}`, beneficiary: row.beneficiary, kind: row.kind, bps: num(row.bps), amount: num(row.amount),
    currency: row.currency ?? undefined, priority: Number(row.priority ?? 0), cap: num(row.cap), threshold: num(row.threshold), conditions: row.conditions ?? {},
  };
}

/** Contexte des conditions : module et pays de la commande ; code produit seulement si tous les articles partagent le même. */
export function contextOf(order, items = []) {
  const codes = [...new Set(items.map((i) => i.product_code).filter(Boolean))];
  return { module: order.module_code ?? null, country: order.country_code ?? null, productCode: codes.length === 1 ? codes[0] : null, category: order.category ?? null };
}

export function createRevenueSplit({ db, accounts = null }) {
  async function enabled(q) {
    const [row] = await q.query("select value from ika_superadmin_settings where key = $1", [SETTINGS_KEY]);
    return row?.value?.enabled === true;
  }

  async function insertEntry(q, e) {
    const [row] = await q.query(
      `insert into ika_financial_entries (entry_type, amount, currency, origin, payment_id, order_id, payer_id, beneficiary, provider, author, justification, reverses_id, occurred_at)
       values ($1, $2, $3, '${ORIGIN}', $4, $5, $6, $7, $8, 'system', $9, $10, now()) returning id`,
      [e.type, e.amount, e.currency, e.paymentId, e.orderId ?? null, e.payerId ?? null, e.beneficiary, e.provider ?? null, e.justification ?? null, e.reversesId ?? null],
    );
    return row.id;
  }

  return {
    enabled: () => enabled(db),

    /**
     * Encaissement confirmé d'une commande. Sans effet si l'interrupteur est coupé, s'il n'y a aucune règle active,
     * ou si ce paiement a déjà été réparti (webhook rejoué : l'index unique sur payment_id garantit une seule répartition).
     */
    async onPaid(tx, payment, order, items = []) {
      if (!(await enabled(tx))) return null;
      const rows = await tx.query("select * from ika_split_rules where active order by priority, rule_key, version");
      if (!rows.length) return null;
      const amount = Number(payment.amount_xof);
      const currency = payment.currency ?? order?.currency ?? "XOF";
      const context = contextOf(order ?? {}, items);
      const rules = rows.map(toRule);
      const result = computeSplit({ amount, currency, rules, context });
      const [alloc] = await tx.query(
        `insert into ika_split_allocations (payment_id, order_id, amount, currency, context, rules_snapshot, result, platform_amount)
         values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict (payment_id) do nothing returning id`,
        [payment.id, payment.order_id ?? null, amount, currency, JSON.stringify(context), JSON.stringify(rows.map((r) => ({ ...toRule(r), ruleKey: r.rule_key, version: r.version }))), JSON.stringify(result), result.platform],
      );
      if (!alloc) return null; // déjà réparti
      const base = { currency, paymentId: payment.id, orderId: payment.order_id, payerId: payment.user_id, provider: payment.provider };
      for (const s of result.shares) await insertEntry(tx, { ...base, type: "PARTNER_COMMISSION", amount: s.amount, beneficiary: s.beneficiary, justification: `Règle ${s.ruleId}` });
      if (result.platform > 0) await insertEntry(tx, { ...base, type: "PLATFORM_REVENUE", amount: result.platform, beneficiary: "IKA", justification: "Solde de la répartition" });
      return result;
    },

    /**
     * Remboursement d'un paiement réparti : reprise au prorata du CUMUL remboursé. On calcule la reprise totale due pour ce cumul,
     * on retire ce qui a déjà été repris (écritures négatives « SPLIT » existantes) et on écrit seulement la différence,
     * chaque reprise liée (reverses_id) à la part d'origine. Rejouable sans double reprise.
     */
    async onRefunded(tx, payment, refundedTotal = Number(payment.amount_xof)) {
      const [alloc] = await tx.query("select * from ika_split_allocations where payment_id = $1", [payment.id]);
      if (!alloc) return null;
      const split = { ...alloc.result, amount: Number(alloc.amount), currency: alloc.currency };
      const target = refundSplit(split, Math.min(Number(refundedTotal), split.amount));
      const entries = await tx.query(
        "select id, entry_type, beneficiary, amount::text as amount, reverses_id from ika_financial_entries where payment_id = $1 and origin = $2 order by id",
        [payment.id, ORIGIN],
      );
      const original = new Map(); const taken = new Map();
      for (const e of entries) {
        const k = `${e.entry_type}|${e.beneficiary}`;
        if (Number(e.amount) > 0 && !original.has(k)) original.set(k, e.id);
        if (Number(e.amount) < 0) taken.set(k, (taken.get(k) ?? 0) + Number(e.amount));
      }
      const wanted = [...target.reversals.map((r) => ({ type: "PARTNER_COMMISSION", beneficiary: r.beneficiary, amount: r.amount })),
        ...(target.platform < 0 ? [{ type: "PLATFORM_REVENUE", beneficiary: "IKA", amount: target.platform }] : [])];
      const base = { currency: alloc.currency, paymentId: payment.id, orderId: payment.order_id, payerId: payment.user_id, provider: payment.provider };
      let written = 0;
      for (const w of wanted) {
        const k = `${w.type}|${w.beneficiary}`;
        const delta = w.amount - (taken.get(k) ?? 0); // négatif tant que la reprise due n'est pas atteinte
        if (delta >= 0) continue;
        await insertEntry(tx, { ...base, type: w.type, amount: delta, beneficiary: w.beneficiary, reversesId: original.get(k) ?? null, justification: `Remboursement : reprise au prorata (cumul ${refundedTotal})` });
        written += 1;
      }
      return { written, target };
    },

    /** Interrupteur et toutes les versions de règles (les plus récentes d'abord), pour l'écran « Règles de répartition ». */
    async list(actorId) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const rows = await db.query("select * from ika_split_rules order by rule_key, version desc");
      return { enabled: await enabled(db), rules: rows.map((r) => ({ ...toRule(r), ruleKey: r.rule_key, version: r.version, active: r.active, activatedAt: r.activated_at, createdAt: r.created_at, createdBy: r.created_by })) };
    },

    /** Ouvre ou coupe l'interrupteur « revenue_split ». Confirmation explicite exigée ; inscrit au journal d'audit. */
    async setEnabled(actorId, value, { confirm = false } = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      if (typeof value !== "boolean") throw badRequest("Valeur attendue : vrai ou faux.");
      if (!confirm) throw badRequest("Confirmation requise.");
      await db.query(
        `insert into ika_superadmin_settings (key, value, updated_by) values ($1, $2, $3)
         on conflict (key) do update set value = excluded.value, updated_at = now(), updated_by = excluded.updated_by`,
        [SETTINGS_KEY, JSON.stringify({ enabled: value }), actorId],
      );
      await accounts.audit(actorId, value ? "SPLIT_ENABLED" : "SPLIT_DISABLED", null, `Répartition des revenus ${value ? "ouverte" : "coupée"}`);
      return { enabled: value };
    },

    /**
     * Simulation sans aucune écriture : applique les règles ACTIVES (ou la seule version demandée) à un montant fictif.
     * Sert à vérifier une règle avant de l'activer.
     */
    async simulate(actorId, input = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const amount = Number(input.amount);
      const currency = String(input.currency ?? "XOF").trim().toUpperCase();
      const context = { productCode: input.productCode || null, module: input.module || null, country: input.country ? String(input.country).toUpperCase() : null, category: input.category || null };
      let rows;
      if (input.ruleKey && input.version) rows = await db.query("select * from ika_split_rules where rule_key = $1 and version = $2", [String(input.ruleKey).trim().toUpperCase(), Number(input.version)]);
      else rows = await db.query("select * from ika_split_rules where active order by priority, rule_key, version");
      try { return computeSplit({ amount, currency, rules: rows.map(toRule), context }); } catch (e) { throw badRequest(e.message); }
    },

    /** Nouvelle version (inactive) d'une règle. Une version existante n'est jamais modifiée (déclencheur de la migration 107). */
    async createVersion(actorId, input = {}) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const ruleKey = String(input.ruleKey ?? "").trim().toUpperCase();
      if (!RULE_KEY.test(ruleKey)) throw badRequest("Clé de règle : 3 à 40 caractères A-Z, 0-9 ou _.");
      const rule = { beneficiary: String(input.beneficiary ?? "").trim(), kind: input.kind, bps: input.bps ?? undefined, amount: input.amount ?? undefined, currency: input.currency ?? undefined,
        priority: input.priority ?? 0, cap: input.cap ?? null, threshold: input.threshold ?? null, conditions: input.conditions ?? {} };
      const errs = ruleErrors(rule);
      if (errs.length) throw badRequest(`Règle invalide : ${errs.join(", ")}.`);
      return db.transaction(async (tx) => {
        await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`split:${ruleKey}`]);
        const [{ next }] = await tx.query("select coalesce(max(version), 0) + 1 as next from ika_split_rules where rule_key = $1", [ruleKey]);
        const [row] = await tx.query(
          `insert into ika_split_rules (rule_key, version, beneficiary, kind, bps, amount, currency, priority, cap, threshold, conditions, created_by)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
          [ruleKey, next, rule.beneficiary, rule.kind, rule.bps ?? null, rule.amount ?? null, rule.currency ?? null, rule.priority, rule.cap, rule.threshold, JSON.stringify(rule.conditions), actorId],
        );
        await accounts.audit(actorId, "SPLIT_RULE_CREATED", null, `Règle ${ruleKey} v${next} créée (inactive)`, tx);
        return row;
      });
    },

    /**
     * Active une version : l'ancienne version active est d'abord désactivée (instruction séparée), puis la nouvelle activée,
     * dans une même transaction ; l'index unique « une version active par clé » n'est jamais violé, même un instant.
     */
    async activate(actorId, ruleKey, version) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const key = String(ruleKey ?? "").trim().toUpperCase();
      return db.transaction(async (tx) => {
        await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`split:${key}`]);
        const [target] = await tx.query("select id, active from ika_split_rules where rule_key = $1 and version = $2", [key, Number(version)]);
        if (!target) throw notFound("Version de règle introuvable.");
        if (target.active) throw conflict("Cette version est déjà active.");
        await tx.query("update ika_split_rules set active = false, updated_by = $2 where rule_key = $1 and active", [key, actorId]);
        const [row] = await tx.query("update ika_split_rules set active = true, activated_at = now(), updated_by = $2 where id = $1 returning *", [target.id, actorId]);
        await accounts.audit(actorId, "SPLIT_RULE_ACTIVATED", null, `Règle ${key} v${Number(version)} activée`, tx);
        return row;
      });
    },

    /** Désactive la version active d'une règle (aucune répartition future ; les répartitions passées restent figées). */
    async deactivate(actorId, ruleKey) {
      await accounts.requirePermission(actorId, "economie.commissions");
      const key = String(ruleKey ?? "").trim().toUpperCase();
      const rows = await db.query("update ika_split_rules set active = false, updated_by = $2 where rule_key = $1 and active returning id", [key, actorId]);
      if (rows.length) await accounts.audit(actorId, "SPLIT_RULE_DEACTIVATED", null, `Règle ${key} désactivée`);
      return { deactivated: rows.length };
    },
  };
}
