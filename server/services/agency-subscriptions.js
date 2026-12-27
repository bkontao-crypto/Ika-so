// TASK-016 — service des abonnements agences : droits, commandes, périodes, audit et échéances.
import {
  AGENCY_DURATIONS_MONTHS, AGENCY_GRACE_DAYS, AGENCY_PLAN_CODES,
  SPONSORSHIP_DURATIONS_DAYS, SPONSORSHIP_PLACEMENTS,
  agencySubscriptionAllowsBenefits, agencySubscriptionStatus, agencyPlanChangeAllowed,
  assertProgressiveAgencyBenefits, renewedAgencyEnd,
} from "../lib/agency-subscriptions.js";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { newId } from "../lib/security.js";
import { brandUpper } from "../lib/brand.js";

const DAY_MS = 86_400_000;
const iso = (value) => value instanceof Date ? value.toISOString() : value ?? null;
const PLAN_PRODUCT = Object.freeze({
  STANDARD: "AGENCY_STANDARD",
  PROFESSIONNELLE: "AGENCY_PROFESSIONNELLE",
  ENTREPRISE: "AGENCY_ENTREPRISE",
});
const planFromProduct = (code) => Object.keys(PLAN_PRODUCT).find((key) => PLAN_PRODUCT[key] === code) ?? null;
const object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : null;
const amount = (value) => {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0 || n > 1_000_000_000) throw badRequest("Tarif mensuel invalide.");
  return n;
};

export function createAgencySubscriptions({ db, accounts, monetization, orders, moderationAudit, notify = null, now = () => new Date() }) {
  async function requireAgency(userId) {
    const categories = await monetization.categoriesOf(userId);
    if (!categories.includes("AGENCY")) throw forbidden("Cette formule est réservée aux comptes agence.");
    return true;
  }

  async function planRows() {
    return db.query(
      `select p.code, p.label, p.rank, p.product_code, p.benefits, p.active,
              cp.amount, cp.currency, cp.active as product_active, cp.terms_version, cp.country_code
         from ika_agency_plans p join ika_commercial_products cp on cp.code = p.product_code
        order by p.rank`,
    );
  }

  async function availablePlans(userId) {
    await requireAgency(userId);
    if (orders.paymentOpen && !(await orders.paymentOpen())) return [];
    const rows = await planRows();
    const out = [];
    for (const p of rows) {
      if (!p.active || !p.product_active) continue;
      const decision = await monetization.check(userId, {
        module: "SUBSCRIPTIONS", productCode: p.product_code,
        country: p.country_code, termsVersion: p.terms_version,
      });
      if (!decision.allowed) continue;
      out.push({
        code: p.code, label: p.label, rank: p.rank, monthlyAmount: Number(p.amount),
        currency: p.currency, benefits: p.benefits ?? {}, productCode: p.product_code,
        termsVersion: p.terms_version, durationsMonths: [...AGENCY_DURATIONS_MONTHS],
      });
    }
    return out;
  }

  async function currentFor(userId) {
    const [row] = await db.query(
      `select s.*, p.label as plan_label, p.rank as plan_rank,
              coalesce(sp.benefits_snapshot, p.benefits) as benefits,
              coalesce(sp.monthly_amount, cp.amount) as monthly_amount, coalesce(sp.currency, cp.currency) as currency
         from ika_agency_subscriptions s
         join ika_agency_plans p on p.code = s.plan_code
         join ika_commercial_products cp on cp.code = p.product_code
         left join lateral (
           select sp.benefits_snapshot, sp.monthly_amount, sp.currency
             from ika_agency_subscription_periods sp
            where sp.subscription_id = s.id and sp.starts_at <= now()
              and sp.status not in ('REFUNDED', 'CANCELLED')
            order by sp.starts_at desc, sp.created_at desc limit 1
         ) sp on true
        where s.agency_user_id = $1 and s.status <> 'CANCELLED'
        order by s.created_at desc limit 1`,
      [userId],
    );
    if (!row) return null;
    const status = agencySubscriptionStatus({ startsAt: row.starts_at, endsAt: row.ends_at, status: row.status, now: now() });
    return {
      id: row.id, planCode: row.plan_code, planLabel: row.plan_label, planRank: row.plan_rank,
      status, startsAt: iso(row.starts_at), endsAt: iso(row.ends_at), graceEndsAt: iso(row.grace_ends_at),
      monthlyAmount: Number(row.monthly_amount), currency: row.currency,
      benefits: agencySubscriptionAllowsBenefits(status) ? row.benefits ?? {} : {},
      benefitsAvailable: agencySubscriptionAllowsBenefits(status), lastOrderId: row.last_order_id,
    };
  }

  async function mine(userId) {
    await requireAgency(userId);
    const [current, periods] = await Promise.all([
      currentFor(userId),
      db.query(
        `select p.id, p.order_id, p.plan_code, a.label as plan_label, p.duration_months,
                p.monthly_amount, p.total_amount, p.currency, p.starts_at, p.ends_at, p.status, p.created_at
           from ika_agency_subscription_periods p
           left join ika_agency_plans a on a.code = p.plan_code
           join ika_agency_subscriptions s on s.id = p.subscription_id
          where s.agency_user_id = $1 order by p.created_at desc limit 30`,
        [userId],
      ),
    ]);
    return {
      current,
      history: periods.map((p) => ({
        id: p.id, orderId: p.order_id, planCode: p.plan_code, planLabel: p.plan_label ?? p.plan_code,
        durationMonths: p.duration_months, monthlyAmount: Number(p.monthly_amount),
        totalAmount: Number(p.total_amount), currency: p.currency,
        startsAt: iso(p.starts_at), endsAt: iso(p.ends_at), status: p.status, createdAt: iso(p.created_at),
      })),
    };
  }

  async function createOrder(userId, { planCode, months, termsVersion = null } = {}) {
    await requireAgency(userId);
    const code = String(planCode ?? "").trim().toUpperCase();
    if (!AGENCY_PLAN_CODES.includes(code)) throw badRequest("Formule agence inconnue.");
    const duration = Number(months);
    if (!AGENCY_DURATIONS_MONTHS.includes(duration)) throw badRequest("Choisissez 1, 3, 6 ou 12 mois.");
    const [plan] = await db.query(
      `select p.code, p.active, cp.code as product_code, cp.country_code, cp.terms_version, cp.active as product_active
         from ika_agency_plans p join ika_commercial_products cp on cp.code = p.product_code
        where p.code = $1`,
      [code],
    );
    if (!plan || !plan.active || !plan.product_active) throw conflict("Cette formule agence n'est pas disponible à l'achat.");
    const current = await currentFor(userId);
    if (current && current.planCode !== code && !agencyPlanChangeAllowed({ currentEndsAt: current.endsAt, now: now() })) {
      throw conflict("Le changement de formule est interdit jusqu'à l'expiration de votre abonnement actuel. Vous pouvez renouveler la même formule.");
    }
    return orders.createOrder(userId, {
      productCode: plan.product_code, country: plan.country_code, quantity: 1,
      durationMonths: duration, termsVersion: termsVersion == null ? plan.terms_version : Number(termsVersion),
    });
  }

  async function validateOrder(q, userId, target, product) {
    await requireAgency(userId);
    if (target) throw badRequest("Un abonnement agence concerne le compte, pas une annonce.");
    const code = planFromProduct(product?.code);
    if (!code) throw badRequest("Produit d'abonnement agence inconnu.");
    const [plan] = await q.query(
      `select p.code, p.active, cp.active as product_active
         from ika_agency_plans p join ika_commercial_products cp on cp.code = p.product_code
        where p.code = $1 and p.product_code = $2`,
      [code, product.code],
    );
    if (!plan || !plan.active || !plan.product_active) throw conflict("Cette formule agence n'est plus disponible.");
    const [current] = await q.query(
      "select plan_code, status, starts_at, ends_at from ika_agency_subscriptions where agency_user_id = $1 and status <> 'CANCELLED' order by created_at desc limit 1",
      [userId],
    );
    if (current) {
      const status = agencySubscriptionStatus({ startsAt: current.starts_at, endsAt: current.ends_at, status: current.status, now: now() });
      if (current.plan_code !== code && !agencyPlanChangeAllowed({ currentEndsAt: current.ends_at, now: now() })) {
        throw conflict("Le changement de formule est interdit jusqu'à l'expiration de votre abonnement actuel.");
      }
    }
  }

  async function activateOrder(tx, order, items) {
    if (items.length !== 1) throw conflict("Une commande agence doit contenir une seule formule.");
    const item = items[0];
    const planCode = planFromProduct(item.product_code);
    const months = Number(item.duration_months);
    if (!planCode || !AGENCY_DURATIONS_MONTHS.includes(months) || Number(item.quantity) !== 1) {
      throw conflict("La ligne de commande agence est incomplète.");
    }
    const [plan] = await tx.query(
      `select p.code, p.label, p.active, p.benefits, cp.amount, cp.currency, cp.active as product_active
         from ika_agency_plans p join ika_commercial_products cp on cp.code = p.product_code
        where p.code = $1 and p.product_code = $2 for update of p`,
      [planCode, item.product_code],
    );
    if (!plan || !plan.active || !plan.product_active) throw conflict("La formule agence n'est plus active.");
    const monthly = Number(plan.amount);
    const total = monthly * months;
    if (!Number.isSafeInteger(total) || total !== Number(item.line_amount) || total !== Number(order.total_amount)
      || plan.currency !== item.currency || plan.currency !== order.currency) {
      throw conflict("Le prix de la commande agence ne correspond plus à la photographie tarifaire.");
    }

    const [current] = await tx.query(
      "select * from ika_agency_subscriptions where agency_user_id = $1 and status <> 'CANCELLED' order by created_at desc limit 1 for update",
      [order.user_id],
    );
    if (current && current.plan_code !== planCode && !agencyPlanChangeAllowed({ currentEndsAt: current.ends_at, now: now() })) {
      throw conflict("Changement de formule refusé pendant une période active.");
    }

    const currentEnd = current?.ends_at ?? null;
    const start = currentEnd && new Date(currentEnd) > now() ? new Date(currentEnd) : now();
    const end = renewedAgencyEnd({ currentEndsAt: currentEnd, now: start, months });
    const graceEnd = new Date(end.getTime() + AGENCY_GRACE_DAYS * DAY_MS);
    let subscriptionId;
    if (current) {
      subscriptionId = current.id;
      const nextStart = currentEnd && new Date(currentEnd) > now() ? current.starts_at : start;
      await tx.query(
        `update ika_agency_subscriptions
            set plan_code = $2, status = 'ACTIVE', starts_at = $3, ends_at = $4, grace_ends_at = $5,
                last_order_id = $6, updated_at = now()
          where id = $1`,
        [subscriptionId, planCode, nextStart, end, graceEnd, order.id],
      );
      await tx.query(
        "update ika_agency_subscription_periods set status = 'SUPERSEDED' where subscription_id = $1 and status = 'ACTIVE'",
        [subscriptionId],
      );
    } else {
      const [created] = await tx.query(
        `insert into ika_agency_subscriptions
           (agency_user_id, plan_code, status, starts_at, ends_at, grace_ends_at, last_order_id)
         values ($1, $2, 'ACTIVE', $3, $4, $5, $6) returning id`,
        [order.user_id, planCode, start, end, graceEnd, order.id],
      );
      subscriptionId = created.id;
    }
    const [period] = await tx.query(
      `insert into ika_agency_subscription_periods
         (subscription_id, order_id, plan_code, duration_months, monthly_amount, total_amount, currency,
          benefits_snapshot, starts_at, ends_at, status)
       values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,'ACTIVE') returning id`,
      [subscriptionId, order.id, planCode, months, monthly, total, plan.currency, JSON.stringify(plan.benefits ?? {}), start, end],
    );
    const eventType = !current ? "CREATED" : current.plan_code !== planCode ? "PLAN_CHANGED" : "RENEWED";
    await tx.query(
      `insert into ika_agency_subscription_events
         (subscription_id, period_id, actor_id, event_type, from_status, to_status, reason, details)
       values ($1,$2,null,$3,$4,'ACTIVE',$5,$6::jsonb)`,
      [subscriptionId, period.id, eventType, current?.status ?? null, "Commande " + order.reference + " confirmée",
        JSON.stringify({ planCode, durationMonths: months, monthlyAmount: monthly, totalAmount: total, currency: plan.currency })],
    );
    return { expiresAt: end };
  }

  async function deactivateOrder(tx, order) {
    const [period] = await tx.query(
      "select * from ika_agency_subscription_periods where order_id = $1 for update",
      [order.id],
    );
    if (!period || period.status === "REFUNDED") return;
    await tx.query("update ika_agency_subscription_periods set status = 'REFUNDED' where id = $1", [period.id]);
    const [subscription] = await tx.query(
      "select * from ika_agency_subscriptions where id = $1 for update",
      [period.subscription_id],
    );
    if (!subscription) return;
    const [latest] = await tx.query(
      `select * from ika_agency_subscription_periods
        where subscription_id = $1 and status not in ('REFUNDED', 'CANCELLED')
        order by ends_at desc, created_at desc limit 1`,
      [subscription.id],
    );
    if (!latest) {
      await tx.query(
        "update ika_agency_subscriptions set status = 'CANCELLED', updated_at = now() where id = $1",
        [subscription.id],
      );
    } else if (latest.order_id === order.id) {
      const status = agencySubscriptionStatus({ startsAt: latest.starts_at, endsAt: latest.ends_at, now: now() });
      await tx.query(
        `update ika_agency_subscriptions set plan_code = $2, status = $3, starts_at = $4, ends_at = $5,
                grace_ends_at = $6, last_order_id = $7, updated_at = now()
          where id = $1`,
        [subscription.id, latest.plan_code, status, latest.starts_at, latest.ends_at,
          new Date(new Date(latest.ends_at).getTime() + AGENCY_GRACE_DAYS * DAY_MS), latest.order_id],
      );
    }
    await tx.query(
      `insert into ika_agency_subscription_events
         (subscription_id, period_id, actor_id, event_type, from_status, to_status, reason, details)
       values ($1,$2,null,'REFUND_APPROVED',$3,$4,$5,$6::jsonb)`,
      [subscription.id, period.id, subscription.status, latest ? "RESTORED" : "CANCELLED",
        order.refund_reason ?? "Remboursement confirmé par le fournisseur", JSON.stringify({ orderId: order.id })],
    );
  }

  async function myCampaigns(userId) {
    const categories = await monetization.categoriesOf(userId);
    if (!categories.includes("AGENCY") && !categories.includes("ADVERTISER")) {
      throw forbidden("Le sponsoring est réservé aux comptes agence ou annonceur autorisés.");
    }
    const rows = await db.query(
      `select c.id, c.name, c.status, c.sponsored_placement, c.sponsored_city, c.sponsored_neighborhood,
              c.sponsored_category, c.sponsorship_order_id, c.starts_at, c.ends_at, c.created_at,
              pending.id as pending_order_id, pending.status as pending_order_status
         from ika_campaigns c
         left join lateral (
           select o.id, o.status from ika_commercial_orders o
            where o.target_type = 'campaign' and o.target_id = c.id
              and o.status in ('PENDING','PAYMENT_INITIATED','FAILED')
            order by o.created_at desc limit 1
         ) pending on true
        where c.created_by = $1 and c.kind = 'SPONSORED'
        order by c.created_at desc limit 50`,
      [userId],
    );
    return rows.map((c) => ({
      id: c.id, name: c.name, status: c.status, placement: c.sponsored_placement,
      city: c.sponsored_city, neighborhood: c.sponsored_neighborhood, category: c.sponsored_category,
      orderId: c.sponsorship_order_id, pendingOrderId: c.pending_order_id,
      pendingOrderStatus: c.pending_order_status, startsAt: iso(c.starts_at), endsAt: iso(c.ends_at), createdAt: iso(c.created_at),
    }));
  }

  async function createCampaign(userId, input = {}) {
    const categories = await monetization.categoriesOf(userId);
    if (!categories.includes("AGENCY") && !categories.includes("ADVERTISER")) {
      throw forbidden("Le sponsoring est réservé aux comptes agence ou annonceur autorisés.");
    }
    const name = String(input.name ?? "").trim().slice(0, 80);
    if (name.length < 2) throw badRequest("Le nom de la campagne doit contenir au moins deux caractères.");
    const placement = String(input.placement ?? "").trim().toUpperCase();
    if (!SPONSORSHIP_PLACEMENTS.includes(placement)) throw badRequest("Emplacement de sponsoring invalide.");
    const rawCity = String(input.city ?? "").trim().slice(0, 120);
    const rawNeighborhood = String(input.neighborhood ?? "").trim().slice(0, 120);
    const rawCategory = String(input.category ?? "").trim().slice(0, 80);
    const city = placement === "HOMEPAGE" ? "" : rawCity;
    const neighborhood = ["NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"].includes(placement) ? rawNeighborhood : "";
    const category = ["NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"].includes(placement) ? rawCategory : "";
    if (placement === "CITY" && !city) throw badRequest("Choisissez la ville de diffusion.");
    if (placement === "NEIGHBORHOOD" && (!city || !neighborhood)) throw badRequest("Choisissez la ville et le quartier de diffusion.");
    if (placement === "CATEGORY" && !category) throw badRequest("Choisissez la catégorie de diffusion.");

    const listingId = String(input.listingId ?? "").trim().slice(0, 80);
    let imageUrl = String(input.imageUrl ?? "").trim().slice(0, 500);
    let linkUrl = String(input.linkUrl ?? "").trim().slice(0, 500);
    if (listingId) {
      const [listing] = await db.query(
        "select id, owner_id, status, visibility, expires_at from ika_listings where id = $1",
        [listingId],
      );
      if (!listing || listing.owner_id !== userId) throw notFound("Annonce introuvable.");
      if (listing.status !== "PUBLISHED" || listing.visibility === "HIDDEN") {
        throw badRequest("Une campagne liée doit utiliser une annonce publiée et visible.");
      }
      if (listing.expires_at && new Date(listing.expires_at) <= new Date()) {
        throw badRequest("L'annonce liée est expirée ; renouvelez-la avant de créer une campagne sponsorisée.");
      }
      imageUrl = "";
      linkUrl = "";
    } else {
      const validImage = /^\/(?:media|api\/media)\/[A-Za-z0-9._/-]+$/.test(imageUrl) && !imageUrl.includes("..");
      const validInternal = /^#\/[A-Za-z0-9/_?=&.%+-]*$/.test(linkUrl);
      let validExternal = false;
      try {
        const parsed = new URL(linkUrl);
        validExternal = parsed.protocol === "https:" && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
      } catch { /* lien non externe */ }
      if (!validImage || (!validInternal && !validExternal)) {
        throw badRequest("Ajoutez un visuel " + brandUpper() + " et un lien interne ou HTTPS valide.");
      }
    }
    const content = String(input.content ?? "").trim().slice(0, 500);
    const ctaLabel = String(input.ctaLabel ?? "Découvrir").trim().slice(0, 40) || "Découvrir";
    const id = newId("cp");
    await db.query(
      `insert into ika_campaigns
         (id, name, kind, status, content, listing_id, image_url, link_url, cta_label, sort_order,
          starts_at, ends_at, created_by, sponsored_placement, sponsored_city, sponsored_neighborhood, sponsored_category)
       values ($1,$2,'SPONSORED','DRAFT',$3,$4,$5,$6,$7,0,null,null,$8,$9,$10,$11,$12)`,
      [id, name, content, listingId || null, imageUrl || null, linkUrl || null, ctaLabel,
        userId, placement, city || null, neighborhood || null, category || null],
    );
    await accounts.audit(userId, "CAMPAIGN_CREATE", null, name);
    return { id, name, kind: "SPONSORED", status: "DRAFT", placement };
  }

  async function createSponsorshipOrder(userId, { campaignId, durationDays, termsVersion = null, acceptTerms = false } = {}) {
    const categories = await monetization.categoriesOf(userId);
    if (!categories.includes("AGENCY") && !categories.includes("ADVERTISER")) {
      throw forbidden("Le sponsoring est réservé aux comptes agence ou annonceur autorisés.");
    }
    const days = Number(durationDays);
    if (!SPONSORSHIP_DURATIONS_DAYS.includes(days)) throw badRequest("Choisissez une durée de 3, 7, 15 ou 30 jours.");
    const [campaign] = await db.query(
      "select id, created_by, kind, status, sponsorship_order_id, listing_id from ika_campaigns where id = $1",
      [String(campaignId ?? "").trim().slice(0, 80)],
    );
    if (!campaign || campaign.created_by !== userId) throw notFound("Campagne introuvable.");
    if (campaign.kind !== "SPONSORED" || campaign.status !== "DRAFT" || campaign.sponsorship_order_id) {
      throw conflict("Cette campagne ne peut pas recevoir une nouvelle commande de sponsoring.");
    }
    if (campaign.listing_id) {
      const [listing] = await db.query(
        "select id, owner_id, status, visibility, expires_at from ika_listings where id = $1",
        [campaign.listing_id],
      );
      if (!listing || listing.owner_id !== userId) throw notFound("Annonce liée introuvable.");
      if (listing.status !== "PUBLISHED" || listing.visibility === "HIDDEN") {
        throw badRequest("L'annonce liée doit rester publiée et visible pour être sponsorisée.");
      }
      if (listing.expires_at && new Date(listing.expires_at) <= new Date()) {
        throw badRequest("L'annonce liée est expirée ; renouvelez-la avant de commander le sponsoring.");
      }
    }
    const [moderationCase] = await db.query(
      "select status from ika_campaign_moderation_cases where campaign_id = $1 order by revision desc limit 1",
      [campaign.id],
    );
    if (!moderationCase || !["APPROVED", "APPEAL_ACCEPTED"].includes(moderationCase.status)) {
      throw conflict("La campagne doit être soumise et approuvée dans l'espace publicitaire avant toute commande.");
    }
    const [pending] = await db.query(
      "select id from ika_commercial_orders where target_type = 'campaign' and target_id = $1 and status in ('PENDING','PAYMENT_INITIATED') order by created_at desc limit 1",
      [campaign.id],
    );
    if (pending) throw conflict("Une commande de sponsoring est déjà en attente pour cette campagne.");
    const productCode = "SPONSOR_CAMPAIGN_" + days + "D";
    const [product] = await db.query(
      "select code, country_code, terms_version, active from ika_commercial_products where code = $1",
      [productCode],
    );
    if (!product || !product.active) throw conflict("Cette durée de sponsoring n'est pas disponible à l'achat.");
    if (Number(product.terms_version) > 0 && acceptTerms !== true) {
      throw badRequest("Vous devez accepter les conditions de cette formule avant de créer la commande.");
    }
    if (termsVersion != null && Number(termsVersion) !== Number(product.terms_version)) {
      throw conflict("La version des conditions a changé ; rechargez les tarifs avant de continuer.");
    }
    try {
      return await orders.createOrder(userId, {
        productCode, country: product.country_code, quantity: 1,
        termsVersion: termsVersion == null ? product.terms_version : Number(termsVersion),
        target: { type: "campaign", id: campaign.id },
      });
    } catch (error) {
      if (error?.code === "23505" && error?.constraint === "ika_commercial_orders_campaign_pending_uq") {
        throw conflict("Une commande de sponsoring est déjà en attente pour cette campagne.");
      }
      throw error;
    }
  }

  async function benefitsFor(userId) {
    // Helper partagé avec les contrôles de publication : un compte non AGENCY n'a simplement aucun avantage agence.
    // Ne pas lever 403 ici, car la publication standard consulte aussi ce helper pour vérifier l'absence d'avantages.
    if (!(await monetization.categoriesOf(userId)).includes("AGENCY")) return {};
    const [row] = await db.query(
      `select s.status, s.starts_at, s.ends_at, coalesce(sp.benefits_snapshot, p.benefits) as benefits
         from ika_agency_subscriptions s join ika_agency_plans p on p.code = s.plan_code
         left join lateral (
           select sp.benefits_snapshot
             from ika_agency_subscription_periods sp
            where sp.subscription_id = s.id and sp.starts_at <= now()
              and sp.status not in ('REFUNDED', 'CANCELLED')
            order by sp.starts_at desc, sp.created_at desc limit 1
         ) sp on true
        where s.agency_user_id = $1 and s.status <> 'CANCELLED' order by s.created_at desc limit 1`,
      [userId],
    );
    if (!row) return {};
    const status = agencySubscriptionStatus({ startsAt: row.starts_at, endsAt: row.ends_at, status: row.status, now: now() });
    return agencySubscriptionAllowsBenefits(status) ? row.benefits ?? {} : {};
  }

  async function runDue() {
    const rows = await db.query(
      "select id from ika_agency_subscriptions where status <> 'CANCELLED' and ends_at <= now() + interval '7 days' order by ends_at limit 500",
    );
    let changed = 0;
    for (const { id } of rows) {
      let notification = null;
      let userId = null;
      await db.transaction(async (tx) => {
        const [s] = await tx.query("select * from ika_agency_subscriptions where id = $1 for update", [id]);
        if (!s || s.status === 'CANCELLED') return;
        const next = agencySubscriptionStatus({ startsAt: s.starts_at, endsAt: s.ends_at, status: s.status, now: now() });
        if (next === s.status) return;
        await tx.query("update ika_agency_subscriptions set status = $2, updated_at = now() where id = $1", [id, next]);
        const eventType = next === "EXPIRING" ? "EXPIRING_WARNING" : next === "GRACE" ? "GRACE_STARTED" : next === "SUSPENDED" ? "SUSPENDED" : null;
        if (eventType) {
          await tx.query(
            `insert into ika_agency_subscription_events (subscription_id, event_type, from_status, to_status, reason)
             values ($1,$2,$3,$4,'Transition automatique de l''abonnement')`,
            [id, eventType, s.status, next],
          );
          notification = {
            kind: "AGENCY_SUBSCRIPTION", title: "Mise à jour de votre abonnement agence",
            body: next === "EXPIRING" ? "Votre formule agence arrive à échéance dans 7 jours."
              : next === "GRACE" ? "Votre abonnement est arrivé à échéance. Vos avantages restent actifs pendant 3 jours."
                : next === "SUSPENDED" ? "La période de grâce est terminée. Les avantages de votre formule sont suspendus ; votre profil et vos annonces sont conservés."
                  : "Votre abonnement agence a été mis à jour.",
            link: "#/formules",
          };
          userId = s.agency_user_id;
        }
        changed += 1;
      });
      if (notification && notify) await notify(userId, notification);
    }
    return { changed };
  }

  async function adminPlans(actorId) {
    await accounts.requirePermission(actorId, "economie.produits");
    return (await planRows()).map((p) => ({
      code: p.code, label: p.label, rank: p.rank, productCode: p.product_code,
      monthlyAmount: Number(p.amount), currency: p.currency, benefits: p.benefits ?? {},
      active: p.active === true && p.product_active === true,
      planActive: p.active === true, productActive: p.product_active === true,
    }));
  }

  async function updatePlan(actorId, code, input = {}) {
    await accounts.requirePermission(actorId, "economie.produits");
    const key = String(code ?? "").trim().toUpperCase();
    if (!AGENCY_PLAN_CODES.includes(key)) throw notFound("Formule agence inconnue.");
    const [current] = await db.query(
      `select p.code, p.benefits, p.active, p.product_code, cp.amount, cp.active as product_active
         from ika_agency_plans p join ika_commercial_products cp on cp.code = p.product_code
        where p.code = $1`,
      [key],
    );
    if (!current) throw notFound("Formule agence introuvable.");
    const nextBenefits = input.benefits === undefined ? current.benefits : object(input.benefits);
    if (!nextBenefits) throw badRequest("Les avantages doivent être un objet JSON.");
    const all = await planRows();
    const proposed = all.map((p) => ({ code: p.code, rank: p.rank, benefits: p.code === key ? nextBenefits : p.benefits ?? {} }));
    try { assertProgressiveAgencyBenefits(proposed); } catch (error) {
      throw badRequest("Progression des formules invalide. Configurez d'abord Entreprise, puis Professionnelle, puis Standard. " + error.message);
    }
    const nextPrice = input.monthlyAmount === undefined ? Number(current.amount) : amount(input.monthlyAmount);
    const nextActive = input.active === undefined ? current.active === true : input.active;
    if (typeof nextActive !== "boolean") throw badRequest("Indiquez active : true ou false.");
    if (nextActive && input.confirm !== true) throw badRequest("L'activation de la formule exige une confirmation explicite.");
    await db.transaction(async (tx) => {
      await tx.query(
        "update ika_agency_plans set benefits = $2::jsonb, active = $3, updated_by = $4, updated_at = now() where code = $1",
        [key, JSON.stringify(nextBenefits), nextActive, actorId],
      );
      await tx.query(
        "update ika_commercial_products set amount = $2, active = $3, updated_by = $4, updated_at = now() where code = $1",
        [current.product_code, nextPrice, nextActive, actorId],
      );
    });
    await moderationAudit.log(actorId, {
      action: "AGENCY_PLAN_CHANGE", targetType: "agency_plan", targetId: key,
      details: { from: { monthlyAmount: Number(current.amount), active: current.active, benefits: current.benefits },
        to: { monthlyAmount: nextPrice, active: nextActive, benefits: nextBenefits } },
    });
    return { code: key, monthlyAmount: nextPrice, active: nextActive, benefits: nextBenefits };
  }

  async function cancel(actorId, subscriptionId, reason) {
    await accounts.requirePermission(actorId, "economie.remboursements");
    const why = String(reason ?? "").trim().slice(0, 500);
    if (why.length < 5) throw badRequest("Un motif de résiliation est obligatoire.");
    return db.transaction(async (tx) => {
      const [s] = await tx.query("select * from ika_agency_subscriptions where id = $1 for update", [subscriptionId]);
      if (!s) throw notFound("Abonnement agence introuvable.");
      if (s.status === "CANCELLED") return { id: s.id, status: "CANCELLED", changed: false };
      await tx.query("update ika_agency_subscriptions set status = 'CANCELLED', updated_at = now() where id = $1", [s.id]);
      await tx.query("update ika_agency_subscription_periods set status = 'CANCELLED' where subscription_id = $1 and status = 'ACTIVE'", [s.id]);
      await tx.query(
        `insert into ika_agency_subscription_events (subscription_id, actor_id, event_type, from_status, to_status, reason)
         values ($1,$2,'CANCELLED',$3,'CANCELLED',$4)`,
        [s.id, actorId, s.status, why],
      );
      return { id: s.id, status: "CANCELLED", changed: true };
    });
  }

  return {
    availablePlans, mine, createOrder, validateOrder, activateOrder, deactivateOrder,
    benefitsFor, runDue, adminPlans, updatePlan, cancel, myCampaigns, createCampaign, createSponsorshipOrder,
  };
}
