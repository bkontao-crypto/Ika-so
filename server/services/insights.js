/**
 * Statistiques de l'Owner Center, en LECTURE SEULE et sur données réelles :
 *  - un bandeau d'analyse pour chaque écran (évolution, comparaison, répartition), sans aucun nom ;
 *  - la connaissance des membres et des clients potentiels (Super Administrateur seulement).
 * Heures et jours en UTC (heure du Mali). Les robots sont exclus des mesures d'audience.
 */
import { badRequest, forbidden, notFound } from "../lib/errors.js";

const DAY = 86_400_000;
export const PERIODS = Object.freeze([7, 30, 90, 365]);
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

/** Écran -> [titre de la mesure, table, colonne de date, colonne de répartition, titre de la répartition, filtre constant]. */
const S = (label, table, at, by = null, byLabel = null, where = null) => Object.freeze({ label, table, at, by, byLabel, where });
export const SCREENS = Object.freeze({
  activity: S("Actions d'administration", "ika_admin_audit", "occurred_at", "result", "Résultat"),
  stats: S("Actions des visiteurs", "ika_analytics_events", "occurred_at", "event_type", "Type d'action", "not is_bot"),
  regions: S("Annonces déposées", "ika_listings", "created_at", "neighborhood", "Quartier"),
  reports: S("Annonces déposées", "ika_listings", "created_at", "category", "Catégorie"),
  users: S("Inscriptions", "ika_users", "created_at", "(select account_status from ika_profiles p where p.user_id = t.id)", "État du compte", "deleted_at is null"),
  agencies: S("Profils annonceurs mis à jour", "ika_advertiser_profiles", "updated_at"),
  transactions: S("Dossiers de transaction", "ika_transactions", "created_at", "status", "État"),
  permissions: S("Droits accordés", "ika_user_permissions", "granted_at", "permission_code", "Droit"),
  delegations: S("Modules délégués", "ika_owner_delegations", "granted_at", "module", "Module"),
  requests: S("Demandes d'annonceur", "ika_advertiser_applications", "created_at", "status", "État"),
  listings: S("Annonces déposées", "ika_listings", "created_at", "status", "État"),
  campaigns: S("Campagnes créées", "ika_campaigns", "created_at", "status", "État"),
  reviews: S("Avis déposés", "ika_reviews", "created_at", "rating", "Note sur 5"),
  expirations: S("Avertissements d’échéance", "ika_expiry_warnings", "sent_at", "status", "État"),
  discover: S("Publications", "ika_publications", "created_at", "status", "État"),
  alerts: S("Alertes de recherche créées", "ika_saved_searches", "created_at"),
  complaints: S("Signalements d'annonces", "ika_reports", "created_at", "status", "État"),
  trust: S("Pièces déposées", "ika_proofs", "created_at", "status", "État"),
  "star-requests": S("Demandes Étoile", "ika_star_requests", "created_at", "status", "État"),
  "star-settings": S("Demandes Étoile", "ika_star_requests", "created_at", "account_type", "Type de compte"),
  economy: S("Commandes", "ika_commercial_orders", "created_at", "module_code", "Module"),
  catalog: S("Lignes commandées", "ika_commercial_orders", "created_at", "status", "État"),
  "agency-plans": S("Abonnements agences", "ika_agency_subscriptions", "created_at", "plan_code", "Formule"),
  orders: S("Commandes", "ika_commercial_orders", "created_at", "status", "État"),
  payments: S("Paiements lancés", "ika_payments", "created_at", "status", "État"),
  subscriptions: S("Demandes Premium", "ika_premium_requests", "created_at", "status", "État"),
  "premium-funnel": S("Demandes Premium", "ika_premium_requests", "created_at", "account_type", "Type de compte"),
  "payment-settings": S("Notifications des fournisseurs", "ika_payment_events", "received_at", "provider", "Fournisseur"),
  referral: S("Prospects attribués", "ika_referral_attributions", "attributed_at", "status", "État"),
  journal: S("Écritures financières", "ika_financial_entries", "created_at", "entry_type", "Nature"),
  split: S("Répartitions calculées", "ika_split_allocations", "created_at", "context", "Contexte"),
  wallets: S("Mouvements d'argent", "ika_financial_entries", "created_at", "status", "État"),
  payouts: S("Demandes de retrait", "ika_payout_requests", "created_at", "status", "État"),
  "notification-billing": S("Notifications en file", "ika_notification_outbox", "created_at", "channel", "Canal"),
  crm: S("Prospects CRM", "ika_crm_leads", "created_at", "status", "Étape"),
  contacts: S("Contacts sur les annonces", "ika_contact_events", "created_at", "kind", "Canal"),
  marketing: S("Campagnes affichées", "ika_campaign_visitor_impressions", "shown_at"),
  newsletters: S("Inscriptions à la newsletter", "ika_newsletter_optin", "opted_in_at"),
  whatsapp: S("Messages WhatsApp", "ika_whatsapp_messages", "created_at", "direction", "Sens"),
  rules: S("Exceptions accordées", "ika_rule_exceptions", "created_at", "rule", "Règle"),
  customize: S("Actions d'administration", "ika_admin_audit", "occurred_at", "object_type", "Élément modifié"),
  places: S("Quartiers ajoutés", "ika_zones", "created_at", "country_code", "Pays"),
  i18n: S("Annonces par catégorie", "ika_listings", "created_at", "category", "Catégorie"),
  ai: S("Alertes automatiques", "ika_alerts", "created_at", "kind", "Règle"),
  monitoring: S("Incidents", "ika_incidents", "created_at", "severity", "Gravité"),
  health: S("Incidents techniques", "ika_incidents", "created_at", "kind", "Origine"),
  mfa: S("Vérifications à deux facteurs", "ika_mfa_attempts", "created_at", "case when ok then 'Réussie' else 'Échouée' end", "Résultat"),
  backups: S("Sauvegardes", "ika_backup_log", "created_at", "status", "État"),
});

export function periodOf(value, now = new Date()) {
  const days = value === undefined || value === "" ? 30 : Number(value);
  if (!PERIODS.includes(days)) throw badRequest("Période acceptée : 7, 30, 90 ou 365 jours.");
  const end = Date.parse(`${isoDay(now)}T00:00:00Z`) + DAY;
  const start = end - days * DAY;
  return { days, startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString(), previousAt: new Date(start - days * DAY).toISOString(),
    labels: Array.from({ length: days }, (_, i) => isoDay(start + i * DAY)) };
}
const deltaPct = (current, previous) => (previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null);

/** Poids des signaux d'intérêt : une demande de visite pèse plus qu'un favori. */
export const SIGNAL_WEIGHTS = Object.freeze({ visits: 5, threads: 4, contacts: 3, searches: 2, favorites: 1 });

export function createInsights({ db, accounts, ownerDelegations, clock = () => new Date() }) {
  async function screen(actorId, id, { days } = {}) {
    await accounts.requireStaff(actorId, "ADMIN");
    const access = await ownerDelegations.accessFor(actorId);
    if (!access.all && !(await ownerDelegations.screensFor(actorId)).includes(id)) throw forbidden("Accès refusé à ce module.", "MODULE_NOT_DELEGATED");
    const spec = Object.hasOwn(SCREENS, id) ? SCREENS[id] : null;
    if (!spec) throw notFound("Aucune statistique pour cet écran.");
    const p = periodOf(days, clock());
    const filter = spec.where ? ` and ${spec.where}` : "";
    // Tous les fragments SQL viennent de la table constante ci-dessus ; seules les dates sont des paramètres.
    const rows = await db.query(
      `select to_char(t.${spec.at} at time zone 'UTC', 'YYYY-MM-DD') as d, count(*)::int as n from ${spec.table} t
        where t.${spec.at} >= $1 and t.${spec.at} < $2${filter} group by 1`, [p.previousAt, p.endAt]);
    const byDay = new Map(rows.map((r) => [r.d, r.n]));
    const values = p.labels.map((d) => byDay.get(d) ?? 0);
    const total = values.reduce((a, b) => a + b, 0);
    const previous = rows.reduce((a, r) => a + (r.d < p.labels[0] ? r.n : 0), 0);
    const breakdown = spec.by ? await db.query(
      `select coalesce((${spec.by})::text, 'Non renseigné') as label, count(*)::int as value from ${spec.table} t
        where t.${spec.at} >= $1 and t.${spec.at} < $2${filter} group by 1 order by 2 desc, 1 limit 6`, [p.startAt, p.endAt]) : [];
    const [all] = await db.query(`select count(*)::int as n from ${spec.table} t where true${filter}`);
    const best = values.reduce((b, v, i) => (v > (b?.value ?? 0) ? { day: p.labels[i], value: v } : b), null);
    return { screen: id, label: spec.label, byLabel: spec.byLabel, days: p.days, labels: p.labels, values, total, previous,
      deltaPct: deltaPct(total, previous), average: Math.round((total / p.days) * 10) / 10, best, allTime: all.n, breakdown };
  }

  /** Membres = comptes actifs hors personnel. Aucun e-mail ni téléphone n'est renvoyé. */
  const MEMBERS = `members as (select u.id, u.name, u.created_at, p.last_login_at from ika_users u
    join ika_profiles p on p.user_id = u.id where u.deleted_at is null and p.staff_role = 'USER')`;
  /** Signaux d'intérêt d'un membre sur la période ($1 début, $2 fin). */
  const SIGNALS = `signals as (
    select user_id, 'favorites' as kind, listing_id, created_at from ika_favorites where created_at >= $1 and created_at < $2
    union all select user_id, 'contacts', listing_id, created_at from ika_contact_events where created_at >= $1 and created_at < $2 and user_id is not null
    union all select requester_id, 'visits', listing_id, created_at from ika_visit_requests where created_at >= $1 and created_at < $2
    union all select visitor_id, 'threads', listing_id, created_at from ika_threads where created_at >= $1 and created_at < $2
    union all select user_id, 'searches', null, created_at from ika_saved_searches where created_at >= $1 and created_at < $2)`;

  async function audience(actorId, { days } = {}) {
    await accounts.requireStaff(actorId, "SUPERADMIN");
    const p = periodOf(days, clock());
    const range = [p.startAt, p.endAt];
    const w = SIGNAL_WEIGHTS;
    const q = (sql, params = range) => db.query(sql, params);

    const [[totals], signups, funnelRows, prospects, demandPlaces, demandCategories, demandTransactions, prices, heat, devices, sources, cohorts] = await Promise.all([
      q(`with ${MEMBERS}, ${SIGNALS}
         select (select count(*) from members)::int as members,
                (select count(*) from members where created_at >= $1 and created_at < $2)::int as new,
                (select count(*) from members where created_at >= $3 and created_at < $1)::int as previous_new,
                (select count(*) from members where last_login_at >= $1)::int as active,
                (select count(distinct m.id) from members m join signals s on s.user_id = m.id)::int as interested,
                (select count(*) from members where last_login_at is null or last_login_at < $1)::int as dormant,
                (select count(*) from (select distinct visitor_id from ika_analytics_events where occurred_at >= $1 and occurred_at < $2 and not is_bot and visitor_id is not null) v)::int as visitors`,
        [p.startAt, p.endAt, p.previousAt]),
      q(`with ${MEMBERS} select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as d, count(*)::int as n from members
          where created_at >= $1 and created_at < $2 group by 1`),
      // Entonnoir d'une même cohorte : les membres inscrits pendant la période, étape par étape.
      q(`with ${MEMBERS}, ${SIGNALS},
         cohort as (select id from members where created_at >= $1 and created_at < $2),
         a as (select id from cohort c where exists (select 1 from signals s where s.user_id = c.id)),
         b as (select id from a where exists (select 1 from signals s where s.user_id = a.id and s.kind in ('contacts','threads','visits'))),
         v as (select id from b where exists (select 1 from signals s where s.user_id = b.id and s.kind = 'visits')),
         pay as (select id from cohort c where exists (select 1 from ika_payments y where y.user_id = c.id and y.status = 'PAID'))
         select (select count(*) from cohort)::int as signed, (select count(*) from a)::int as interested,
                (select count(*) from b)::int as contacted, (select count(*) from v)::int as visited, (select count(*) from pay)::int as paid`),
      q(`with ${MEMBERS}, ${SIGNALS},
         scored as (select m.id, m.name, m.created_at, m.last_login_at,
             count(*) filter (where s.kind = 'favorites')::int as favorites, count(*) filter (where s.kind = 'contacts')::int as contacts,
             count(*) filter (where s.kind = 'visits')::int as visits, count(*) filter (where s.kind = 'threads')::int as threads,
             count(*) filter (where s.kind = 'searches')::int as searches, max(s.created_at) as last_signal,
             mode() within group (order by l.neighborhood) as neighborhood, mode() within group (order by l.category) as category
           from members m join signals s on s.user_id = m.id left join ika_listings l on l.id = s.listing_id
          group by m.id, m.name, m.created_at, m.last_login_at)
         select *, (visits * ${w.visits} + threads * ${w.threads} + contacts * ${w.contacts} + searches * ${w.searches} + favorites * ${w.favorites})::int as score
           from scored order by score desc, last_signal desc, id limit 25`),
      // Demande (signaux) face à l'offre (annonces publiées), par quartier.
      q(`with ${SIGNALS},
         demand as (select l.neighborhood as label, count(*)::int as demand from signals s join ika_listings l on l.id = s.listing_id group by 1),
         supply as (select neighborhood as label, count(*)::int as supply from ika_listings where status = 'PUBLISHED' group by 1)
         select coalesce(d.label, s.label) as label, coalesce(d.demand, 0) as demand, coalesce(s.supply, 0) as supply
           from demand d full join supply s on s.label = d.label order by 2 desc, 3 desc, 1 limit 10`),
      q(`with ${SIGNALS} select l.category as label, count(*)::int as value from signals s join ika_listings l on l.id = s.listing_id group by 1 order by 2 desc, 1 limit 6`),
      q(`with ${SIGNALS} select l.transaction_type as label, count(*)::int as value from signals s join ika_listings l on l.id = s.listing_id group by 1 order by 2 desc, 1 limit 6`),
      // Budget observé : prix des annonces qui intéressent, par type de transaction (médiane et quartiles).
      q(`with ${SIGNALS} select l.transaction_type as label, count(*)::int as signals,
           round(percentile_cont(0.25) within group (order by l.price))::bigint as low,
           round(percentile_cont(0.5) within group (order by l.price))::bigint as median,
           round(percentile_cont(0.75) within group (order by l.price))::bigint as high
         from signals s join ika_listings l on l.id = s.listing_id where l.price > 0 group by 1 order by 2 desc limit 6`),
      q(`with ${SIGNALS},
         moments as (select created_at as at from signals
           union all select created_at from ika_login_history where created_at >= $1 and created_at < $2
           union all select occurred_at from ika_analytics_events where occurred_at >= $1 and occurred_at < $2 and not is_bot)
         select extract(isodow from at at time zone 'UTC')::int as dow, extract(hour from at at time zone 'UTC')::int as hour, count(*)::int as n from moments group by 1, 2`),
      q(`select coalesce(device_type, 'Inconnu') as label, count(*)::int as value from ika_analytics_events where occurred_at >= $1 and occurred_at < $2 and not is_bot group by 1 order by 2 desc limit 5`),
      q(`select coalesce(source, 'Inconnue') as label, count(*)::int as value from ika_analytics_events where occurred_at >= $1 and occurred_at < $2 and not is_bot group by 1 order by 2 desc limit 6`),
      // Fidélité : parmi les inscrits d'un mois, combien se reconnectent les mois suivants (6 mois).
      q(`with ${MEMBERS},
         c as (select id, date_trunc('month', created_at at time zone 'UTC') as month from members
                where created_at >= date_trunc('month', $1::timestamptz at time zone 'UTC') - interval '5 months'),
         seen as (select distinct c.id, c.month, ((extract(year from h.created_at at time zone 'UTC') - extract(year from c.month)) * 12
                    + extract(month from h.created_at at time zone 'UTC') - extract(month from c.month))::int as age
                    from c join ika_login_history h on h.user_id = c.id)
         select to_char(c.month, 'YYYY-MM') as month, count(distinct c.id)::int as size, s.age, count(distinct s.id)::int as active
           from c left join seen s on s.id = c.id and s.age between 0 and 5 group by 1, 3 order by 1, 3`, [p.endAt]),
    ]);

    const byDay = new Map(signups.map((r) => [r.d, r.n]));
    const months = new Map();
    for (const r of cohorts) {
      const m = months.get(r.month) ?? { month: r.month, size: 0, active: [0, 0, 0, 0, 0, 0] };
      // « size » est compté par âge : la taille réelle du mois est la somme des membres distincts, lue à part.
      if (r.age !== null) m.active[r.age] = r.active;
      months.set(r.month, m);
    }
    const sizes = await q(`with ${MEMBERS} select to_char(created_at at time zone 'UTC', 'YYYY-MM') as month, count(*)::int as n from members group by 1`, []);
    for (const s of sizes) if (months.has(s.month)) months.get(s.month).size = s.n;
    const f = funnelRows[0];
    return {
      days: p.days, labels: p.labels, signups: p.labels.map((d) => byDay.get(d) ?? 0),
      totals: { members: totals.members, new: totals.new, newDeltaPct: deltaPct(totals.new, totals.previous_new), active: totals.active,
        interested: totals.interested, dormant: totals.dormant, visitors: totals.visitors },
      funnel: [
        { label: "Inscrits sur la période", value: f.signed }, { label: "Ont montré un intérêt", value: f.interested },
        { label: "Ont pris contact", value: f.contacted }, { label: "Ont demandé une visite", value: f.visited },
      ],
      paidInCohort: f.paid,
      prospects: prospects.map((r) => ({ id: r.id, name: r.name, score: r.score, favorites: r.favorites, contacts: r.contacts, visits: r.visits,
        threads: r.threads, searches: r.searches, neighborhood: r.neighborhood, category: r.category, lastSignal: r.last_signal })),
      weights: w,
      demandPlaces, demandCategories, demandTransactions,
      budgets: prices.map((r) => ({ label: r.label, signals: r.signals, low: Number(r.low), median: Number(r.median), high: Number(r.high) })),
      heat, devices, sources, cohorts: [...months.values()],
    };
  }

  return { screen, audience };
}
