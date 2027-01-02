/** Tableau « Statistiques » du centre de contrôle : lit UNIQUEMENT les agrégats (ika_agg_daily), jamais les événements bruts. */
import { METHOD_VERSION, planDays as plan } from "../lib/aggregation.js";
import { badRequest, notFound } from "../lib/errors.js";
import { newId } from "../lib/security.js";
import { csvCell } from "../lib/activity-feed.js";
import { buildPdf, fmtDate, fmtLong, fmtNumber } from "../lib/simple-pdf.js";
import { LISTING_COLUMNS, toCard } from "./cards.js";
import { DEFAULT_BRAND, cleanBrand, setBrand } from "../lib/brand.js";
import { brand } from "../lib/brand.js";
import { isAgencyVerified } from "../lib/account-category.js";

const planDays = (opts) => { try { return plan(opts); } catch (error) { throw badRequest(error.message); } };

export const STAT_DEFINITIONS = Object.freeze([
  { key: "views", label: "Vues d'annonces", metrics: ["event.listing_view"], note: "Nombre de consultations de fiches, robots exclus. Ce n'est pas un nombre de visiteurs (aucun visiteur unique n'est mesuré)." },
  { key: "contacts", label: "Clics de contact", metrics: ["event.phone_clicked", "event.whatsapp_clicked"], note: "Clics sur « Appeler » ou « WhatsApp ». Un clic ne prouve ni un appel, ni un message, ni une transaction." },
  { key: "favorites", label: "Favoris ajoutés", metrics: ["event.listing_favorite_added"], note: "Ajouts uniquement ; un retrait n'est pas déduit." },
  { key: "pageViews", label: "Pages vues", metrics: ["event.page_view"], note: "Affichages de pages, robots exclus, sans identifiant de visiteur ni de session : ce n'est ni un nombre de visiteurs ni de sessions." },
  { key: "contactRequests", label: "Demandes de contact", metrics: ["event.contact_request_created"], note: "Messages ou demandes envoyés à un annonceur (action réussie côté serveur)." },
  { key: "contactAny", label: "Clics de contact (compteur général)", metrics: ["event.contact_clicked"], note: "Chaque clic Appeler ou WhatsApp est compté ici ET dans « Clics de contact » : ne pas additionner les deux." },
  { key: "updated", label: "Annonces modifiées", metrics: ["event.listing_updated"], note: "Modifications enregistrées par les annonceurs." },
  { key: "publishedEvents", label: "Publications approuvées", metrics: ["event.listing_published"], note: "Approbations par la modération, comptées à partir de l'activation de la collecte (voir aussi « Annonces publiées », historique réel)." },
  { key: "archived", label: "Annonces archivées", metrics: ["event.listing_archived"], note: "Archivages demandés par les annonceurs." },
  { key: "commentsHidden", label: "Commentaires masqués", metrics: ["event.comment_deleted"], note: "Commentaires masqués par la modération." },
  { key: "verifications", label: "Vérifications terminées", metrics: ["event.verification_completed"], note: "Numéros vérifiés par code SMS et pièces justificatives acceptées par l'équipe." },
  { key: "payments", label: "Paiements confirmés", metrics: ["event.payment_completed"], note: "Comptés uniquement sur confirmation signée du fournisseur de paiement, une fois par paiement." },
  { key: "registered", label: "Inscriptions", metrics: ["users.registered"], note: "Comptes créés (historique réel, disponible sans collecte)." },
  { key: "published", label: "Annonces publiées", metrics: ["listings.published"], note: "Annonces passées en ligne (historique réel, disponible sans collecte)." },
]);
/** Pondérations par défaut de l'indice de performance (le contact pèse plus qu'une vue). Le Superadmin peut les régler (réglages ranking_weight_*). */
export const DEFAULT_RANKING_WEIGHTS = Object.freeze({ view: 1, favorite: 3, contactClick: 5 });
export const RANKING_WEIGHTS = DEFAULT_RANKING_WEIGHTS;
const WEIGHT_KEYS = Object.freeze({ view: "ranking_weight_view", favorite: "ranking_weight_favorite", contactClick: "ranking_weight_contact" });
export const WEIGHT_MAX = 100;
/** En dessous, le taux d'interaction n'est pas affiché : trop peu de vues pour être significatif. */
export const MIN_VIEWS_FOR_RATE = 20;
export const rankingDefinitions = (w) => [
  { key: "score", label: "Indice de performance", note: `Vues × ${w.view} + favoris ajoutés × ${w.favorite} + clics de contact × ${w.contactClick}. Les pondérations sont réglées par le Superadmin ; chaque changement est inscrit dans le journal.` },
  { key: "rate", label: "Taux d'interaction", note: `(favoris ajoutés + clics de contact) ÷ vues × 100, affiché à partir de ${MIN_VIEWS_FOR_RATE} vues. Ce sont des vues, pas des visiteurs uniques : une même personne peut compter plusieurs fois.` },
  { key: "caution", label: "À lire avec prudence", note: "Un classement mesure la popularité, pas la fiabilité ni la qualité juridique du bien. Un faible score peut venir d'une annonce récente ou d'un petit territoire." },
];
export const RANKING_DEFINITIONS = rankingDefinitions(DEFAULT_RANKING_WEIGHTS);

/** Valide des pondérations : entiers de 0 à 100, un contact doit peser plus qu'une simple vue, au moins une pondération non nulle. */
export function validateWeights(input) {
  const out = {};
  for (const k of Object.keys(DEFAULT_RANKING_WEIGHTS)) {
    const n = Number(input?.[k]);
    if (input?.[k] === "" || input?.[k] == null || !Number.isInteger(n) || n < 0 || n > WEIGHT_MAX) throw badRequest(`Pondération « ${k} » invalide : entier de 0 à ${WEIGHT_MAX}.`);
    out[k] = n;
  }
  if (out.contactClick <= out.view) throw badRequest("Un clic de contact doit peser plus qu'une simple vue.");
  if (!out.view && !out.favorite && !out.contactClick) throw badRequest("Au moins une pondération doit être non nulle.");
  return out;
}
const ALL_METRICS = [...new Set(STAT_DEFINITIONS.flatMap((d) => d.metrics))];
const DAY_MS = 86_400_000;

const sumByDef = (rows) => {
  const byDay = new Map();
  for (const r of rows) {
    const def = STAT_DEFINITIONS.find((d) => d.metrics.includes(r.metric));
    if (!def) continue;
    const entry = byDay.get(r.day) ?? {};
    entry[def.key] = (entry[def.key] ?? 0) + Number(r.value);
    byDay.set(r.day, entry);
  }
  return byDay;
};

/** Indice et taux à partir des compteurs d'une annonce ou d'un annonceur. Taux nul (non affiché) sous le seuil de vues. */
export function scored({ views, favorites, contactClicks }, w = DEFAULT_RANKING_WEIGHTS) {
  const score = views * w.view + favorites * w.favorite + contactClicks * w.contactClick;
  const interactionRate = views >= MIN_VIEWS_FOR_RATE ? Math.round(((favorites + contactClicks) / views) * 1000) / 10 : null;
  return { views, favorites, contactClicks, score, interactionRate };
}

/** Un chemin du site : commence par « / », sans « // », sans caractère d'URL dangereux. */
const SITE_PATH = /^\/(?!\/)[A-Za-z0-9\-._~%/]*$/;
/** Logo : chemin du site ou adresse https, sans espace ni guillemet ni chevron (il finit dans un attribut HTML). */
const trimPath = (value) => { const v = String(value ?? "").trim(); return v.length > 1 ? v.replace(/\/+$/, "") : v; };

const CAMPAIGN_KINDS = ["BANNER", "PROMO", "SPONSORED", "NEWS", "SIDEBAR"];
const CAMPAIGN_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ENDED"];
/** Visuels permis : fichier du dossier public/media ou photo stockée (la politique de sécurité du site bloque les images externes). */
const CAMPAIGN_IMAGE = /^(\/media\/[\w.-]+\.(jpe?g|png|webp)|\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
/** Lien permis : page interne (#/…) ou adresse https:// ; jamais javascript: ni data:. */
const CAMPAIGN_LINK = /^(#\/[\w\-./%?=&]{0,200}|https:\/\/[^\s"'<>]{3,280})$/i;
const optDate = (v, label) => {
  if (v == null || v === "") return null;
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) throw badRequest(`${label} invalide.`);
  return d.toISOString();
};
/** Nettoie et valide les champs de diffusion d'une campagne. */
async function campaignFieldsWith(db, input) {
  const listingId = String(input.listingId ?? "").trim().slice(0, 80) || null;
  const imageUrl = String(input.imageUrl ?? "").trim() || null;
  const linkUrl = String(input.linkUrl ?? "").trim() || null;
  if (imageUrl && !CAMPAIGN_IMAGE.test(imageUrl)) throw badRequest("Visuel invalide : utilisez une image du site (/media/… ou /api/media/…).");
  if (linkUrl && !CAMPAIGN_LINK.test(linkUrl)) throw badRequest("Lien invalide : page interne (#/…) ou adresse https:// uniquement.");
  if (listingId && !(await db.query("select 1 from ika_listings where id = $1", [listingId])).length) throw badRequest("Annonce liée introuvable.");
  const startsAt = optDate(input.startsAt, "Date de début");
  const endsAt = optDate(input.endsAt, "Date de fin");
  if (startsAt && endsAt && endsAt <= startsAt) throw badRequest("La date de fin doit suivre la date de début.");
  const sortOrder = Math.max(0, Math.min(999, Number.parseInt(input.sortOrder ?? 0, 10) || 0));
  return { listingId, imageUrl, linkUrl, ctaLabel: String(input.ctaLabel ?? "").trim().slice(0, 30) || null, sortOrder, startsAt, endsAt };
}
/** Une SPONSORED ne peut être active que si elle a de quoi s'afficher : une annonce liée, ou un visuel ET un lien. */
function assertDiffusable(kind, f) {
  const destination = f.destination ?? {};
  const phoneDestination = ["PHONE", "WHATSAPP"].includes(destination.type) && /^\+?[0-9]{7,15}$/.test(String(destination.value ?? ""));
  if (kind === "SPONSORED" && !f.listingId && !(f.imageUrl && (f.linkUrl || phoneDestination))) {
    throw badRequest("Une campagne SPONSORED doit être liée à une annonce, ou avoir un visuel et un lien.");
  }
}

export function createStats({ db, accounts, analytics = null, clock = () => new Date(), backup = null, sendEmail = null, onSettingsChanged = () => {} }) {
  const campaignFields = (input) => campaignFieldsWith(db, input);
  const totalsOf = (byDay, days) => {
    const t = Object.fromEntries(STAT_DEFINITIONS.map((d) => [d.key, 0]));
    for (const day of days) for (const [k, v] of Object.entries(byDay.get(day) ?? {})) t[k] += v;
    return t;
  };
  /** Pondérations en vigueur : une valeur absente ou invalide en base retombe sur la valeur par défaut. */
  async function readWeights() {
    const rows = await db.query("select key, value from ika_settings where key = any($1)", [Object.values(WEIGHT_KEYS)]);
    const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const weights = {}; let custom = false;
    for (const [k, key] of Object.entries(WEIGHT_KEYS)) {
      const n = Number(stored[key]);
      const ok = stored[key] != null && Number.isInteger(n) && n >= 0 && n <= WEIGHT_MAX;
      weights[k] = ok ? n : DEFAULT_RANKING_WEIGHTS[k];
      if (ok && n !== DEFAULT_RANKING_WEIGHTS[k]) custom = true;
    }
    return { weights, custom };
  }
  const periodOf = (opts, now) => {
    const { days, from, to } = opts ?? {};
    const list = from || to ? planDays({ from, to, now }) : planDays({ days: [7, 30, 90].includes(Number(days)) ? Number(days) : 7, now });
    const [start, end] = [list[0], list[list.length - 1]];
    const prevEnd = new Date(new Date(`${start}T00:00:00Z`).getTime() - DAY_MS).toISOString().slice(0, 10);
    const prevStart = new Date(new Date(`${start}T00:00:00Z`).getTime() - list.length * DAY_MS).toISOString().slice(0, 10);
    return { start, end, prevStart, prevEnd, days: list.length };
  };
  async function advertiserBase(advertiserId) {
    const id = String(advertiserId ?? "").slice(0, 80);
    const rows = await db.query(
      `select u.id, u.name, u.created_at, p.full_name, p.display_role, p.agency_name, p.agency_verified_at,
              coalesce((select a.status = 'APPROVED' from ika_advertiser_applications a where a.user_id = p.user_id and a.type = 'AGENCE' order by a.created_at desc limit 1), false) as agency_application_approved,
              p.account_status, p.status_reason, p.phone, p.phone_verified_at
       from ika_users u join ika_profiles p on p.user_id = u.id where u.id = $1 and u.deleted_at is null`, [id]);
    if (!rows[0]) throw notFound("Annonceur introuvable.");
    return rows[0];
  }
  const publicName = (r) => (isAgencyVerified({ displayRole: r.display_role, agencyApproved: r.agency_application_approved === true, agencyVerified: Boolean(r.agency_verified_at) }) && r.agency_name ? r.agency_name : r.full_name || r.name);
  /** Compteurs d'un annonceur (somme de ses annonces) sur la période et la période précédente, lus dans les agrégats. */
  async function performanceOf(ownerId, p, weights) {
    const listings = await db.query("select id, title, status from ika_listings where owner_id = $1", [ownerId]);
    const ids = listings.map((l) => l.id);
    const empty = () => ({ views: 0, favorites: 0, contactClicks: 0 });
    const load = async (from, to) => {
      const per = new Map();
      if (!ids.length) return per;
      const rows = await db.query(
        "select dim_id, metric, sum(value)::float as value from ika_agg_daily where dim_type = 'listing' and dim_id = any($1) and metric in ('listing.views', 'listing.favorites', 'listing.contact_clicks') and day between $2::date and $3::date and method_version = $4 group by dim_id, metric",
        [ids, from, to, METHOD_VERSION]);
      for (const r of rows) {
        const e = per.get(r.dim_id) ?? empty();
        if (r.metric === "listing.views") e.views += Number(r.value); else if (r.metric === "listing.favorites") e.favorites += Number(r.value); else e.contactClicks += Number(r.value);
        per.set(r.dim_id, e);
      }
      return per;
    };
    const [cur, prev] = await Promise.all([load(p.start, p.end), load(p.prevStart, p.prevEnd)]);
    const sum = (per) => { const t = empty(); for (const e of per.values()) { t.views += e.views; t.favorites += e.favorites; t.contactClicks += e.contactClicks; } return scored(t, weights); };
    const best = listings.map((l) => ({ listingId: l.id, title: l.title, status: l.status, ...scored(cur.get(l.id) ?? empty(), weights) })).filter((l) => l.score > 0).sort((a, b) => b.score - a.score || b.views - a.views).slice(0, 5);
    return { current: sum(cur), previous: sum(prev), bestListings: best, listings };
  }
  const range = (days) => [days[0], days[days.length - 1]];
  const dailyRows = (from, to) => db.query(
    "select day::text as day, metric, sum(value)::float as value from ika_agg_daily where day between $1::date and $2::date and method_version = $3 and dim_type = '' and metric = any($4) group by day, metric",
    [from, to, METHOD_VERSION, ALL_METRICS]);

  return {
    /** Classements d'annonces et d'annonceurs (agences séparées des autres), calculés sur les agrégats par annonce. */
    async rankings(staffId, { days = 7, from, to, limit = 10 } = {}) {
      await accounts.requirePermission(staffId, "analytics.read");
      const list = from || to ? planDays({ from, to, now: clock() }) : planDays({ days: [7, 30, 90].includes(Number(days)) ? Number(days) : 7, now: clock() });
      const [start, end] = range(list);
      const top = Math.min(Math.max(Number(limit) || 10, 1), 50);
      const { weights, custom } = await readWeights();
      const rows = await db.query(
        "select dim_id, metric, sum(value)::float as value from ika_agg_daily where dim_type = 'listing' and metric in ('listing.views', 'listing.favorites', 'listing.contact_clicks') and day between $1::date and $2::date and method_version = $3 group by dim_id, metric",
        [start, end, METHOD_VERSION]);
      const per = new Map();
      for (const r of rows) {
        const e = per.get(r.dim_id) ?? { views: 0, favorites: 0, contactClicks: 0 };
        if (r.metric === "listing.views") e.views += Number(r.value);
        else if (r.metric === "listing.favorites") e.favorites += Number(r.value);
        else e.contactClicks += Number(r.value);
        per.set(r.dim_id, e);
      }
      const ids = [...per.keys()];
      const info = ids.length ? await db.query(
        `select l.id, l.title, l.owner_id, p.display_role, p.agency_name, p.agency_verified_at,
                coalesce((select a.status = 'APPROVED' from ika_advertiser_applications a where a.user_id = p.user_id and a.type = 'AGENCE' order by a.created_at desc limit 1), false) as agency_application_approved,
                p.full_name, u.name
         from ika_listings l join ika_profiles p on p.user_id = l.owner_id join ika_users u on u.id = l.owner_id where l.id = any($1)`, [ids]) : [];
      const listings = []; const owners = new Map();
      for (const l of info) {
        const m = per.get(l.id);
        const verified = Boolean(l.agency_verified_at) && l.agency_application_approved === true;
        const name = verified && l.agency_name ? l.agency_name : l.full_name || l.name;
        const entry = { listingId: l.id, title: l.title, ownerId: l.owner_id, ownerName: name, ...scored(m, weights) };
        listings.push(entry);
        const o = owners.get(l.owner_id) ?? { ownerId: l.owner_id, name, role: l.display_role, agencyVerified: verified, isAgency: l.display_role === "Agence immobilière", listingsCounted: 0, views: 0, favorites: 0, contactClicks: 0 };
        o.listingsCounted += 1; o.views += m.views; o.favorites += m.favorites; o.contactClicks += m.contactClicks;
        owners.set(l.owner_id, o);
      }
      const byScore = (a, b) => b.score - a.score || b.views - a.views;
      const advertisers = [...owners.values()].map((o) => ({ ...o, ...scored(o, weights) })).filter((o) => o.score > 0).sort(byScore);
      return {
        period: { from: start, to: end, days: list.length },
        minViewsForRate: MIN_VIEWS_FOR_RATE, weights, defaultWeights: DEFAULT_RANKING_WEIGHTS, weightsCustomised: custom, weightMax: WEIGHT_MAX,
        listings: listings.filter((l) => l.score > 0).sort(byScore).slice(0, top),
        agencies: advertisers.filter((o) => o.isAgency).slice(0, top),
        others: advertisers.filter((o) => !o.isAgency).slice(0, top),
        definitions: rankingDefinitions(weights),
        notice: "Classements calculés sur les agrégats de la période. Aucun visiteur unique n'est mesuré.",
      };
    },

    /** Fiche détaillée d'un annonceur (administrateurs). Chaque consultation est inscrite au journal (donnée sensible). */
    async advertiserSheet(staffId, advertiserId, opts = {}) {
      await accounts.requirePermission(staffId, "analytics.read");
      const p = periodOf(opts, clock());
      const base = await advertiserBase(advertiserId);
      const { weights } = await readWeights();
      await accounts.audit(staffId, "VIEW_ADVERTISER_SHEET", null, base.id);
      const [perf, reviews, listingReports, userReports, history, session] = await Promise.all([
        performanceOf(base.id, p, weights),
        db.query("select count(*)::int as n, coalesce(avg(rating), 0)::float as avg from ika_reviews where advertiser_id = $1 and status = 'VISIBLE'", [base.id]),
        db.query("select count(*) filter (where r.status = 'OPEN')::int as open, count(*)::int as total from ika_reports r join ika_listings l on l.id = r.listing_id where l.owner_id = $1", [base.id]),
        db.query("select count(*) filter (where status = 'OPEN')::int as open, count(*)::int as total from ika_user_reports where reported_id = $1", [base.id]),
        db.query("select action, note, created_at from ika_audit where action in ('SANCTION', 'HIDE_PROFILE_IMAGES', 'SHOW_PROFILE_IMAGES', 'STAFF_ROLE') and strpos(note, $1) > 0 order by created_at desc limit 20", [base.id]),
        db.query("select max(created_at) as at from ika_sessions where user_id = $1", [base.id]),
      ]);
      const byStatus = {};
      for (const l of perf.listings) byStatus[l.status] = (byStatus[l.status] ?? 0) + 1;
      return {
        period: { from: p.start, to: p.end, days: p.days, previousFrom: p.prevStart, previousTo: p.prevEnd },
        advertiser: { id: base.id, name: publicName(base), role: base.display_role, agencyVerified: isAgencyVerified({ displayRole: base.display_role, agencyApproved: base.agency_application_approved === true, agencyVerified: Boolean(base.agency_verified_at) }), accountStatus: base.account_status, statusReason: base.status_reason ?? null, memberSince: base.created_at ? new Date(base.created_at).toISOString() : null, phone: base.phone ?? null, phoneVerifiedBySms: Boolean(base.phone_verified_at) },
        listingsByStatus: byStatus, listingsTotal: perf.listings.length,
        performance: { current: perf.current, previous: perf.previous }, bestListings: perf.bestListings, weights,
        reviews: { count: reviews[0]?.n ?? 0, average: reviews[0]?.n ? Math.round(reviews[0].avg * 10) / 10 : null },
        reports: { listingOpen: listingReports[0]?.open ?? 0, listingTotal: listingReports[0]?.total ?? 0, userOpen: userReports[0]?.open ?? 0, userTotal: userReports[0]?.total ?? 0 },
        history: history.map((h) => ({ action: h.action, note: h.note, at: new Date(h.created_at).toISOString() })),
        lastSessionAt: session[0]?.at ? new Date(session[0].at).toISOString() : null,
        notice: "Fiche réservée à l'équipe : sa consultation est inscrite au journal. Les signalements en cours ne prouvent rien tant que la modération ne les a pas examinés. Popularité n'est pas fiabilité.",
      };
    },

    /** Comparaison de deux annonceurs sur la même période (mêmes pondérations). */
    async compareAdvertisers(staffId, aId, bId, opts = {}) {
      await accounts.requirePermission(staffId, "analytics.read");
      if (!aId || !bId || String(aId) === String(bId)) throw badRequest("Choisissez deux annonceurs différents.");
      const p = periodOf(opts, clock());
      const { weights } = await readWeights();
      const side = async (id) => {
        const base = await advertiserBase(id);
        const perf = await performanceOf(base.id, p, weights);
        await accounts.audit(staffId, "VIEW_ADVERTISER_SHEET", null, base.id);
        return { id: base.id, name: publicName(base), role: base.display_role, agencyVerified: isAgencyVerified({ displayRole: base.display_role, agencyApproved: base.agency_application_approved === true, agencyVerified: Boolean(base.agency_verified_at) }), listingsTotal: perf.listings.length, current: perf.current, previous: perf.previous, bestListings: perf.bestListings.slice(0, 3) };
      };
      const [a, b] = [await side(aId), await side(bId)];
      return { period: { from: p.start, to: p.end, days: p.days }, weights, a, b, notice: "Comparaison sur les mêmes jours et les mêmes pondérations. Un écart de score ne dit rien de la fiabilité de l'annonceur." };
    },

    /** Réglage des pondérations : Superadmin seulement, motif obligatoire, ancien et nouveau réglage inscrits au journal (même transaction). */
    async setWeights(staffId, input) {
      await accounts.requirePermission(staffId, "owner.stats");
      const next = validateWeights(input);
      const reason = String(input?.reason ?? "").trim().slice(0, 300);
      if (reason.length < 3) throw badRequest("Indiquez le motif du changement.");
      const before = (await readWeights()).weights;
      await db.transaction(async (tx) => {
        for (const [k, key] of Object.entries(WEIGHT_KEYS)) {
          await tx.query("insert into ika_settings (key, value) values ($1, $2) on conflict (key) do update set value = $2", [key, String(next[k])]);
        }
        await accounts.audit(staffId, "RANKING_WEIGHTS", null, `vue ${before.view}→${next.view}, favori ${before.favorite}→${next.favorite}, contact ${before.contactClick}→${next.contactClick} : ${reason}`, tx);
      });
      return { weights: next };
    },

    /** Période : 7, 30 ou 90 derniers jours complets, ou plage libre. Comparaison avec la période précédente de même durée. */
    async overview(staffId, { days = 7, from, to } = {}) {
      await accounts.requirePermission(staffId, "analytics.read");
      const now = clock();
      const list = from || to ? planDays({ from, to, now }) : planDays({ days: [7, 30, 90].includes(Number(days)) ? Number(days) : 7, now });
      const [start, end] = range(list);
      const prevEnd = new Date(new Date(`${start}T00:00:00Z`).getTime() - DAY_MS).toISOString().slice(0, 10);
      const prevStart = new Date(new Date(`${start}T00:00:00Z`).getTime() - list.length * DAY_MS).toISOString().slice(0, 10);
      const prevList = planDaysFrom(prevStart, prevEnd);

      const [cur, prev, last, checks, status, top] = await Promise.all([
        dailyRows(start, end), dailyRows(prevStart, prevEnd),
        db.query("select max(day)::text as day from ika_agg_daily where method_version = $1", [METHOD_VERSION]),
        db.query("select count(*)::int as n from ika_analytics_checks where ok = false and checked_at >= $1::timestamptz - interval '7 days'", [now.toISOString()]),
        analytics?.status ? analytics.status() : { environment: false, setting: false },
        db.query(
          "select dim_id, metric, sum(value)::float as value from ika_agg_daily where dim_type = 'listing' and metric in ('listing.views', 'listing.contact_clicks') and day between $1::date and $2::date and method_version = $3 group by dim_id, metric",
          [start, end, METHOD_VERSION]),
      ]);

      const byDay = sumByDef(cur);
      const perListing = new Map();
      for (const r of top) {
        const e = perListing.get(r.dim_id) ?? { listingId: r.dim_id, views: 0, contactClicks: 0 };
        if (r.metric === "listing.views") e.views += Number(r.value); else e.contactClicks += Number(r.value);
        perListing.set(r.dim_id, e);
      }
      const best = [...perListing.values()].sort((a, b) => b.views - a.views || b.contactClicks - a.contactClicks).slice(0, 10);
      const titles = best.length ? await db.query("select id, title from ika_listings where id = any($1)", [best.map((b) => b.listingId)]) : [];
      const titleOf = new Map(titles.map((t) => [t.id, t.title]));

      return {
        period: { from: start, to: end, days: list.length, previousFrom: prevStart, previousTo: prevEnd },
        collection: { environmentOn: Boolean(status.environment), settingOn: Boolean(status.setting), lastAggregatedDay: last[0]?.day ?? null, checksFailed7d: checks[0]?.n ?? 0 },
        totals: totalsOf(byDay, list), previousTotals: totalsOf(sumByDef(prev), prevList),
        daily: list.map((day) => ({ day, ...Object.fromEntries(STAT_DEFINITIONS.map((d) => [d.key, byDay.get(day)?.[d.key] ?? 0])) })),
        topListings: best.map((b) => ({ ...b, title: titleOf.get(b.listingId) ?? null })),
        definitions: STAT_DEFINITIONS.map(({ key, label, note }) => ({ key, label, note })),
        notice: "Chiffres lus dans les agrégats du jour précédent et avant, jamais en direct. Aucun visiteur unique ni pays n'est mesuré.",
      };
    },










    /** Répartition des annonces par région / quartier. */
    /** Conversion du Premium par emplacement d'invitation. Clics : événements mesurés (robots exclus, collecte consentie). Paiements lancés et confirmés : lus dans les paiements eux-mêmes, donc exacts. */
    async premiumFunnel(userId, days = 30) {
      await accounts.requirePermission(userId, "analytics.read");
      const d = Math.min(365, Math.max(1, Number.parseInt(days, 10) || 30));
      const clicks = await db.query(
        `select coalesce(metadata->>'from', 'autre') as origin, count(*)::int as n
           from ika_analytics_events
          where event_type = 'premium_cta_clicked' and is_bot = false and occurred_at > now() - ($1 || ' days')::interval
          group by 1`,
        [String(d)],
      );
      const pays = await db.query(
        `select coalesce(origin, 'autre') as origin, count(*)::int as started, count(*) filter (where status = 'PAID')::int as paid
           from ika_payments
          where kind = 'PREMIUM' and created_at > now() - ($1 || ' days')::interval
          group by 1`,
        [String(d)],
      );
      const by = new Map();
      for (const r of clicks) by.set(r.origin, { origin: r.origin, clicks: r.n, started: 0, paid: 0 });
      for (const r of pays) { const e = by.get(r.origin) ?? { origin: r.origin, clicks: 0, started: 0, paid: 0 }; e.started = r.started; e.paid = r.paid; by.set(r.origin, e); }
      const rows = [...by.values()]
        .map((e) => ({ ...e, conversionPct: e.clicks >= 20 ? Math.round((e.paid / e.clicks) * 1000) / 10 : null }))
        .sort((x, y) => y.paid - x.paid || y.clicks - x.clicks);
      const status = await analytics?.status?.().catch(() => null);
      return { days: d, collecting: status ? status.environment && status.setting : null, rows, note: "Taux affiché à partir de 20 clics. Les clics des visiteurs qui envoient « Ne pas suivre » (ou GPC) ne sont pas comptés, et rien n'est compté tant que la collecte est éteinte : le taux est donc un peu surestimé. Les paiements, eux, sont toujours exacts." };
    },

    async regionsOverview(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const rows = await db.query(
        `select neighborhood, 
                count(*)::int as total,
                count(*) filter (where status = 'PUBLISHED')::int as published,
                count(*) filter (where transaction_type = 'Vente')::int as sale,
                count(*) filter (where transaction_type = 'Location')::int as rent
         from ika_listings
         where neighborhood is not null and neighborhood <> ''
         group by neighborhood
         order by published desc, total desc
         limit 50`
      );
      return rows.map(r => ({
        neighborhood: r.neighborhood,
        total: r.total,
        published: r.published,
        sale: r.sale,
        rent: r.rent,
      }));
    },

    /** Journal des restaurations. */
    async logRestore(userId, backupId, note = "Restauration manuelle") {
      await accounts.requirePermission(userId, "owner.stats");
      const id = "rs_" + Date.now().toString(36);
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_restore_log (id, backup_id, note, created_by) values ($1, $2, $3, $4)",
          [id, backupId || null, String(note).slice(0, 200), userId]
        );
        await accounts.audit(userId, "RESTORE_LOG", null, note, tx);
      });
      return { id, note };
    },
    async listRestores(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select id, backup_id, note, created_at from ika_restore_log order by created_at desc limit 20");
      return rows.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() }));
    },
    /** Vue des abonnements / offres et paiements. */
    async subscriptionsOverview(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const offers = await db.query("select code, label, days from ika_offers order by days");
      const payments = await db.query(
        `select status, count(*)::int as n, coalesce(sum(amount_xof),0)::bigint as total
         from ika_payments group by status`
      );
      const recent = await db.query(
        `select p.id, p.status, p.amount_xof, p.created_at, o.label
         from ika_payments p left join ika_offers o on o.code = p.offer_code
         order by p.created_at desc limit 20`
      );
      // Premium accordé à la main (demandes approuvées, attributions) : ne passe pas par ika_payments, il doit être compté ici aussi.
      const active = await db.query("select count(*)::int as n from ika_profiles where premium_until > now()");
      const grants = await db.query(
        `select g.id, g.days, g.reason, g.created_at, p.full_name from ika_premium_grants g left join ika_profiles p on p.user_id = g.user_id
          where g.payment_id is null order by g.created_at desc limit 10`);
      const grants30 = await db.query("select count(*)::int as n from ika_premium_grants where payment_id is null and created_at > now() - interval '30 days'");
      return {
        premium: { active: active[0]?.n ?? 0, manual30d: grants30[0]?.n ?? 0 },
        grants: grants.map(g => ({ id: g.id, name: g.full_name, days: g.days, reason: g.reason, createdAt: g.created_at?.toISOString?.() })),
        offers: offers.map(o => ({ code: o.code, label: o.label, days: o.days })),
        byStatus: Object.fromEntries(payments.map(r => [r.status, { count: r.n, total: Number(r.total) }])),
        recent: recent.map(r => ({
          id: r.id, status: r.status, amount: r.amount_xof, label: r.label,
          createdAt: r.created_at?.toISOString?.()
        })),
      };
    },

    /** Aide à la rédaction IA (suggestions de titre et description). */
    async aiWriteAssist(userId, input = {}) {
      await accounts.requirePermission(userId, "owner.stats");
      const category = String(input.category || "Maison").trim();
      const transaction = String(input.transaction || "Vente").trim();
      const neighborhood = String(input.neighborhood || "Bamako").trim();
      const price = Number(input.price) || 0;
      const surface = Number(input.surface) || 0;
      const rooms = Number(input.rooms) || 0;

      const priceStr = price > 0 ? `${price.toLocaleString("fr")} XOF` : "prix à discuter";
      const surfaceStr = surface > 0 ? `${surface} m²` : "";
      const roomsStr = rooms > 0 ? `${rooms} pièces` : "";

      const titles = [
        `${category} ${transaction.toLowerCase()} à ${neighborhood}${surfaceStr ? " - " + surfaceStr : ""}`,
        `${category} ${roomsStr ? roomsStr + " " : ""}à ${neighborhood} - ${transaction}`,
        `${transaction} ${category.toLowerCase()} ${neighborhood}${price > 0 ? " - " + priceStr : ""}`,
      ];

      const description = [
        `${category} disponible en ${transaction.toLowerCase()} à ${neighborhood}.`,
        surfaceStr ? `Surface : ${surfaceStr}.` : "",
        roomsStr ? `Composé de ${roomsStr}.` : "",
        price > 0 ? `Prix : ${priceStr}.` : "",
        "Contactez-nous pour plus d'informations et pour organiser une visite.",
      ].filter(Boolean).join(" ");

      return {
        suggestedTitles: titles,
        suggestedDescription: description,
        tips: [
          "Ajoutez des photos de qualité",
          "Mentionnez les atouts (parking, jardin, sécurité)",
          "Précisez les charges si location",
          "Indiquez la disponibilité",
        ],
      };
    },
    /** Assistance IA : détection de doublons potentiels et annonces suspectes. */
    async aiAssist(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      // Doublons potentiels : même quartier, même type, prix proche, titres similaires
      const duplicates = await db.query(
        `select a.id as id1, b.id as id2, a.title as title1, b.title as title2, a.neighborhood, a.price
         from ika_listings a
         join ika_listings b on a.id < b.id
           and a.neighborhood = b.neighborhood
           and a.category = b.category
           and a.transaction_type = b.transaction_type
           and a.status in ('PENDING','PUBLISHED')
           and b.status in ('PENDING','PUBLISHED')
           and abs(a.price - b.price) < greatest(a.price, b.price) * 0.05
         limit 20`
      );
      // Annonces avec prix anormalement bas ou élevé dans leur quartier
      const outliers = await db.query(
        `select id, title, neighborhood, price, category
         from ika_listings
         where status = 'PUBLISHED'
           and price > 0
           and (price < 100000 or price > 500000000)
         order by price desc
         limit 15`
      );
      // Rafales : plus de 3 annonces du même propriétaire en 24h
      const bursts = await db.query(
        `select owner_id, count(*)::int as n
         from ika_listings
         where created_at > now() - interval '24 hours'
         group by owner_id
         having count(*) >= 3
         limit 10`
      );
      return {
        potentialDuplicates: duplicates.map(r => ({
          id1: r.id1, id2: r.id2, title1: r.title1, title2: r.title2,
          neighborhood: r.neighborhood, price: r.price
        })),
        priceOutliers: outliers,
        bursts: bursts.map(r => ({ ownerId: r.owner_id, count: r.n })),
        generatedAt: new Date().toISOString(),
      };
    },

    /** Génère un PDF minimal du rapport Owner. */
    async reportPdf(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const data = await this.fullReport(userId);
      const o = data.overview; const n = fmtNumber;
      const dbOk = data.health?.database === "ok";
      return buildPdf({
        eyebrow: "Owner Control Center",
        title: "Rapport de la plateforme",
        subtitle: `Généré le ${fmtLong(data.generatedAt)} (UTC, identique à l'heure du Mali). Synthèse des annonces, des utilisateurs, de l'activité et des finances.`,
        generatedAt: data.generatedAt, footer: brand() + " · Rapport de la plateforme · document confidentiel",
        sections: [
          { heading: "Vue d'ensemble", kpis: { cols: 4, items: [
            { label: "Annonces", value: n(o.listings.total), sub: `${n(o.listings.published)} publiées` }, { label: "Utilisateurs", value: n(o.users.total), sub: `${n(o.users.active)} actifs` },
            { label: "Contacts · 7 jours", value: n(o.activity.contacts7d) }, { label: "Montant encaissé", value: `${n(o.finance.amountPaid)} XOF`, sub: `${n(o.finance.paymentsPaid)} paiement(s) réussi(s)` },
            { label: "En attente de validation", value: n(o.listings.pending), tone: "warn" }, { label: "Visites en attente", value: n(o.activity.visitsPending), tone: "warn" },
            { label: "Signalements ouverts", value: n(o.activity.reportsOpen), tone: o.activity.reportsOpen > 0 ? "bad" : "ok" }, { label: "Réclamations ouvertes", value: n(data.openComplaints), tone: data.openComplaints > 0 ? "bad" : "ok" },
          ] } },
          { heading: "Annonces", rows: [["Total", n(o.listings.total)], ["Publiées", n(o.listings.published)], ["En attente", n(o.listings.pending)], ["Vente", n(o.listings.sale)], ["Location", n(o.listings.rent)]] },
          { heading: "Utilisateurs", rows: [["Total", n(o.users.total)], ["Actifs", n(o.users.active)], ["Personnel", n(o.users.staff)], ["Agences", n(data.agenciesCount)]] },
          { heading: "Finances", rows: [["Paiements réussis", n(o.finance.paymentsPaid)], ["Montant encaissé", `${n(o.finance.amountPaid)} XOF`]] },
          { heading: "État technique", rows: [["Base de données", { t: dbOk ? "Connectée" : "Injoignable", c: dbOk ? "ok" : "bad" }]] },
        ],
      });
    },
    /** Rapport consolidé (JSON) pour export / impression. */
    async fullReport(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const overview = await this.ownerOverview(userId);
      const agencies = await this.agenciesOverview(userId);
      const complaints = await this.complaintsOverview(userId);
      const health = await this.health(userId);
      return {
        generatedAt: new Date().toISOString(),
        overview,
        agenciesCount: agencies.length,
        openComplaints: complaints.listingReports.length + complaints.userReports.length,
        health,
      };
    },


    /** Gestion du logo. */
    async getLogo(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select value from ika_settings where key = 'platform_logo'");
      return { logoUrl: rows[0]?.value || "" };
    },
    /** Newsletters. */
    async listNewsletters(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query(
        "select id, subject, status, recipients, failed, last_error, sent_at, created_at from ika_newsletters order by created_at desc limit 30"
      ).catch(() => []);
      return rows.map(r => ({ ...r, created_at: r.created_at?.toISOString?.(), sent_at: r.sent_at?.toISOString?.() }));
    },
    async newsletterDeliverySummary(userId, newsletterId) {
      await accounts.requirePermission(userId, "owner.stats");
      const exists = await db.query("select id from ika_newsletters where id = $1", [newsletterId]);
      if (!exists.length) throw notFound("Newsletter introuvable.");
      const rows = await db.query(
        "select status, count(*)::int as count from ika_newsletter_deliveries where newsletter_id = $1 group by status",
        [newsletterId]
      );
      const counts = { SENDING: 0, SENT: 0, FAILED: 0, UNKNOWN: 0 };
      for (const row of rows) if (Object.hasOwn(counts, row.status)) counts[row.status] = Number(row.count);
      return { newsletterId, total: Object.values(counts).reduce((sum, n) => sum + n, 0), counts };
    },
    async createNewsletter(userId, input) {
      await accounts.requirePermission(userId, "owner.stats");
      const id = "nl_" + Date.now().toString(36);
      const subject = String(input.subject || "").trim().slice(0, 120);
      const content = String(input.content || "").slice(0, 5000);
      if (!subject) throw badRequest("Sujet obligatoire.");
      await db.query(
        "insert into ika_newsletters (id, subject, content, created_by) values ($1, $2, $3, $4)",
        [id, subject, content, userId]
      );
      await accounts.audit(userId, "NEWSLETTER_CREATE", null, subject);
      return { id, subject, status: "DRAFT" };
    },
    /**
     * Envoi RÉEL : jamais « SENT » sans e-mail parti. Exige un fournisseur e-mail configuré et des abonnés ayant consenti
     * (table ika_newsletter_optin). Sans l'un des deux, la newsletter reste en brouillon et l'erreur est explicite.
     */
    async sendNewsletter(userId, newsletterId) {
      await accounts.requirePermission(userId, "owner.stats");
      if (!sendEmail) throw badRequest("Envoi impossible : aucun fournisseur e-mail n'est configuré (EMAIL_PROVIDER). La newsletter reste en brouillon.");
      // Réservation atomique : un seul processus peut reprendre cette newsletter à la fois.
      const claimed = await db.query(
        "update ika_newsletters set sent_at = now(), last_error = null where id = $1 and status = 'DRAFT' and (sent_at is null or sent_at < now() - interval '2 hours') returning id, subject, content",
        [newsletterId]
      );
      if (!claimed.length) throw badRequest("Newsletter introuvable, déjà envoyée ou envoi en cours.");
      const nl = claimed[0];
      const release = (message) => db.query(
        "update ika_newsletters set sent_at = null, status = 'DRAFT', last_error = $2 where id = $1",
        [newsletterId, message]
      );
      let sent = 0;
      let failed = 0;
      let unknown = 0;
      try {
        let subscribers;
        try {
          subscribers = await db.query(
            `select u.id as user_id, u.email from ika_newsletter_optin o
               join ika_users u on u.id = o.user_id
              where u.email is not null
                and not exists (
                  select 1 from ika_newsletter_deliveries d
                   where d.newsletter_id = $1 and d.user_id = u.id
                     and d.status in ('SENT', 'SENDING', 'UNKNOWN')
                )
                and not exists (
                  select 1 from ika_newsletter_deliveries d
                   where d.newsletter_id = $1 and d.user_id = u.id
                     and d.status = 'FAILED' and d.attempts >= 3
                )
              order by o.opted_in_at, u.id
              limit 500`,
            [newsletterId]
          );
        } catch (error) {
          try { await release("Impossible de charger les abonnés consentants ; nouvel essai autorisé."); } catch { /* préserver l'erreur initiale */ }
          throw error;
        }
        if (!subscribers.length) {
          const previous = await db.query(
            "select count(*)::int as count from ika_newsletter_deliveries where newsletter_id = $1",
            [newsletterId]
          );
          if (!Number(previous[0]?.count ?? 0)) {
            await release("Aucun abonné consentant.");
            throw badRequest("Aucun abonné consentant : la newsletter reste en brouillon.");
          }
        }

        const footer = "\n\n—\nVous recevez ce message car vous avez accepté la newsletter d'" + brand() + ". Pour ne plus la recevoir : Mon compte > Newsletter.";
        for (const subscriber of subscribers) {
          const deliveryUserId = subscriber.user_id;
          // Seuls les refus explicites (FAILED) sont retentés. SENDING/UNKNOWN restent bloqués
          // pour éviter un doublon si le fournisseur a accepté le message avant une coupure réseau.
          const pending = await db.query(
            `insert into ika_newsletter_deliveries (newsletter_id, user_id, status, attempts)
             values ($1, $2, 'SENDING', 1)
             on conflict (newsletter_id, user_id) do update
               set status = 'SENDING', attempts = ika_newsletter_deliveries.attempts + 1,
                   last_error = null, updated_at = now()
             where ika_newsletter_deliveries.status = 'FAILED'
             returning status`,
            [newsletterId, deliveryUserId]
          );
          if (!pending.length) {
            const existing = await db.query(
              "select status from ika_newsletter_deliveries where newsletter_id = $1 and user_id = $2",
              [newsletterId, deliveryUserId]
            );
            if (existing[0]?.status === "SENT") sent++;
            else unknown++;
            continue;
          }

          try {
            await sendEmail({ to: subscriber.email, subject: nl.subject, text: `${nl.content ?? ""}${footer}` });
          } catch (error) {
            const reason = String(error?.message ?? "Résultat de livraison incertain").slice(0, 300);
            const state = error?.deliveryState === "FAILED" ? "FAILED" : "UNKNOWN";
            await db.query(
              "update ika_newsletter_deliveries set status = $3, last_error = $4, updated_at = now() where newsletter_id = $1 and user_id = $2",
              [newsletterId, deliveryUserId, state, reason]
            );
            if (state === "FAILED") failed++;
            else unknown++;
            continue;
          }

          // Si cette écriture échoue après acceptation du fournisseur, le statut reste SENDING.
          // Une reprise le classe UNKNOWN au lieu de renvoyer potentiellement le même message.
          await db.query(
            "update ika_newsletter_deliveries set status = 'SENT', sent_at = now(), last_error = null, updated_at = now() where newsletter_id = $1 and user_id = $2",
            [newsletterId, deliveryUserId]
          );
          sent++;
        }

        const [deliveryRows, remainingRows] = await Promise.all([
          db.query(
            "select status, count(*)::int as count from ika_newsletter_deliveries where newsletter_id = $1 group by status",
            [newsletterId]
          ),
          db.query(
            `select count(*)::int as count
               from ika_newsletter_optin o
               join ika_users u on u.id = o.user_id
              where u.email is not null
                and not exists (
                  select 1 from ika_newsletter_deliveries d
                   where d.newsletter_id = $1 and d.user_id = u.id
                     and d.status in ('SENT', 'SENDING', 'UNKNOWN')
                )
                and not exists (
                  select 1 from ika_newsletter_deliveries d
                   where d.newsletter_id = $1 and d.user_id = u.id
                     and d.status = 'FAILED' and d.attempts >= 3
                )`,
            [newsletterId]
          ),
        ]);
        const totals = { SENDING: 0, SENT: 0, FAILED: 0, UNKNOWN: 0 };
        for (const row of deliveryRows) if (Object.hasOwn(totals, row.status)) totals[row.status] = Number(row.count);
        const remaining = Number(remainingRows[0]?.count ?? 0);
        const unresolved = totals.FAILED + totals.UNKNOWN + totals.SENDING;
        const complete = remaining === 0 && unresolved === 0;
        const finalStatus = complete ? "SENT" : "DRAFT";
        const summaryParts = [];
        if (remaining > 0) summaryParts.push(`${remaining} destinataire(s) restent à traiter ; relancer la campagne pour poursuivre les lots de 500.`);
        if (totals.FAILED > 0) summaryParts.push(`${totals.FAILED} refus explicites (3 tentatives maximum par destinataire).`);
        if (totals.UNKNOWN > 0) summaryParts.push(`${totals.UNKNOWN} résultat(s) incertain(s) à vérifier auprès du fournisseur.`);
        if (totals.SENDING > 0) summaryParts.push(`${totals.SENDING} envoi(s) resté(s) en cours, à vérifier.`);
        const summary = summaryParts.length ? summaryParts.join(" ") : null;
        await db.transaction(async (tx) => {
          await tx.query(
            "update ika_newsletters set status = $2, recipients = $3, failed = $4, last_error = $5, sent_at = case when $2 = 'SENT' then sent_at else null end where id = $1",
            [newsletterId, finalStatus, totals.SENT, unresolved, summary]
          );
          await accounts.audit(userId, "NEWSLETTER_SEND", null,
            `${newsletterId} lot_envoyé=${sent} total_envoyé=${totals.SENT} refus=${totals.FAILED} incertains=${totals.UNKNOWN} restants=${remaining} statut=${finalStatus}`, tx);
        });
        return {
          id: newsletterId, status: finalStatus, recipients: totals.SENT,
          failed: totals.FAILED, unknown: totals.UNKNOWN, remaining,
          retryable: remaining > 0, requiresReview: totals.UNKNOWN > 0 || totals.SENDING > 0 || (totals.FAILED > 0 && remaining === 0),
        };
      } catch (error) {
        try { await release("Erreur technique pendant l'envoi ; les livraisons SENDING doivent être vérifiées avant relance."); } catch { /* préserver l'erreur initiale */ }
        throw error;
      }
    },
    /** Consentement d'un compte à la newsletter (action de la personne elle-même, pas du personnel). */
    async setNewsletterOptIn(userId, on) {
      const subscribed = on === true;
      await db.transaction(async (tx) => {
        const changed = subscribed
          ? await tx.query(
              "insert into ika_newsletter_optin (user_id) values ($1) on conflict (user_id) do nothing returning user_id",
              [userId]
            )
          : await tx.query("delete from ika_newsletter_optin where user_id = $1 returning user_id", [userId]);
        // Une action idempotente sans changement d'état ne crée pas de faux événement.
        if (changed.length) {
          await tx.query(
            "insert into ika_newsletter_consent_events (user_id, event, source, policy_version) values ($1, $2, 'account_settings', 'newsletter-v1')",
            [userId, subscribed ? "SUBSCRIBED" : "UNSUBSCRIBED"]
          );
        }
      });
      return { subscribed };
    },
    async newsletterOptIn(userId) {
      const rows = await db.query("select 1 from ika_newsletter_optin where user_id = $1", [userId]);
      return { subscribed: rows.length > 0 };
    },
    async newsletterConsentHistory(userId) {
      const rows = await db.query(
        "select event, occurred_at, source, policy_version from ika_newsletter_consent_events where user_id = $1 order by occurred_at desc, id desc limit 30",
        [userId]
      );
      return rows.map((row) => ({
        event: row.event,
        occurred_at: row.occurred_at?.toISOString?.() ?? row.occurred_at,
        source: row.source,
        policy_version: row.policy_version,
      }));
    },
    /** Pages légales (CGU, confidentialité). */
    async getLegalPages(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const keys = ["legal_cgu", "legal_privacy", "legal_mentions"];
      const rows = await db.query("select key, value from ika_settings where key = any($1)", [keys]);
      const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
      return {
        cgu: map.legal_cgu || "",
        privacy: map.legal_privacy || "",
        mentions: map.legal_mentions || "",
      };
    },
    async saveLegalPages(userId, input) {
      await accounts.requirePermission(userId, "owner.stats");
      if (["cgu", "privacy", "mentions"].some((k) => input[k] != null && typeof input[k] !== "string")) throw badRequest("Les pages légales doivent être du texte.");
      const allowed = {
        legal_cgu: String(input.cgu ?? "").slice(0, 10000),
        legal_privacy: String(input.privacy ?? "").slice(0, 10000),
        legal_mentions: String(input.mentions ?? "").slice(0, 5000),
      };
      for (const [k, v] of Object.entries(allowed)) {
        await db.query("insert into ika_settings (key, value) values ($1, $2) on conflict (key) do update set value = $2", [k, v]);
      }
      await accounts.audit(userId, "LEGAL_UPDATE", null, "cgu,privacy,mentions");
      onSettingsChanged();
      return this.getLegalPages(userId);
    },
    /** Paramètres SEO de base. */
    async getSeoSettings(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const keys = ["seo_title", "seo_description", "seo_keywords"];
      const rows = await db.query("select key, value from ika_settings where key = any($1)", [keys]);
      const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
      return {
        title: map.seo_title || brand() + " – Immobilier au Mali",
        description: map.seo_description || "Maisons, appartements, terrains et locaux au Mali.",
        keywords: map.seo_keywords || "immobilier, mali, bamako, vente, location",
      };
    },
    async saveSeoSettings(userId, input) {
      await accounts.requirePermission(userId, "owner.stats");
      const allowed = {
        seo_title: String(input.title ?? "").trim().slice(0, 120),
        seo_description: String(input.description ?? "").trim().slice(0, 300),
        seo_keywords: String(input.keywords ?? "").trim().slice(0, 200),
      };
      for (const [k, v] of Object.entries(allowed)) {
        if (v) await db.query("insert into ika_settings (key, value) values ($1, $2) on conflict (key) do update set value = $2", [k, v]);
      }
      await accounts.audit(userId, "SEO_UPDATE", null, "title,description,keywords");
      onSettingsChanged();
      return this.getSeoSettings(userId);
    },
    /** Envoi d'une notification collective (in-app). */
    async broadcastNotification(userId, { title, body, target = "ALL" } = {}) {
      await accounts.requirePermission(userId, "owner.stats");
      const t = String(title || "").trim().slice(0, 120);
      const b = String(body || "").trim().slice(0, 500);
      if (!t || !b) throw badRequest("Titre et message obligatoires.");
      // Refuser toute cible inconnue : une faute de frappe ne doit jamais élargir l'envoi à ALL.
      const targets = {
        ALL: "account_status = 'ACTIVE'",
        STAFF: "staff_role <> 'USER' and account_status = 'ACTIVE'",
        AGENCIES: "agency_name is not null and account_status = 'ACTIVE'",
      };
      if (!Object.hasOwn(targets, target)) throw badRequest("Cible de notification invalide.");
      const where = targets[target];
      // Une seule requête pour tous les destinataires : aucun plafond silencieux, et aucun envoi à moitié fait.
      const rows = await db.query(
        `with envoi as (
           insert into ika_notifications (id, user_id, kind, title, body)
           select 'nt_' || replace(gen_random_uuid()::text, '-', ''), user_id, 'BROADCAST', $1, $2 from ika_profiles where ${where}
           returning 1)
         select count(*)::int as n from envoi`,
        [t, b]
      );
      const sent = Number(rows[0]?.n ?? 0);
      await accounts.audit(userId, "BROADCAST", null, `${target} · ${sent} destinataires · ${t}`);
      return { sent, target, title: t };
    },

    /** Pipeline CRM complet (7 étapes). Lecture alignée sur l'écriture (P1) : contenu.gerer. */
    async crmPipeline(userId) {
      // Lecture seule ; les écritures du pipeline exigent toujours « contenu.gerer ».
      await accounts.requirePermission(userId, "analytics.read");
      const rows = await db.query(
        `select p.id, p.listing_id, p.contact_name, p.contact_phone, p.stage, p.note, p.updated_at, p.user_id, to_char(p.follow_up_at, 'YYYY-MM-DD') as follow_up_at, l.title
         from ika_crm_pipeline p
         left join ika_listings l on l.id = p.listing_id
         order by p.updated_at desc limit 100`
      ).catch(() => []);
      const counts = await db.query(
        "select stage, count(*)::int as n from ika_crm_pipeline group by stage"
      ).catch(() => []);
      return {
        items: rows.map(r => ({
          id: r.id, listingId: r.listing_id, title: r.title, name: r.contact_name,
          phone: r.contact_phone, stage: r.stage, note: r.note,
          updatedAt: r.updated_at?.toISOString?.(), userId: r.user_id, followUpAt: r.follow_up_at
        })),
        counts: Object.fromEntries(counts.map(r => [r.stage, r.n])),
      };
    },
    async createPipelineItem(userId, input) {
      await accounts.requirePermission(userId, "contenu.gerer");
      const id = "pl_" + Date.now().toString(36);
      const stage = ["NEW","CONTACTED","VISIT_PLANNED","VISIT_DONE","NEGOTIATION","WON","LOST"].includes(input.stage) ? input.stage : "NEW";
      await db.query(
        `insert into ika_crm_pipeline (id, listing_id, contact_name, contact_phone, stage, note, created_by)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [id, input.listingId || null, String(input.name||"").slice(0,80), String(input.phone||"").slice(0,30), stage, String(input.note||"").slice(0,500), userId]
      );
      await accounts.audit(userId, "CRM_PIPELINE_CREATE", null, id);
      return { id, stage };
    },
    async updatePipelineStage(userId, itemId, stage) {
      await accounts.requirePermission(userId, "contenu.gerer");
      const allowed = ["NEW","CONTACTED","VISIT_PLANNED","VISIT_DONE","NEGOTIATION","WON","LOST"];
      if (!allowed.includes(stage)) throw badRequest("Étape invalide.");
      const rows = await db.query(
        "update ika_crm_pipeline set stage = $2, updated_at = now() where id = $1 returning id, stage",
        [itemId, stage]
      );
      if (!rows.length) throw notFound("Élément introuvable.");
      await accounts.audit(userId, "CRM_PIPELINE_STAGE", null, `${itemId} → ${stage}`);
      return rows[0];
    },


    /** Gestion des langues. */
    async getLanguages(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select code, label, active from ika_languages order by label").catch(() => []);
      return rows;
    },
    async toggleLanguage(userId, code) {
      await accounts.requirePermission(userId, "owner.stats");
      await db.query("update ika_languages set active = not active where code = $1", [code]);
      await accounts.audit(userId, "LANGUAGE_TOGGLE", null, code);
      onSettingsChanged();
      return { code, toggled: true };
    },
    /** Redirections. */
    async getRedirects(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select id, from_path, to_path, active from ika_redirects order by created_at desc limit 50").catch(() => []);
      return rows;
    },
    async createRedirect(userId, input) {
      await accounts.requirePermission(userId, "owner.stats");
      const id = "rd_" + Date.now().toString(36);
      const from = trimPath(String(input.from || "").slice(0, 200));
      const to = trimPath(String(input.to || "").slice(0, 200));
      if (!from || !to) throw badRequest("Chemins source et cible obligatoires.");
      // Redirections internes seulement (pas d'adresse externe : ce serait une redirection ouverte exploitable pour l'hameçonnage).
      if (!SITE_PATH.test(from) || !SITE_PATH.test(to)) throw badRequest("Chemins invalides : ils doivent commencer par « / » (pas d'adresse complète, pas de paramètres).");
      if (from === "/" || from === "/admin.html" || from.startsWith("/api/") || from === "/api") throw badRequest("Cette adresse source ne peut pas être redirigée.");
      if (from === to) throw badRequest("La source et la cible sont identiques.");
      const loop = await db.query("select id from ika_redirects where from_path = $1 and active = true limit 1", [to]);
      if (loop.length) throw badRequest("La cible est déjà redirigée ailleurs : cela ferait une chaîne ou une boucle.");
      await db.query(
        "insert into ika_redirects (id, from_path, to_path) values ($1, $2, $3)",
        [id, from, to]
      );
      await accounts.audit(userId, "REDIRECT_CREATE", null, from);
      onSettingsChanged();
      return { id, from, to };
    },
    /** Gestion des catégories. */
    async getCategories(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select code, label, active, family from ika_categories order by label").catch(() => []);
      return rows;
    },
    async toggleCategory(userId, code) {
      await accounts.requirePermission(userId, "owner.stats");
      await db.query("update ika_categories set active = not active where code = $1", [code]);
      await accounts.audit(userId, "CATEGORY_TOGGLE", null, code);
      onSettingsChanged();
      return { code, toggled: true };
    },
    async setCategoryFamily(userId, code, family) {
      await accounts.requirePermission(userId, "owner.stats");
      if (!["LAND", "DWELLING", "PROFESSIONAL"].includes(family)) throw badRequest("Famille inconnue.");
      const rows = await db.query("update ika_categories set family = $2 where code = $1 returning code", [code, family]);
      if (!rows.length) throw badRequest("Catégorie inconnue.");
      await accounts.audit(userId, "CATEGORY_FAMILY", null, `${code}:${family}`);
      onSettingsChanged();
      return { code, family };
    },
    /** Analyse des tendances (prix médians, volumes). */
    async trends(userId, { days = 90 } = {}) {
      await accounts.requirePermission(userId, "analytics.read");
      const byCategory = await db.query(
        `select category, count(*)::int as n,
                percentile_cont(0.5) within group (order by price)::float8 as median
         from ika_listings
         where status = 'PUBLISHED' and created_at > now() - ($1 || ' days')::interval and price > 0
         group by category order by n desc`, [days]
      );
      const byNeighborhood = await db.query(
        `select neighborhood, count(*)::int as n
         from ika_listings
         where status = 'PUBLISHED' and created_at > now() - ($1 || ' days')::interval
         group by neighborhood order by n desc limit 10`, [days]
      );
      return {
        period: days,
        byCategory: byCategory.map(r => ({ category: r.category, count: r.n, medianPrice: Math.round(r.median || 0) })),
        topNeighborhoods: byNeighborhood.map(r => ({ neighborhood: r.neighborhood, count: r.n })),
      };
    },
    /** Données pour graphiques (annonces par mois, contacts par jour). */
    async chartData(userId, { days = 30 } = {}) {
      await accounts.requirePermission(userId, "analytics.read");
      const listings = await db.query(
        `select date_trunc('day', created_at)::date as day, count(*)::int as n
         from ika_listings where created_at > now() - ($1 || ' days')::interval
         group by 1 order by 1`, [days]
      );
      const contacts = await db.query(
        `select date_trunc('day', created_at)::date as day, count(*)::int as n
         from ika_contact_events where created_at > now() - ($1 || ' days')::interval
         group by 1 order by 1`, [days]
      ).catch(() => []);
      // Fréquentation : lit UNIQUEMENT les agrégats (ika_agg_daily / ika_agg_hourly), alimentés par l'agrégation manuelle.
      const span = String(Math.min(365, Math.max(1, Number(days) || 30)));
      const daily = await db.query(
        `select day::text as day,
                coalesce(sum(value) filter (where metric like 'event.%'), 0)::float as actions,
                coalesce(sum(value) filter (where metric = 'users.active'), 0)::float as active_users,
                coalesce(sum(value) filter (where metric = 'visitors.unique'), 0)::float as unique_visitors
           from ika_agg_daily
          where method_version = $1 and dim_type = '' and day > current_date - ($2 || ' days')::interval
          group by day order by day`, [METHOD_VERSION, span]).catch(() => []);
      const hourly = await db.query(
        `select extract(hour from hour_start)::int as hour, sum(value)::float as actions
           from ika_agg_hourly
          where method_version = $1 and metric like 'event.%' and hour_start > now() - ($2 || ' days')::interval
          group by 1 order by 1`, [METHOD_VERSION, span]).catch(() => []);
      const last = await db.query("select max(day)::text as day from ika_agg_daily where method_version = $1", [METHOD_VERSION]).catch(() => []);
      const peak = new Map(hourly.map((r) => [r.hour, r.actions]));
      return {
        listings: listings.map(r => ({ day: r.day, n: r.n })),
        contacts: contacts.map(r => ({ day: r.day, n: r.n })),
        traffic: {
          lastAggregatedDay: last[0]?.day ?? null,
          daily: daily.map((r) => ({ day: r.day, actions: r.actions, activeUsers: r.active_users, uniqueVisitors: r.unique_visitors })),
          byHour: Array.from({ length: 24 }, (_, hour) => ({ hour, actions: peak.get(hour) ?? 0 })),
          // Vrai tant qu'aucun identifiant de visiteur n'est collecté : les « visiteurs uniques » sont alors indisponibles (jamais estimés).
          uniqueVisitorsAvailable: daily.some((r) => r.unique_visitors > 0),
        },
      };
    },
    /** Pipeline CRM : mise à jour du statut d'une visite. */
    async updateVisitStatus(userId, visitId, status) {
      await accounts.requirePermission(userId, "moderation.review");
      const allowed = ["PENDING", "ACCEPTED", "DECLINED", "CANCELLED"];
      if (!allowed.includes(status)) throw badRequest("Statut invalide.");
      const rows = await db.query(
        "update ika_visit_requests set status = $2, answered_at = now() where id = $1 returning id, status",
        [visitId, status]
      );
      if (!rows.length) throw notFound("Visite introuvable.");
      await accounts.audit(userId, "CRM_VISIT_STATUS", null, `${visitId} → ${status}`);
      return rows[0];
    },



    /** Réclamations côté client. */
    async myComplaints(userId) {
      const rows = await db.query(
        `select r.id, r.listing_id, r.reason, r.status, r.created_at, r.resolution, l.title
         from ika_reports r left join ika_listings l on l.id = r.listing_id
         where r.reporter_id = $1 order by r.created_at desc limit 50`,
        [userId]
      );
      return rows.map(r => ({
        id: r.id, listingId: r.listing_id, title: r.title, reason: r.reason,
        status: r.status, resolution: r.resolution,
        createdAt: r.created_at?.toISOString?.()
      }));
    },
    async createMyComplaint(userId, input) {
      const id = "rp_" + Date.now().toString(36);
      const reason = String(input.reason || "").trim().slice(0, 200);
      const details = String(input.details || "").trim().slice(0, 1000);
      if (!reason) throw badRequest("Motif obligatoire.");
      await db.query(
        "insert into ika_reports (id, reporter_id, listing_id, reason, details, status) values ($1, $2, $3, $4, $5, 'OPEN')",
        [id, userId, input.listingId || null, reason, details]
      );
      return { id, status: "OPEN" };
    },
    async myComplaintDetail(userId, reportId) {
      const reports = await db.query(
        "select id, listing_id, reason, details, status, resolution, created_at, resolved_at, closed_at from ika_reports where id = $1 and reporter_id = $2",
        [reportId, userId]
      );
      if (!reports.length) throw notFound("Réclamation introuvable.");
      // Le plaignant voit ses propres commentaires et les réponses que l'équipe a choisi de lui rendre visibles ; jamais les notes internes.
      const comments = await db.query(
        "select content, created_at, (author_id is distinct from $2) as from_team from ika_complaint_comments where report_id = $1 and (author_id = $2 or visible_to_complainant) order by created_at",
        [reportId, userId]
      );
      return {
        ...reports[0],
        created_at: reports[0].created_at?.toISOString?.(),
        resolved_at: reports[0].resolved_at?.toISOString?.(),
        closed_at: reports[0].closed_at?.toISOString?.(),
        comments: comments.map(c => ({ content: c.content, at: c.created_at?.toISOString?.(), fromTeam: Boolean(c.from_team) })),
      };
    },
    async addMyComment(userId, reportId, content) {
      const reports = await db.query("select id from ika_reports where id = $1 and reporter_id = $2", [reportId, userId]);
      if (!reports.length) throw notFound("Réclamation introuvable.");
      const id = newId("cc");
      const text = String(content || "").trim().slice(0, 1000);
      if (!text) throw badRequest("Commentaire vide.");
      await db.query(
        "insert into ika_complaint_comments (id, report_id, author_id, content) values ($1, $2, $3, $4)",
        [id, reportId, userId, text]
      );
      return { id };
    },
    /** Workflow riche des réclamations. */
    async getComplaint(userId, reportId) {
      await accounts.requirePermission(userId, "moderation.review");
      const reports = await db.query(
        `select r.*, l.title from ika_reports r left join ika_listings l on l.id = r.listing_id where r.id = $1`,
        [reportId]
      );
      if (!reports.length) throw notFound("Réclamation introuvable.");
      const comments = await db.query(
        "select id, author_id, content, visible_to_complainant, created_at from ika_complaint_comments where report_id = $1 order by created_at",
        [reportId]
      ).catch(() => []);
      return {
        ...reports[0],
        created_at: reports[0].created_at?.toISOString?.(),
        resolved_at: reports[0].resolved_at?.toISOString?.(),
        closed_at: reports[0].closed_at?.toISOString?.(),
        comments: comments.map(c => ({ ...c, created_at: c.created_at?.toISOString?.() })),
      };
    },
    async assignComplaint(userId, reportId, assigneeId) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const rows = await tx.query(
          "update ika_reports set assigned_to = $2, status = case when status = 'OPEN' then 'IN_PROGRESS' else status end where id = $1 returning id, assigned_to, status",
          [reportId, assigneeId || null]
        );
        if (!rows.length) throw notFound("Réclamation introuvable.");
        await accounts.audit(userId, "COMPLAINT_ASSIGN", null, `${reportId} → ${assigneeId}`, tx);
        return rows[0];
      });
    },
    /** Note interne par défaut. Elle n'est visible du plaignant que si l'équipe le demande explicitement (visibleToComplainant === true). */
    async addComplaintComment(userId, reportId, content, visibleToComplainant = false) {
      await accounts.requirePermission(userId, "moderation.review");
      const id = newId("cc");
      const visible = visibleToComplainant === true;
      const text = String(content || "").trim().slice(0, 1000);
      if (!text) throw badRequest("Commentaire vide.");
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_complaint_comments (id, report_id, author_id, content, visible_to_complainant) values ($1, $2, $3, $4, $5)",
          [id, reportId, userId, text, visible]
        );
        await accounts.audit(userId, "COMPLAINT_COMMENT", null, `${reportId} ${visible ? "visible du plaignant" : "note interne"}`, tx);
      });
      return { id, content: text, visibleToComplainant: visible };
    },
    async closeComplaint(userId, reportId) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const rows = await tx.query(
          "update ika_reports set status = 'CLOSED', closed_at = now() where id = $1 and status in ('RESOLVED', 'DISMISSED') returning id, status",
          [reportId]
        );
        if (!rows.length) throw notFound("Réclamation non résolue ou introuvable.");
        await accounts.audit(userId, "COMPLAINT_CLOSE", null, reportId, tx);
        return rows[0];
      });
    },
    /** Workflow des réclamations. */
    async resolveComplaint(userId, reportId, resolution) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const rows = await tx.query(
          `update ika_reports set status = 'RESOLVED', resolution = $2, resolved_at = now(), assigned_to = $3
           where id = $1 returning id, status`,
          [reportId, String(resolution || "").slice(0, 500), userId]
        );
        if (!rows.length) throw notFound("Réclamation introuvable.");
        await accounts.audit(userId, "COMPLAINT_RESOLVE", null, reportId, tx);
        return rows[0];
      });
    },
    /** Alertes d'incident. Lecture alignée sur l'écriture (P1) : même permission que createIncident/resolveIncident. */
    async listIncidents(userId) {
      await accounts.requirePermission(userId, "moderation.review");
      const rows = await db.query(
        "select id, kind, severity, message, resolved, created_at from ika_incidents order by created_at desc limit 30"
      ).catch(() => []);
      return rows.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() }));
    },
    async createIncident(userId, input) {
      await accounts.requirePermission(userId, "moderation.review");
      const id = "inc_" + Date.now().toString(36);
      const kind = ["DB","PAYMENT","STORAGE","ERROR","OTHER"].includes(input.kind) ? input.kind : "OTHER";
      const severity = ["INFO","WARNING","CRITICAL"].includes(input.severity) ? input.severity : "WARNING";
      const message = String(input.message || "").trim().slice(0, 300);
      if (!message) throw badRequest("Message obligatoire.");
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_incidents (id, kind, severity, message) values ($1, $2, $3, $4)",
          [id, kind, severity, message]
        );
        await accounts.audit(userId, "INCIDENT_CREATE", null, id, tx);
      });
      return { id, kind, severity };
    },
    async resolveIncident(userId, incidentId) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const changed = await tx.query(
          "update ika_incidents set resolved = true where id = $1 and resolved = false returning id",
          [incidentId]
        );
        if (changed.length) await accounts.audit(userId, "INCIDENT_RESOLVE", null, incidentId, tx);
        return { id: incidentId, resolved: true };
      });
    },
    /** Vue des réclamations / signalements. Lecture alignée sur l'écriture (P1). */
    async complaintsOverview(userId) {
      await accounts.requirePermission(userId, "moderation.review");
      const reports = await db.query(
        `select r.id, r.listing_id, r.reason, r.status, r.created_at, l.title
         from ika_reports r left join ika_listings l on l.id = r.listing_id
         where r.status in ('OPEN', 'IN_PROGRESS') order by r.created_at desc limit 50`
      );
      const userReports = await db.query(
        `select id, reporter_id, reported_id, reason, status, created_at
         from ika_user_reports where status = 'OPEN' order by created_at desc limit 50`
      );
      return {
        listingReports: reports.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() })),
        userReports: userReports.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() })),
      };
    },

    /**
     * Sauvegarde automatique (scheduler) : produit un vrai fichier pg_dump vérifié, puis journalise le résultat réel.
     * Un échec est journalisé (FAILED) ET ouvre un incident CRITICAL : plus jamais de « sauvegarde » qui n'a rien sauvegardé.
     * `force` : déclenchement manuel, sans la protection contre les doublons (plusieurs instances / redémarrages).
     */
    async autoBackup({ force = false, actorId = null } = {}) {
      if (!force) {
        const recent = await db.query("select id from ika_backup_log where auto = true and status = 'OK' and created_at > now() - interval '20 hours' limit 1");
        if (recent.length) return { skipped: true, reason: "Une sauvegarde automatique réussie date de moins de 20 heures." };
      }
      const id = "bk_auto_" + Date.now().toString(36);
      let result = null; let failure = null;
      if (!backup) failure = "Sauvegarde non configurée sur ce serveur.";
      else { try { result = await backup.backup(); } catch (error) { failure = String(error?.message ?? error).slice(0, 300); } }
      if (result) {
        await db.transaction(async (tx) => {
          await tx.query(
            "insert into ika_backup_log (id, kind, note, auto, status, file_name, size_bytes, sha256, verified_at) values ($1, 'AUTO', 'Sauvegarde automatique', true, 'OK', $2, $3, $4, now())",
            [id, result.fileName, result.sizeBytes, result.sha256]
          );
          if (actorId) await accounts.audit(actorId, "BACKUP_AUTO_MANUAL", null, `${id} OK`, tx);
        });
        return { id, kind: "AUTO", status: "OK", fileName: result.fileName, sizeBytes: result.sizeBytes, sha256: result.sha256 };
      }
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_backup_log (id, kind, note, auto, status, error) values ($1, 'AUTO', 'Sauvegarde automatique en échec', true, 'FAILED', $2)",
          [id, failure]
        );
        const message = "Sauvegarde automatique en échec";
        const open = await tx.query("select id from ika_incidents where kind = 'DB' and message = $1 and resolved = false limit 1", [message]);
        if (!open.length) {
          await tx.query(
            "insert into ika_incidents (id, kind, severity, message, auto) values ($1, 'DB', 'CRITICAL', $2, true)",
            ["inc_auto_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), message]
          );
        }
        if (actorId) await accounts.audit(actorId, "BACKUP_AUTO_MANUAL", null, `${id} FAILED`, tx);
      });
      return { id, kind: "AUTO", status: "FAILED", error: failure };
    },
    /** Déclenchement manuel (route HTTP) : SUPERADMIN uniquement, journalisé. */
    async autoBackupNow(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      return this.autoBackup({ force: true, actorId: userId });
    },
    /** Contrôle d'intégrité d'une sauvegarde déjà faite (fichier présent, empreinte inchangée, archive lisible). Ce n'est PAS une restauration. */
    async verifyBackup(userId, backupId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select id, file_name from ika_backup_log where id = $1", [backupId]);
      if (!rows.length) throw notFound("Sauvegarde introuvable.");
      if (!rows[0].file_name) throw badRequest("Cette ligne est une simple note : aucun fichier à vérifier.");
      if (!backup) throw badRequest("Vérification indisponible : sauvegarde non configurée sur ce serveur.");
      const check = await backup.verify(rows[0].file_name);
      await db.transaction(async (tx) => {
        if (check.ok) await tx.query("update ika_backup_log set verified_at = now(), status = 'OK', error = null where id = $1", [backupId]);
        else await tx.query("update ika_backup_log set status = 'FAILED', error = $2 where id = $1", [backupId, String(check.reason).slice(0, 300)]);
        await accounts.audit(userId, "BACKUP_VERIFY", null, `${backupId} ${check.ok ? "ok" : "échec"}`, tx);
      });
      return { id: backupId, ok: check.ok, reason: check.reason ?? null };
    },
    async autoCheckIncidentsNow(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      return this.autoCheckIncidents({ actorId: userId });
    },
    /** Vérification automatique des incidents. */
    async autoCheckIncidents({ actorId = null } = {}) {
      const incidents = [];
      // Base de données
      const dbOk = await db.query("select 1 as ok").then(() => true).catch(() => false);
      if (!dbOk) {
        incidents.push({ kind: "DB", severity: "CRITICAL", message: "Base de données inaccessible" });
      }
      // Paiements en attente depuis plus de 3 jours
      const pending = await db.query(
        "select count(*)::int as n from ika_payments where status = 'PENDING' and created_at < now() - interval '3 days'"
      );
      if ((pending[0]?.n ?? 0) > 5) {
        incidents.push({ kind: "PAYMENT", severity: "WARNING", message: `${pending[0].n} paiements en attente depuis plus de 3 jours` });
      }
      // Signalements ouverts nombreux
      const reports = await db.query("select count(*)::int as n from ika_reports where status = 'OPEN'");
      if ((reports[0]?.n ?? 0) > 10) {
        incidents.push({ kind: "OTHER", severity: "WARNING", message: `${reports[0].n} signalements ouverts` });
      }
      // Les insertions et, pour un contrôle manuel, la trace d'audit sont atomiques.
      return db.transaction(async (tx) => {
        let created = 0;
        for (const inc of incidents) {
          const exists = await tx.query(
            "select id from ika_incidents where kind = $1 and message = $2 and resolved = false limit 1",
            [inc.kind, inc.message]
          );
          if (!exists.length) {
            const id = "inc_auto_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            const inserted = await tx.query(
              "insert into ika_incidents (id, kind, severity, message, auto) values ($1, $2, $3, $4, true) returning id",
              [id, inc.kind, inc.severity, inc.message]
            );
            if (inserted.length) created += 1;
          }
        }
        if (actorId) await accounts.audit(actorId, "INCIDENTS_CHECK_MANUAL", null, String(created), tx);
        return { checked: true, created };
      });
    },
    /** Démarre le scheduler (sauvegarde toutes les 24 h, vérification toutes les 15 min). Minuteries « unref » : elles n'empêchent pas l'arrêt du processus. */
    startScheduler() {
      const keep = (timer) => { timer?.unref?.(); return timer; };
      keep(setInterval(() => this.autoBackup().catch(() => {}), 24 * 60 * 60 * 1000));
      keep(setInterval(() => this.autoCheckIncidents().catch(() => {}), 15 * 60 * 1000));
      // Première vérification au démarrage ; la sauvegarde du jour démarre peu après si aucune n'a réussi dans les 20 dernières heures.
      keep(setTimeout(() => this.autoCheckIncidents().catch(() => {}), 5000));
      keep(setTimeout(() => this.autoBackup().catch(() => {}), 60_000));
      return { started: true };
    },
    /** Journal des sauvegardes. */
    async listBackups(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const rows = await db.query("select id, kind, note, status, file_name, size_bytes, sha256, verified_at, error, created_at from ika_backup_log order by created_at desc limit 30");
      return rows.map(r => ({ ...r, created_at: r.created_at?.toISOString?.(), verified_at: r.verified_at?.toISOString?.() ?? null }));
    },
    /** Simple NOTE dans le journal (statut LOGGED) : aucun fichier n'est créé. Pour une vraie copie, voir autoBackup. */
    async logBackup(userId, note = "Sauvegarde manuelle") {
      await accounts.requirePermission(userId, "owner.stats");
      const id = "bk_" + Date.now().toString(36);
      await db.transaction(async (tx) => {
        await tx.query(
          "insert into ika_backup_log (id, kind, note, created_by) values ($1, 'MANUAL', $2, $3)",
          [id, String(note).slice(0, 200), userId]
        );
        await accounts.audit(userId, "BACKUP_LOG", null, note, tx);
      });
      return { id, note };
    },
    /** Paramètres généraux de la plateforme (lecture / écriture SUPERADMIN). */
    async getSettings(userId) {
      await accounts.requirePermission(userId, "owner.stats");
      const keys = ["platform_name", "contact_email", "contact_phone", "default_currency"];
      const rows = await db.query("select key, value from ika_settings where key = any($1)", [keys]);
      const map = Object.fromEntries(rows.map(r => [r.key, r.value]));
      return {
        platformName: map.platform_name || DEFAULT_BRAND,
        contactEmail: map.contact_email || "",
        contactPhone: map.contact_phone || "",
        currency: map.default_currency || "XOF",
      };
    },
    async saveSettings(userId, input) {
      await accounts.requirePermission(userId, "owner.stats");
      const allowed = {
        platform_name: cleanBrand(input.platformName),
        contact_email: String(input.contactEmail ?? "").trim().slice(0, 120),
        contact_phone: String(input.contactPhone ?? "").trim().slice(0, 30),
        default_currency: String(input.currency ?? "XOF").trim().slice(0, 8),
      };
      for (const [k, v] of Object.entries(allowed)) {
        if (v) await db.query("insert into ika_settings (key, value) values ($1, $2) on conflict (key) do update set value = $2", [k, v]);
      }
      if (allowed.platform_name) setBrand(allowed.platform_name);
      await accounts.audit(userId, "SETTINGS_UPDATE", null, Object.keys(allowed).join(","));
      return this.getSettings(userId);
    },


    /** Marketing : campagnes et annonces sponsorisées. */
    async marketingOverview(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const campaigns = await db.query(
        "select id, name, kind, status, starts_at, ends_at, listing_id, link_url from ika_campaigns order by created_at desc limit 30"
      ).catch(() => []);
      const featured = await db.query(
        `select id, title, neighborhood, featured_until
         from ika_listings
         where featured_until > now() and status = 'PUBLISHED'
         order by featured_until desc limit 20`
      );
      return {
        campaigns: campaigns.map(c => ({
          id: c.id, name: c.name, kind: c.kind, status: c.status, listingId: c.listing_id ?? null, linkUrl: c.link_url ?? null,
          startsAt: c.starts_at?.toISOString?.(), endsAt: c.ends_at?.toISOString?.()
        })),
        featured: featured.map(f => ({
          id: f.id, title: f.title, neighborhood: f.neighborhood,
          until: f.featured_until?.toISOString?.()
        })),
      };
    },
    async createCampaign(userId, input) {
      await accounts.requirePermission(userId, "contenu.gerer");
      const id = "cp_" + Date.now().toString(36);
      const name = String(input.name || "").trim().slice(0, 80);
      const kind = CAMPAIGN_KINDS.includes(input.kind) ? input.kind : "PROMO";
      if (!name) throw badRequest("Nom de campagne obligatoire.");
      const f = await campaignFields(input);
      await db.query(
        `insert into ika_campaigns (id, name, kind, status, content, listing_id, image_url, link_url, cta_label, sort_order, starts_at, ends_at, created_by)
         values ($1, $2, $3, 'DRAFT', $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [id, name, kind, String(input.content || "").slice(0, 500), f.listingId, f.imageUrl, f.linkUrl, f.ctaLabel, f.sortOrder, f.startsAt, f.endsAt, userId]
      );
      await accounts.audit(userId, "CAMPAIGN_CREATE", null, name);
      return { id, name, kind, status: "DRAFT" };
    },
    /** Modifie une campagne non terminée. La période d'une campagne payée est exclusivement gérée par son cycle de vie. */
    async updateCampaign(userId, campaignId, input) {
      await accounts.requirePermission(userId, "contenu.gerer");
      return db.transaction(async (tx) => {
        const [campaign] = await tx.query(
          "select id, name, kind, status, sponsorship_order_id, content, listing_id, image_url, link_url, cta_label, sort_order, starts_at, ends_at from ika_campaigns where id = $1 for update",
          [campaignId],
        );
        if (!campaign) throw notFound("Campagne introuvable.");
        const [managedWorkflow] = await tx.query(
          "select 1 from ika_campaign_moderation_cases where campaign_id = $1 limit 1",
          [campaignId],
        );
        if (managedWorkflow) {
          throw badRequest("Cette campagne suit le workflow de modération ; toute modification doit passer par une nouvelle révision soumise par l'annonceur.");
        }
        if (campaign.status === "ENDED") throw badRequest("Une campagne terminée ne peut plus être modifiée.");
        const name = input.name === undefined ? campaign.name : String(input.name || "").trim().slice(0, 80);
        if (!name) throw badRequest("Nom de campagne obligatoire.");
        const merged = {
          content: campaign.content, listingId: campaign.listing_id, imageUrl: campaign.image_url,
          linkUrl: campaign.link_url, ctaLabel: campaign.cta_label, sortOrder: campaign.sort_order,
          startsAt: campaign.starts_at, endsAt: campaign.ends_at, ...input,
        };
        const f = await campaignFieldsWith(tx, merged);
        if (campaign.status === "ACTIVE") assertDiffusable(campaign.kind, f);
        const instant = (value) => value == null || value === "" ? null : new Date(value).getTime();
        if (campaign.sponsorship_order_id &&
            (instant(f.startsAt) !== instant(campaign.starts_at) || instant(f.endsAt) !== instant(campaign.ends_at))) {
          throw badRequest("La période d'une campagne sponsorisée payée est gérée automatiquement ; utilisez Pause/Reprendre.");
        }
        await tx.query(
          `update ika_campaigns
              set name = $2, content = $3, listing_id = $4, image_url = $5, link_url = $6,
                  cta_label = $7, sort_order = $8, starts_at = $9, ends_at = $10
            where id = $1`,
          [campaignId, name, String(merged.content || "").slice(0, 500), f.listingId, f.imageUrl,
            f.linkUrl, f.ctaLabel, f.sortOrder, f.startsAt, f.endsAt],
        );
        await accounts.audit(userId, "CAMPAIGN_UPDATE", null, name, tx);
        return { id: campaignId, name };
      });
    },
    /** Change l'état : DRAFT → ACTIVE, ACTIVE ⇄ PAUSED, tout → ENDED (définitif). Une campagne payée gèle sa durée pendant la pause. */
    async setCampaignStatus(userId, campaignId, status) {
      await accounts.requirePermission(userId, "contenu.gerer");
      if (!CAMPAIGN_STATUSES.includes(status)) throw badRequest("Statut invalide.");
      return db.transaction(async (tx) => {
        const [c] = await tx.query(
          `select id, name, kind, status, created_by, listing_id, image_url, link_url, sponsorship_order_id,
                  starts_at, ends_at, pause_started_at, paused_duration_ms, pause_reason
             from ika_campaigns where id = $1 for update`,
          [campaignId],
        );
        if (!c) throw notFound("Campagne introuvable.");
        if (status === "ACTIVE" && c.status === "PAUSED" && c.pause_reason === "ACCOUNT_RESTRICTED") {
          const [owner] = await tx.query("select account_status from ika_profiles where user_id = $1", [c.created_by]);
          if (owner?.account_status !== "ACTIVE") {
            throw badRequest("La campagne ne peut pas reprendre : la sanction du compte annonceur est toujours active.");
          }
        }
        if (c.status === "ENDED") throw badRequest("Une campagne terminée ne peut pas être réactivée : créez-en une nouvelle.");
        if (status === "DRAFT" && c.status !== "DRAFT") throw badRequest("Une campagne lancée ne revient pas en brouillon : mettez-la en pause.");
        if (status === "ACTIVE" && c.status === "PAUSED" && c.pause_reason === "CAMPAIGN_REVIEW") {
          throw badRequest("La reprise après modération est automatique uniquement lorsque la révision est approuvée.");
        }
        if (status === "ACTIVE" && c.status === "PAUSED" && c.pause_reason === "LISTING_REVIEW") {
          await accounts.requireStaff(userId, "SUPERADMIN");
        }
        if (status === "ACTIVE" && c.status === "PAUSED" && c.sponsorship_order_id && c.listing_id) {
          const [listing] = await tx.query(
            "select status, visibility, expires_at from ika_listings where id = $1",
            [c.listing_id],
          );
          if (!listing || listing.status !== "PUBLISHED" || listing.visibility === "HIDDEN" ||
              (listing.expires_at && new Date(listing.expires_at) <= new Date())) {
            throw badRequest("L'annonce liée doit être publiée, visible et non expirée avant la reprise de la campagne.");
          }
        }

        let approvedDestination = null;
        if (status === "ACTIVE" && c.kind === "SPONSORED") {
          const [workflow] = await tx.query(
            `select m.status, o.status as order_status, latest.details
               from ika_campaign_moderation_cases m
               join ika_campaigns campaign on campaign.id = m.campaign_id
               left join ika_commercial_orders o on o.id = campaign.sponsorship_order_id
               left join lateral (
                 select e.details from ika_campaign_moderation_events e
                  where e.case_id = m.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                  order by e.created_at desc, e.id desc limit 1
               ) latest on true
              where m.campaign_id = $1 order by m.revision desc limit 1`,
            [campaignId],
          );
          if (workflow) {
            if (!["APPROVED", "APPEAL_ACCEPTED"].includes(workflow.status)) {
              throw badRequest("Une campagne soumise au workflow doit être approuvée avant activation.");
            }
            if (!c.sponsorship_order_id || !["PAID", "ACTIVATED"].includes(workflow.order_status)) {
              throw badRequest("Le paiement doit être confirmé côté serveur avant activation de la campagne.");
            }
            const format = workflow.details?.format;
            approvedDestination = workflow.details?.destination ?? null;
            const destinationType = workflow.details?.destination?.type;
            const audience = workflow.details?.audience && typeof workflow.details.audience === "object" ? workflow.details.audience : {};
            const unsupportedAudience = (Array.isArray(workflow.details?.unsupportedAudienceKeys) && workflow.details.unsupportedAudienceKeys.length > 0) ||
              Object.keys(audience).some((key) => !["contexts", "categories"].includes(key));
            if (["VIDEO", "CAROUSEL"].includes(format) || unsupportedAudience) {
              throw badRequest("Ce format ou cette destination attend l'intégration du moteur de diffusion correspondant.");
            }
          }
        }
        if (status === "ACTIVE") assertDiffusable(c.kind, { listingId: c.listing_id, imageUrl: c.image_url, linkUrl: c.link_url, destination: approvedDestination });
        if (status === c.status) return { id: campaignId, status, unchanged: true };

        let auditNote = c.name;
        if (status === "ACTIVE" && c.sponsorship_order_id && !c.starts_at) {
          const [period] = await tx.query(
            "select coalesce(sum(duration_days * quantity), 0)::int as days from ika_order_items where order_id = $1",
            [c.sponsorship_order_id],
          );
          if (!period?.days || period.days < 1) throw badRequest("La durée payée de cette campagne est introuvable.");
          await tx.query(
            "update ika_campaigns set status = 'ACTIVE', starts_at = clock_timestamp(), ends_at = clock_timestamp() + ($2::text || ' days')::interval, pause_started_at = null, pause_reason = 'MANUAL' where id = $1",
            [campaignId, period.days],
          );
          auditNote = c.name + " — démarrage de la période payée (" + period.days + " jours)";
        } else if (status === "PAUSED" && c.sponsorship_order_id && c.status === "ACTIVE") {
          const [paused] = await tx.query(
            `update ika_campaigns
                set status = 'PAUSED', pause_started_at = clock_timestamp(), pause_reason = 'MANUAL'
              where id = $1 and ends_at is not null and ends_at > clock_timestamp()
              returning pause_started_at`,
            [campaignId],
          );
          if (!paused) throw badRequest("La période payée est déjà échue ; cette campagne ne peut plus être mise en pause.");
          auditNote = c.name + " — début de pause à " + new Date(paused.pause_started_at).toISOString();
        } else if (status === "ACTIVE" && c.sponsorship_order_id && c.status === "PAUSED" && c.starts_at) {
          if (!c.pause_started_at) {
            throw badRequest("Cette campagne était déjà en pause avant l'enregistrement du suivi des pauses. Une vérification Superadmin est nécessaire avant sa reprise.");
          }
          const [resumed] = await tx.query(
            `update ika_campaigns c
                set status = 'ACTIVE',
                    ends_at = c.ends_at + (resume.resumed_at - c.pause_started_at),
                    paused_duration_ms = c.paused_duration_ms +
                      greatest(0, floor(extract(epoch from (resume.resumed_at - c.pause_started_at)) * 1000)::bigint),
                    pause_started_at = null,
                     pause_reason = 'MANUAL'
               from (select clock_timestamp() as resumed_at) resume
              where c.id = $1 and c.status = 'PAUSED' and c.pause_started_at is not null
              returning c.ends_at, c.paused_duration_ms`,
            [campaignId],
          );
          if (!resumed) throw badRequest("La reprise de cette campagne n'a pas pu être enregistrée. Rechargez puis réessayez.");
          auditNote = c.name + " — reprise ; nouvelle fin " + new Date(resumed.ends_at).toISOString() +
            " ; pauses cumulées " + resumed.paused_duration_ms + " ms";
        } else if (status === "ENDED" && c.sponsorship_order_id && c.status === "PAUSED" && c.pause_started_at) {
          await tx.query(
            `update ika_campaigns c
                set status = 'ENDED',
                    paused_duration_ms = c.paused_duration_ms +
                      greatest(0, floor(extract(epoch from (clock_timestamp() - c.pause_started_at)) * 1000)::bigint),
                    pause_started_at = null,
                     pause_reason = 'MANUAL'
              where c.id = $1`,
            [campaignId],
          );
          auditNote = c.name + " — clôture définitive pendant une pause";
        } else {
          await tx.query("update ika_campaigns set status = $2 where id = $1", [campaignId, status]);
        }
        await accounts.audit(userId, "CAMPAIGN_" + status, null, auditNote, tx);
        return { id: campaignId, status };
      });
    },
    /**
     * PUBLIC (sans compte) : campagnes SPONSORED actives dans leur fenêtre de dates.
     * Une campagne liée à une annonce n'est servie que si l'annonce est encore publiée et visible ; sinon elle est ignorée.
     */
    async publicSponsored({ placement = "HOMEPAGE", country = "", city = "", commune = "", neighborhood = "", category = "", context = "", visitorHash = null, enabledPlacements = null } = {}) {
      const allowed = ["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"];
      const slot = String(placement || "HOMEPAGE").trim().toUpperCase();
      const countryKey = String(country || "").trim().slice(0, 80);
      const cityKey = String(city || "").trim().slice(0, 120);
      const communeKey = String(commune || "").trim().slice(0, 120);
      const neighborhoodKey = String(neighborhood || "").trim().slice(0, 120);
      const categoryKey = String(category || "").trim().slice(0, 80);
      const contextKey = String(context || slot).trim().toUpperCase().slice(0, 30);
      const visitor = /^[a-f0-9]{64}$/.test(String(visitorHash || "")) ? visitorHash : null;
      if (!allowed.includes(slot)) return [];
      if (slot === "CITY" && !cityKey) return [];
      if (slot === "NEIGHBORHOOD" && (!cityKey || !neighborhoodKey)) return [];
      if (slot === "CATEGORY" && !categoryKey) return [];
      const enabled = Array.isArray(enabledPlacements) ? new Set(enabledPlacements) : new Set(allowed);
      const eligiblePlacements = (slot === "NEIGHBORHOOD" ? [slot, "CITY"] : [slot]).filter((item) => enabled.has(item));
      if (!eligiblePlacements.length) return [];
      // Quota par annonceur selon le nombre d'annonceurs éligibles : les slots sont répartis avant de répéter un annonceur.
      // Plafond : trois impressions par campagne et par visiteur sur une fenêtre glissante de 24 h.
      const paid = await db.transaction(async (tx) => {
        if (visitor) await tx.query("select pg_advisory_xact_lock(hashtext($1))", [visitor]);
        await tx.query(`delete from ika_campaign_visitor_impressions where id in (
          select id from ika_campaign_visitor_impressions
           where shown_at < now() - interval '48 hours' order by shown_at limit 500
        )`);
        return tx.query(`with eligible as (
             select c.id, c.created_by, c.impressions_count, c.last_shown_at, target.destination, target.creative_assets,
                    row_number() over (
                      partition by c.created_by
                      order by c.impressions_count asc, c.last_shown_at asc nulls first, c.id asc
                    ) as advertiser_rank
               from ika_campaigns c
               left join lateral (
                 select e.details->'audience' as audience, e.details->'destination' as destination, e.details->'creativeAssets' as creative_assets
                   from ika_campaign_moderation_cases m
                   join ika_campaign_moderation_events e on e.case_id = m.id
                  where m.campaign_id = c.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                  order by m.revision desc, e.created_at desc, e.id desc limit 1
               ) target on true
              where c.kind = 'SPONSORED' and c.status = 'ACTIVE'
                and ((c.sponsorship_order_id is not null and c.sponsored_placement = any($1::text[]))
                  or ($9::boolean and c.sponsorship_order_id is null and c.sponsored_placement is null))
                and (c.starts_at is null or c.starts_at <= now()) and (c.ends_at is null or c.ends_at > now())
                and (c.sponsored_country is null or c.sponsored_country = $2)
                and (c.sponsored_city is null or c.sponsored_city = $3)
                and (c.sponsored_commune is null or c.sponsored_commune = $4)
                and (c.sponsored_neighborhood is null or c.sponsored_neighborhood = $5)
                and (c.sponsored_category is null or c.sponsored_category = $6)
                and (coalesce(target.audience->'contexts', '[]'::jsonb) = '[]'::jsonb or target.audience->'contexts' ? $7)
                and (coalesce(target.audience->'categories', '[]'::jsonb) = '[]'::jsonb or target.audience->'categories' ? $6)
                and (c.listing_id is null or exists (
                  select 1 from ika_listings l where l.id = c.listing_id
                    and l.status = 'PUBLISHED' and l.visibility <> 'HIDDEN'
                    and (l.expires_at is null or l.expires_at > now())
                ))
                and ($8::text is null or (
                  select count(*) from ika_campaign_visitor_impressions vi
                   where vi.campaign_id = c.id and vi.visitor_hash = $8
                     and vi.shown_at > now() - interval '24 hours'
                ) < 3)
           ), advertiser_count as (
             select count(distinct created_by)::int as total from eligible
           ), ranked as (
             select e.id, e.destination, e.creative_assets from eligible e cross join advertiser_count ac
              where e.advertiser_rank <= ceil(3.0 / greatest(1, ac.total))
           ), chosen as (
             select c.id, r.destination, r.creative_assets from ika_campaigns c join ranked r on r.id = c.id
              order by c.impressions_count asc, c.last_shown_at asc nulls first, c.id asc
              limit 3 for update of c skip locked
           ), updated as (
             update ika_campaigns c
                set impressions_count = c.impressions_count + 1, last_shown_at = now()
               from chosen where c.id = chosen.id
             returning c.id, c.name, c.content, c.listing_id, c.image_url, c.link_url, c.cta_label
           ), logged as (
             insert into ika_campaign_visitor_impressions
               (campaign_id, visitor_hash, country, city, commune, neighborhood)
             select id, $8, $2, $3, $4, $5 from updated where $8 is not null
           ) select updated.*, chosen.destination, chosen.creative_assets from updated join chosen on chosen.id = updated.id order by updated.id`,
          [eligiblePlacements, countryKey || null, cityKey || null, communeKey || null, neighborhoodKey || null, categoryKey || null, contextKey, visitor, slot === "HOMEPAGE"],
        );
      });
      const campaigns = paid;
      const ids = [...new Set(campaigns.map((c) => c.listing_id).filter(Boolean))];
      const cards = new Map();
      if (ids.length) {
        const rows = await db.query("select " + LISTING_COLUMNS + " from ika_listings where id = any($1::text[]) and status = 'PUBLISHED' and visibility <> 'HIDDEN' and (expires_at is null or expires_at > now())", [ids]);
        for (const row of rows) cards.set(row.id, toCard(row));
      }
      const clickParams = new URLSearchParams();
      for (const [key, value] of [["placement", slot], ["country", countryKey], ["city", cityKey], ["commune", communeKey], ["neighborhood", neighborhoodKey]]) {
        if (value) clickParams.set(key, value);
      }
      return campaigns.flatMap((c) => {
        const listing = c.listing_id ? cards.get(c.listing_id) ?? null : null;
        if (c.listing_id && !listing) return [];
        const type = String(c.destination?.type ?? "").toUpperCase();
        const value = String(c.destination?.value ?? c.link_url ?? "");
        const destinationUrl = listing ? "#/annonce/" + encodeURIComponent(listing.id)
          : type === "PHONE" ? "tel:" + value.replace(/[ ()-]/g, "")
            : type === "WHATSAPP" ? "https://wa.me/" + value.replace(/[ +()-]/g, "")
              : value;
        const query = clickParams.toString();
        const videoUrl = Array.isArray(c.creative_assets) ? c.creative_assets.find((url) => typeof url === "string" && /\.(mp4|webm)$/i.test(url)) || "" : "";
        return [{ id: c.id, name: c.name, text: c.content || "", imageUrl: c.image_url || listing?.imageUrl || "", videoUrl,
          destinationUrl, linkUrl: `/campaigns/sponsored/${encodeURIComponent(c.id)}/click${query ? "?" + query : ""}`,
          ctaLabel: c.cta_label || "Découvrir", listing }];
      });
    },
    /** Attribue un clic Appeler/WhatsApp ou un message réellement envoyé à la campagne ayant conduit à l'annonce. */
    async recordSponsoredContact(campaignId, listingId, channel, visitorHash = null) {
      const campaignKey = String(campaignId ?? "").trim().slice(0, 80);
      const listingKey = String(listingId ?? "").trim().slice(0, 80);
      const kind = String(channel ?? "").trim().toUpperCase();
      if (!campaignKey || !listingKey || !["PHONE", "WHATSAPP", "MESSAGE"].includes(kind)) return false;
      const visitor = /^[a-f0-9]{64}$/.test(String(visitorHash || "")) ? visitorHash : null;
      if (kind === "MESSAGE" && !visitor) return false;
      return db.transaction(async (tx) => {
        const [campaign] = await tx.query(
          `select c.id from ika_campaigns c
            left join lateral (
              select m.status from ika_campaign_moderation_cases m
               where m.campaign_id = c.id order by m.revision desc limit 1
            ) latest on true
           where c.id = $1 and c.listing_id = $2 and c.kind = 'SPONSORED' and c.status = 'ACTIVE'
             and (c.starts_at is null or c.starts_at <= now()) and (c.ends_at is null or c.ends_at > now())
             and (
               (c.sponsorship_order_id is null and c.sponsored_placement is null)
               or (c.sponsorship_order_id is not null
                   and latest.status in ('APPROVED', 'APPEAL_ACCEPTED')
                   and exists (select 1 from ika_commercial_orders o where o.id = c.sponsorship_order_id and o.status in ('PAID', 'ACTIVATED')))
             )`,
          [campaignKey, listingKey],
        );
        if (!campaign) return false;
        if (kind === "MESSAGE") {
          const [attribution] = await tx.query(
            `select id from ika_campaign_events
              where campaign_id = $1 and event_type = 'CLICK' and visitor_hash = $2
                and created_at > now() - interval '7 days'
              limit 1`,
            [campaignKey, visitor],
          );
          if (!attribution) return false;
        }
        const eventType = kind === "MESSAGE" ? "MESSAGE_SENT" : "CONTACT_CLICK";
        // Les clics de contact sont dédupliqués sur 30 secondes ; un message n'est compté qu'après
        // son insertion effective et chaque envoi réel est conservé comme événement distinct.
        if (visitor && kind !== "MESSAGE") {
          await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`campaign-contact:${campaignKey}:${kind}:${visitor}`]);
          const [recent] = await tx.query(
            `select id from ika_campaign_events
              where campaign_id = $1 and event_type = 'CONTACT_CLICK' and visitor_hash = $2
                and metadata->>'channel' = $3 and created_at > now() - interval '30 seconds'
              limit 1`,
            [campaignKey, visitor, kind],
          );
          if (recent) return true;
        }
        await tx.query(
          `insert into ika_campaign_events (campaign_id, event_type, visitor_hash, metadata)
           values ($1, $2, $3, $4::jsonb)`,
          [campaignKey, eventType, visitor, JSON.stringify({ channel: kind })],
        );
        return true;
      });
    },

    /**
     * Enregistre un clic public sur une campagne sponsorisée et renvoie sa destination réelle.
     * Aucun numéro, message, IP ou identifiant de compte n'est conservé ; seul le hash visiteur existant est utilisé pour limiter les doublons.
     */
    async recordSponsoredClick(campaignId, { visitorHash = null, placement = "", country = "", city = "", commune = "", neighborhood = "" } = {}) {
      const campaignKey = String(campaignId ?? "").trim().slice(0, 80);
      if (!campaignKey) throw notFound("Campagne publicitaire introuvable.");
      const visitor = /^[a-f0-9]{64}$/.test(String(visitorHash || "")) ? visitorHash : null;
      const slot = String(placement || "").trim().toUpperCase();
      const allowed = ["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"];
      const dimensions = [
        String(country || "").trim().slice(0, 80) || null,
        String(city || "").trim().slice(0, 120) || null,
        String(commune || "").trim().slice(0, 120) || null,
        String(neighborhood || "").trim().slice(0, 120) || null,
      ];
      return db.transaction(async (tx) => {
        const [campaign] = await tx.query(
          `select c.id, c.link_url, c.listing_id, c.sponsorship_order_id,
                  latest.status as moderation_status, latest.details->'destination' as destination,
                  l.status as listing_status, l.visibility as listing_visibility, l.expires_at as listing_expires_at
             from ika_campaigns c
             left join lateral (
               select m.status, submitted.details
                 from ika_campaign_moderation_cases m
                 left join lateral (
                   select e.details from ika_campaign_moderation_events e
                    where e.case_id = m.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                    order by e.created_at desc, e.id desc limit 1
                 ) submitted on true
                where m.campaign_id = c.id order by m.revision desc limit 1
             ) latest on true
             left join ika_listings l on l.id = c.listing_id
            where c.id = $1 and c.kind = 'SPONSORED' and c.status = 'ACTIVE'
              and (c.starts_at is null or c.starts_at <= now()) and (c.ends_at is null or c.ends_at > now())
              and (
                (c.sponsorship_order_id is null and c.sponsored_placement is null)
                or (c.sponsorship_order_id is not null
                    and latest.status in ('APPROVED', 'APPEAL_ACCEPTED')
                    and exists (select 1 from ika_commercial_orders o where o.id = c.sponsorship_order_id and o.status in ('PAID', 'ACTIVATED')))
              )
              and (c.listing_id is null or (l.status = 'PUBLISHED' and l.visibility <> 'HIDDEN' and (l.expires_at is null or l.expires_at > now())))
            for share of c`,
          [campaignKey],
        );
        if (!campaign) throw notFound("Cette campagne n'est plus disponible.");
        let destinationType = String(campaign.destination?.type ?? "").toUpperCase();
        let destinationValue = String(campaign.destination?.value ?? campaign.link_url ?? "").trim();
        let destinationUrl = "";
        if (campaign.listing_id) {
          destinationType = "INTERNAL";
          destinationUrl = "#/annonce/" + encodeURIComponent(campaign.listing_id) + "?campaign=" + encodeURIComponent(campaignKey);
        } else if (destinationType === "PHONE" || destinationType === "WHATSAPP") {
          const phone = destinationValue.replace(/[ ()-]/g, "");
          if (!/^\+?[0-9]{7,24}$/.test(phone)) throw badRequest("Destination téléphonique invalide.");
          destinationUrl = destinationType === "PHONE" ? "tel:" + phone : "https://wa.me/" + phone.replace(/^\+/, "");
        } else if (destinationType === "INTERNAL" || (!destinationType && destinationValue.startsWith("#/"))) {
          if (!/^#\/[\w\-./%?=&]{0,200}$/.test(destinationValue)) throw badRequest("Destination interne invalide.");
          destinationType = "INTERNAL";
          destinationUrl = destinationValue;
        } else {
          let parsed;
          try { parsed = new URL(destinationValue); } catch { throw badRequest("Destination publicitaire invalide."); }
          if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) {
            throw badRequest("La destination externe doit utiliser HTTPS.");
          }
          destinationType = "EXTERNAL";
          destinationUrl = parsed.toString();
        }
        const eventType = destinationType === "PHONE" ? "PHONE_CLICK"
          : destinationType === "WHATSAPP" ? "WHATSAPP_CLICK" : "CLICK";
        if (visitor) {
          await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`campaign-click:${campaignKey}:${eventType}:${visitor}`]);
          const [recent] = await tx.query(
            `select id from ika_campaign_events
              where campaign_id = $1 and event_type = $2 and visitor_hash = $3
                and created_at > now() - interval '30 seconds'
              limit 1`,
            [campaignKey, eventType, visitor],
          );
          if (!recent) {
            await tx.query(
              `insert into ika_campaign_events
                 (campaign_id, event_type, visitor_hash, placement, country, city, commune, neighborhood, metadata)
               values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
              [campaignKey, eventType, visitor, allowed.includes(slot) ? slot : null, ...dimensions, JSON.stringify({ destinationType })],
            );
          }
        } else {
          await tx.query(
            `insert into ika_campaign_events
               (campaign_id, event_type, placement, country, city, commune, neighborhood, metadata)
             values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
            [campaignKey, eventType, allowed.includes(slot) ? slot : null, ...dimensions, JSON.stringify({ destinationType })],
          );
        }
        return destinationUrl;
      });
    },

    /** PUBLIC : nom de la plateforme et coordonnées de contact (trois réglages, rien d'autre). */
    async publicPlatform() {
      const rows = await db.query("select key, value from ika_settings where key = any($1)", [["platform_name", "contact_email", "contact_phone", "legal_mentions"]]);
      const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
      // hasMentions : le pied de page serveur masque déjà le lien quand le texte n'est pas publié
      // (la route /mentions-legales répond alors 404). Le client doit appliquer la même règle.
      return { platformName: map.platform_name || DEFAULT_BRAND, contactEmail: map.contact_email || "", contactPhone: map.contact_phone || "", hasMentions: Boolean(String(map.legal_mentions ?? "").trim()) };
    },
    /**
     * PUBLIC : langues et catégories actives, telles que réglées dans l'Owner Control.
     * Sans ce point de lecture, les deux écrans enregistraient des valeurs que le site public
     * n'utilisait jamais (P1-f). Une table absente ou illisible ne casse pas le site : liste vide,
     * et le frontend garde ses valeurs par défaut.
     */
    async publicTaxonomy() {
      const [languages, categories] = await Promise.all([
        db.query("select code, label from ika_languages where active order by label").catch(() => []),
        db.query("select code, label, family from ika_categories where active order by label").catch(() => []),
      ]);
      return {
        languages: languages.map((r) => ({ code: r.code, label: r.label })),
        categories: categories.map((r) => ({ code: r.code, label: r.label, family: r.family })),
      };
    },
    /** PUBLIC : publicités latérales actives pour un placement (home | annonces | both). */
    async publicSidebar(placement = "home") {
      const rows = await db.query(
        `select id, name, content, image_url, link_url, cta_label
         from ika_campaigns
         where kind = 'SIDEBAR' and status = 'ACTIVE'
           and (placement = $1 or placement = 'both')
           and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
         order by sort_order asc, created_at desc limit 6`,
        [placement]
      );
      return rows.map((r) => ({
        id: r.id, name: r.name, text: r.content || "",
        imageUrl: r.image_url || "", linkUrl: r.link_url || "#",
        ctaLabel: r.cta_label || "Découvrir",
      }));
    },
    /** Surveillance avancée. */
    async advancedMonitoring(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const base = await this.health(userId);
      const mem = process.memoryUsage();
      const recentAudit = await db.query(
        "select action, created_at from ika_audit order by created_at desc limit 10"
      );
      const recentErrors = await db.query(
        "select count(*)::int as n from ika_audit where action like '%ERROR%' or action like '%FAIL%' and created_at > now() - interval '24 hours'"
      ).catch(() => [{ n: 0 }]);
      const pendingPayments = await db.query(
        "select count(*)::int as n from ika_payments where status = 'PENDING' and created_at > now() - interval '7 days'"
      );
      const openReports = await db.query(
        "select count(*)::int as n from ika_reports where status = 'OPEN'"
      );
      return {
        ...base,
        memory: {
          rss: Math.round(mem.rss / 1024 / 1024),
          heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
          heapTotal: Math.round(mem.heapTotal / 1024 / 1024),
        },
        recentAudit: recentAudit.map(r => ({
          action: r.action,
          at: r.created_at?.toISOString?.()
        })),
        pendingPayments7d: pendingPayments[0]?.n ?? 0,
        openReports: openReports[0]?.n ?? 0,
        nodeVersion: process.version,
      };
    },
    /** Santé technique basique. */
    async health(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const dbOk = await db.query("select 1 as ok").then(() => true).catch(() => false);
      const counts = await db.query(
        `select
           (select count(*)::int from ika_listings) as listings,
           (select count(*)::int from ika_users) as users,
           (select count(*)::int from stored_files) as files`
      );
      return {
        database: dbOk ? "ok" : "error",
        listings: counts[0]?.listings ?? 0,
        users: counts[0]?.users ?? 0,
        files: counts[0]?.files ?? 0,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      };
    },
    /** Vue des agences / annonceurs vérifiés. */
    async agenciesOverview(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      // Annonceurs = agences (nom ou badge) ET comptes dont la demande annonceur a été approuvée (particuliers compris).
      const rows = await db.query(
        `select p.user_id, p.full_name, p.agency_name, p.agency_verified_at, p.account_status, p.display_role,
                a.type as app_type, a.reviewed_at as approved_at,
                (select count(*)::int from ika_listings l where l.owner_id = p.user_id and l.status = 'PUBLISHED') as published
         from ika_profiles p
         left join lateral (select type, reviewed_at from ika_advertiser_applications x where x.user_id = p.user_id and x.status = 'APPROVED' order by reviewed_at desc nulls last limit 1) a on true
         where p.agency_name is not null or p.agency_verified_at is not null or a.type is not null
         order by coalesce(a.reviewed_at, p.agency_verified_at) desc nulls last, p.full_name
         limit 200`
      );
      return rows.map(r => ({
        userId: r.user_id,
        name: r.full_name,
        agency: r.agency_name,
        verifiedAt: r.agency_verified_at?.toISOString?.() ?? null,
        approvedAt: r.approved_at?.toISOString?.() ?? null,
        kind: r.app_type === "AGENCE" || r.agency_name ? "AGENCE" : r.app_type ? "PARTICULIER" : null,
        displayRole: r.display_role ?? null,
        status: r.account_status,
        published: r.published,
      }));
    },
    /** Export CSV des annonces (résumé). */
    async listingsReportCsv(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const rows = await this.listingsReportRows(userId);
      const q = (v) => csvCell(v ?? "");
      const lines = ["id,title,neighborhood,transaction,category,price,status,created_at"];
      for (const r of rows) lines.push(`${q(r.id)},${q(r.title)},${q(r.neighborhood)},${q(r.transaction_type)},${q(r.category)},${r.price || 0},${q(r.status)},${q(r.created_at?.toISOString?.())}`);
      return lines.join("\n");
    },
    /** Les 500 annonces les plus récentes, communes au CSV et au PDF. */
    async listingsReportRows(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      return db.query(
        `select id, title, neighborhood, transaction_type, category, price, status, created_at
         from ika_listings order by created_at desc limit 500`
      );
    },
    async listingsReportPdf(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const rows = await this.listingsReportRows(userId);
      const STATUS = { PUBLISHED: ["Publiée", "ok"], PENDING: ["En attente", "warn"], REJECTED: ["Refusée", "bad"], DRAFT: ["Brouillon", "muted"], EXPIRED: ["Expirée", "muted"], SOLD: ["Vendue", "info"], RENTED: ["Louée", "info"], ARCHIVED: ["Archivée", "muted"] };
      const TX = { sale: "Vente", rent: "Location" };
      const count = (fn) => rows.filter(fn).length;
      const byStatus = new Map(); for (const r of rows) byStatus.set(r.status, (byStatus.get(r.status) ?? 0) + 1);
      const when = clock().toISOString();
      return buildPdf({
        eyebrow: "Super Administrateur · Annonces",
        title: "Rapport des annonces",
        subtitle: `Généré le ${fmtLong(when)} (UTC). ${fmtNumber(rows.length)} annonce(s), des plus récentes aux plus anciennes (500 au plus). Les textes longs sont coupés : le CSV contient les valeurs complètes.`,
        generatedAt: when, footer: brand() + " · Rapport des annonces · document confidentiel",
        sections: [
          { heading: "Vue d'ensemble", kpis: { cols: 4, items: [
            { label: "Annonces listées", value: fmtNumber(rows.length) }, { label: "Publiées", value: fmtNumber(count((r) => r.status === "PUBLISHED")), tone: "ok" },
            { label: "En attente de validation", value: fmtNumber(count((r) => r.status === "PENDING")), tone: "warn" },
            { label: "Vente / location", value: `${fmtNumber(count((r) => r.transaction_type === "sale"))} / ${fmtNumber(count((r) => r.transaction_type === "rent"))}` },
          ] } },
          ...(byStatus.size ? [{ heading: "Répartition par statut", table: { head: ["Statut", "Annonces", "Part"], widths: [3, 1, 1], align: ["l", "r", "r"], rows: [...byStatus.entries()].sort((x, y) => y[1] - x[1]).map(([k, v]) => { const [lab, tone] = STATUS[k] ?? [k, "muted"]; return [{ t: lab, c: tone, b: true }, fmtNumber(v), `${String(Math.round((v / rows.length) * 1000) / 10).replace(".", ",")} %`]; }) } }] : []),
          { heading: "Liste des annonces", table: { head: ["Date", "Titre", "Quartier", "Type", "Prix (XOF)", "Statut"], widths: [1, 2.7, 1.5, 1.3, 1.3, 1.1], align: ["l", "l", "l", "l", "r", "l"], rows: rows.map((r) => { const [lab, tone] = STATUS[r.status] ?? [r.status ?? "", "muted"]; return [r.created_at ? fmtDate(r.created_at) : "", r.title ?? "", r.neighborhood ?? "", `${TX[r.transaction_type] ?? r.transaction_type ?? ""} ${r.category ?? ""}`.trim(), r.price == null ? "" : fmtNumber(r.price), { t: lab, c: tone, b: true }]; }) } },
        ],
      });
    },
    /** Liste des contacts et visites récents (CRM basique) pour le personnel. */
    async crmOverview(userId, { limit = 50 } = {}) {
      await accounts.requirePermission(userId, "analytics.read");
      const contacts = await db.query(
        `select c.id, c.listing_id, c.kind, c.created_at, l.title, l.neighborhood
         from ika_contact_events c
         left join ika_listings l on l.id = c.listing_id
         order by c.created_at desc limit $1`,
        [Math.min(Number(limit) || 50, 200)]
      );
      const visits = await db.query(
        `select v.id, v.listing_id, v.status, v.proposed_at, v.created_at, l.title
         from ika_visit_requests v
         left join ika_listings l on l.id = v.listing_id
         order by v.created_at desc limit $1`,
        [Math.min(Number(limit) || 50, 200)]
      );
      return {
        contacts: contacts.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() ?? r.created_at })),
        visits: visits.map(r => ({ ...r, created_at: r.created_at?.toISOString?.() ?? r.created_at, proposed_at: r.proposed_at?.toISOString?.() ?? r.proposed_at })),
      };
    },
    /** Export CSV simple de l'overview propriétaire. */
    async ownerExportCsv(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const data = await this.ownerOverview(userId);
      const lines = ["section,indicateur,valeur"];
      for (const [section, obj] of Object.entries(data)) {
        if (section === "generatedAt") continue;
        for (const [k, v] of Object.entries(obj)) lines.push(`${section},${k},${v}`);
      }
      lines.push(`meta,generatedAt,${data.generatedAt}`);
      return lines.join("\n");
    },
    /** Vue synthétique pour le Owner Control Center (données réelles uniquement). */
    async ownerOverview(userId) {
      await accounts.requirePermission(userId, "analytics.read");
      const q = async (sql) => (await db.query(sql))[0]?.n ?? 0;
      const listings = {
        total: await q("select count(*)::int as n from ika_listings"),
        published: await q("select count(*)::int as n from ika_listings where status = 'PUBLISHED'"),
        pending: await q("select count(*)::int as n from ika_listings where status = 'PENDING'"),
        rejected: await q("select count(*)::int as n from ika_listings where status = 'REJECTED'"),
        archived: await q("select count(*)::int as n from ika_listings where status = 'ARCHIVED'"),
        sale: await q("select count(*)::int as n from ika_listings where transaction_type = 'Vente' and status = 'PUBLISHED'"),
        rent: await q("select count(*)::int as n from ika_listings where transaction_type = 'Location' and status = 'PUBLISHED'"),
      };
      const users = {
        total: await q("select count(*)::int as n from ika_users"),
        active: await q("select count(*)::int as n from ika_profiles where account_status = 'ACTIVE'"),
        restricted: await q("select count(*)::int as n from ika_profiles where account_status = 'RESTRICTED'"),
        staff: await q("select count(*)::int as n from ika_profiles where staff_role <> 'USER'"),
        superadmins: await q("select count(*)::int as n from ika_profiles where staff_role = 'SUPERADMIN' and account_status = 'ACTIVE'"),
      };
      const activity = {
        contacts7d: await q("select count(*)::int as n from ika_contact_events where created_at > now() - interval '7 days'"),
        visitsPending: await q("select count(*)::int as n from ika_visit_requests where status = 'PENDING'"),
        reportsOpen: await q("select count(*)::int as n from ika_reports where status = 'OPEN'"),
      };
      const finance = {
        paymentsPaid: await q("select count(*)::int as n from ika_payments where status = 'PAID'"),
        paymentsPending: await q("select count(*)::int as n from ika_payments where status = 'PENDING'"),
        amountPaid: (await db.query("select coalesce(sum(amount_xof),0)::bigint as n from ika_payments where status = 'PAID'"))[0]?.n ?? 0,
      };
      return { listings, users, activity, finance, generatedAt: new Date().toISOString() };
    },
  };
}

function planDaysFrom(from, to) {
  const out = [];
  for (let t = new Date(`${from}T00:00:00Z`).getTime(); t <= new Date(`${to}T00:00:00Z`).getTime(); t += DAY_MS) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}
