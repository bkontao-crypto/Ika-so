// Journal financier, lot 2 (cahier d'ordonnance §19, §20, §24) : LECTURE SEULE de ika_financial_entries (migration 106, en ajout seul).
// Aucune écriture, correction ni suppression n'est possible ici. Chaque méthode vérifie d'abord la permission « economie.revenus ».
// Les montants sont des entiers dans la plus petite unité de la devise. Les totaux ne mélangent JAMAIS deux devises (§24),
// ni les écritures d'essai (fournisseur « fake ») avec les réelles : un paiement d'essai n'est jamais présenté comme réel.
import { badRequest, conflict } from "../lib/errors.js";

export const ENTRY_TYPES = Object.freeze(["COLLECTION", "PLATFORM_REVENUE", "PARTNER_COMMISSION", "AGENCY_COMMISSION", "THIRD_PARTY_DUE", "REFUND", "PAYOUT", "ADJUSTMENT", "PROVIDER_FEE", "OTHER"]);
export const ORIGINS = Object.freeze(["PAYMENT", "BACKFILL", "MANUAL", "SPLIT", "REFERRAL"]);
const PAGE_DEFAULT = 50;
const PAGE_MAX = 100;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CURSOR = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{6})\|(\d{1,18})$/;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const iso = (d) => (d instanceof Date ? d.toISOString() : d ?? null);
const str = (v, max) => String(v ?? "").trim().slice(0, max);

/** Entier sûr en JavaScript, sinon refus net : un montant arrondi en silence serait pire qu'une erreur. */
function safe(value) {
  let big;
  try { big = BigInt(value); } catch { throw conflict("Montant illisible dans le journal."); }
  if (big > MAX_SAFE || big < -MAX_SAFE) throw conflict("Montant trop grand pour être affiché sans risque d'erreur.");
  return Number(big);
}

function day(value, label) {
  if (!value) return null;
  const d = new Date(`${value}T00:00:00Z`);
  if (!DATE.test(value) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw badRequest(`${label} : date invalide (AAAA-MM-JJ).`);
  return value;
}

/** Conditions SQL communes à la liste et aux totaux : valeurs toujours en paramètres, jamais dans le texte SQL. */
function filtersOf(input = {}) {
  const clauses = []; const params = [];
  const add = (sql, value) => { params.push(value); clauses.push(sql.replace("?", () => `$${params.length}`)); };
  const type = str(input.type, 40).toUpperCase();
  if (type) { if (!ENTRY_TYPES.includes(type)) throw badRequest("Type d'écriture inconnu."); add("e.entry_type = ?", type); }
  const currency = str(input.currency, 10).toUpperCase();
  if (currency) { if (!/^[A-Z]{3}$/.test(currency)) throw badRequest("Devise invalide (3 lettres, par exemple XOF)."); add("e.currency = ?", currency); }
  const origin = str(input.origin, 20).toUpperCase();
  if (origin) { if (!ORIGINS.includes(origin)) throw badRequest("Origine inconnue."); add("e.origin = ?", origin); }
  const from = day(str(input.from, 40), "Début");
  const to = day(str(input.to, 40), "Fin");
  if (from && to && from > to) throw badRequest("La date de début est après la date de fin.");
  if (from) add("e.occurred_at >= (?::date::timestamp at time zone 'UTC')", from);
  if (to) add("e.occurred_at < ((?::date + 1)::timestamp at time zone 'UTC')", to);
  const paymentId = str(input.paymentId, 80);
  if (paymentId) add("e.payment_id = ?", paymentId);
  const orderId = str(input.orderId, 80);
  if (orderId) add("e.order_id = ?", orderId);
  return { clauses, params };
}

function pageSize(value) {
  const n = Number(value);
  if (value === undefined || value === null || value === "" || !Number.isFinite(n)) return PAGE_DEFAULT;
  return Math.min(PAGE_MAX, Math.max(1, Math.trunc(n)));
}

/** Curseur = (date exacte au microseconde, identifiant) de la dernière ligne vue ; la page suivante reprend juste après. */
function parseCursor(value) {
  const raw = str(value, 120);
  if (!raw) return null;
  const m = CURSOR.exec(Buffer.from(raw, "base64url").toString("utf8"));
  if (!m) throw badRequest("Curseur de pagination invalide.");
  return { ts: m[1], id: m[2] };
}
const encodeCursor = (row) => Buffer.from(`${row.cursor_ts}|${row.id}`).toString("base64url");

export const entryView = (r) => ({
  id: r.id, reference: r.reference, type: r.entry_type, amount: safe(r.amount), currency: r.currency, origin: r.origin,
  paymentId: r.payment_id, orderId: r.order_id, payerId: r.payer_id, beneficiary: r.beneficiary,
  provider: r.provider, test: r.provider === "fake", providerRef: r.provider_ref,
  author: r.author, justification: r.justification, reversesId: r.reverses_id,
  occurredAt: iso(r.occurred_at), createdAt: iso(r.created_at),
});

export function createFinancialJournal({ db, accounts }) {
  return {
    /** Page d'écritures, de la plus récente à la plus ancienne (date de l'événement, puis identifiant). */
    async list(actorId, input = {}) {
      await accounts.requirePermission(actorId, "economie.revenus");
      const { clauses, params } = filtersOf(input);
      const limit = pageSize(input.limit);
      const cursor = parseCursor(input.cursor);
      if (cursor) {
        params.push(cursor.ts, cursor.id);
        clauses.push(`(e.occurred_at, e.id) < (((($${params.length - 1})::timestamp) at time zone 'UTC'), ($${params.length})::bigint)`);
      }
      params.push(limit + 1);
      const rows = await db.query(
        `select e.id, e.reference, e.entry_type, e.amount::text as amount, e.currency::text as currency, e.origin, e.payment_id, e.order_id, e.payer_id,
                e.beneficiary, e.provider, e.provider_ref, e.author, e.justification, e.reverses_id, e.occurred_at, e.created_at,
                to_char(e.occurred_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US') as cursor_ts
           from ika_financial_entries e ${clauses.length ? `where ${clauses.join(" and ")}` : ""}
          order by e.occurred_at desc, e.id desc limit $${params.length}`, params);
      const more = rows.length > limit;
      const page = more ? rows.slice(0, limit) : rows;
      return { entries: page.map(entryView), nextCursor: more ? encodeCursor(page[page.length - 1]) : null, limit };
    },

    /**
     * Totaux sous les mêmes filtres : un groupe par devise ET par nature (réelle ou essai), jamais de somme entre groupes.
     * Les parts du moteur de répartition (origine « SPLIT ») ventilent un encaissement déjà compté : elles sont exclues des
     * entrées, sorties et net, et présentées à part dans « split » (décision du propriétaire du 29/11/2026, pas de double comptage).
     * Les commissions d'apporteurs (origine « REFERRAL », TASK-012 étape 2) sont des sommes dues aux apporteurs, pas des encaissements :
     * exclues aussi des entrées, sorties et net, présentées à part dans « referral ».
     */
    async totals(actorId, input = {}) {
      await accounts.requirePermission(actorId, "economie.revenus");
      const { clauses, params } = filtersOf(input);
      const rows = await db.query(
        `select e.currency::text as currency, (coalesce(e.provider, '') = 'fake') as test, e.entry_type, (e.origin = 'SPLIT') as split, (e.origin = 'REFERRAL') as referral, count(*)::int as n,
                coalesce(sum(e.amount) filter (where e.amount > 0), 0)::text as inflow,
                coalesce(sum(e.amount) filter (where e.amount < 0), 0)::text as outflow,
                coalesce(sum(e.amount), 0)::text as net
           from ika_financial_entries e ${clauses.length ? `where ${clauses.join(" and ")}` : ""}
          group by 1, 2, 3, 4, 5 order by 1, 2, 4, 5, 3`, params);
      const groups = new Map();
      for (const r of rows) {
        const key = `${r.currency}|${r.test}`;
        const g = groups.get(key) ?? { currency: r.currency, test: r.test, count: 0, inflow: 0n, outflow: 0n, net: 0n, byType: [], split: [], referral: [] };
        groups.set(key, g);
        if (r.referral) { g.referral.push({ type: r.entry_type, count: r.n, inflow: safe(r.inflow), outflow: safe(r.outflow), net: safe(r.net) }); continue; }
        if (r.split) { g.split.push({ type: r.entry_type, count: r.n, inflow: safe(r.inflow), outflow: safe(r.outflow), net: safe(r.net) }); continue; }
        g.count += r.n; g.inflow += BigInt(r.inflow); g.outflow += BigInt(r.outflow); g.net += BigInt(r.net);
        g.byType.push({ type: r.entry_type, count: r.n, inflow: safe(r.inflow), outflow: safe(r.outflow), net: safe(r.net) });
        groups.set(key, g);
      }
      return { totals: [...groups.values()].map((g) => ({ currency: g.currency, test: g.test, count: g.count, inflow: safe(g.inflow), outflow: safe(g.outflow), net: safe(g.net), byType: g.byType, split: g.split, referral: g.referral })) };
    },
  };
}
