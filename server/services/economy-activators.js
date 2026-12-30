// Système économique, Phase 3 : effets des commandes payées, branchés sur les mécanismes EXISTANTS (aucun doublon, §6.3) :
//   * SPONSORED     → mise à la une de l'annonce (ika_listings.featured_until), même plafond de places que le parcours historique ;
//   * SUBSCRIPTIONS → statut Premium du compte (ika_profiles.premium_until + ika_premium_grants), soumis à l'interrupteur du module Premium ;
//   * PUBLICATION   → crédits de publication (ika_publication_credits) : une annonce au-delà du quota gratuit en consomme un (listings.create).
// Durée accordée = durée du produit figée dans la commande × quantité. Un remboursement retire exactement ces jours-là.
// Une annonce sponsorisée n'obtient jamais de badge de vérification (aucun champ de confiance n'est touché ici).
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { newId } from "../lib/security.js";
import { creditsFromItems, creditsFromSubscriptionItems } from "../lib/publication-credits.js";

/** Jours accordés par la commande (lignes figées). Sans durée, aucun effet temporaire n'est possible. */
function daysOf(items) {
  const days = items.reduce((sum, i) => sum + (Number(i.duration_days) || 0) * i.quantity, 0);
  if (!Number.isSafeInteger(days) || days <= 0) throw conflict("Produit sans durée : activation impossible.");
  if (days > 3660) throw conflict("Durée totale trop longue (10 ans au plus).");
  return days;
}

async function requireCertifiedProfessional(q, userId, target) {
  if (target?.type !== "professional" || target.id !== userId) {
    throw badRequest("La mise en avant concerne uniquement votre propre profil professionnel.");
  }
  const [profile] = await q.query(
    `select p.account_status, p.agency_verified_at,
            coalesce((select aa.status = 'APPROVED' from ika_advertiser_applications aa
                       where aa.user_id = p.user_id and aa.type = 'AGENCE'
                       order by aa.created_at desc limit 1), false) as agency_application_approved,
            (select count(*)::int from ika_listings l
              where l.owner_id = p.user_id and l.status = 'PUBLISHED' and l.visibility <> 'HIDDEN'
                and (l.expires_at is null or l.expires_at > now()) and l.document_verified_at is not null) as title_checked
       from ika_profiles p where p.user_id = $1`,
    [userId],
  );
  const agencyVerified = Boolean(profile?.agency_verified_at) && profile?.agency_application_approved === true;
  const certified = agencyVerified || Number(profile?.title_checked || 0) > 0;
  if (!profile || profile.account_status !== "ACTIVE" || !certified) {
    throw forbidden("La mise en avant professionnelle est réservée aux comptes actifs et certifiés (agence vérifiée ou titre contrôlé).");
  }
}

export function registerEconomyActivators({ orders, payments, agencySubscriptions = null }) {
  orders.registerActivator("SPONSORED", {
    async validate(q, userId, target, product) {
      if (String(product?.code ?? "").startsWith("SPONSOR_CAMPAIGN_")) {
        const [advertiser] = await q.query("select account_status from ika_profiles where user_id = $1", [userId]);
        if (!advertiser || advertiser.account_status !== "ACTIVE") {
          throw forbidden("Un compte actif est nécessaire pour commander ou diffuser une campagne publicitaire.");
        }
        if (!product.durationDays || target?.type !== "campaign" || !target.id) {
          throw badRequest("Choisissez une campagne et une durée de sponsoring valide.");
        }
        const [campaign] = await q.query(
          `select c.id, c.created_by, c.kind, c.status, c.sponsorship_order_id, c.listing_id,
                  c.image_url, c.link_url, c.ends_at <= clock_timestamp() as period_expired,
                  l.status as listing_status, l.visibility as listing_visibility,
                  l.expires_at as listing_expires_at, l.owner_id as listing_owner_id
             from ika_campaigns c
             left join ika_listings l on l.id = c.listing_id
            where c.id = $1`,
          [target.id],
        );
        if (!campaign || campaign.created_by !== userId) throw notFound("Campagne introuvable.");
        // Une campagne soumise au nouveau workflow ne peut être commandée qu'après approbation explicite.
        // Les anciennes campagnes administrées (sans dossier de workflow) conservent leur comportement historique.
        let campaignDestination = null;
        const [moderationCase] = await q.query(
          `select m.status, latest.details
             from ika_campaign_moderation_cases m
             left join lateral (
               select e.details from ika_campaign_moderation_events e
                where e.case_id = m.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                order by e.created_at desc, e.id desc limit 1
             ) latest on true
            where m.campaign_id = $1 order by m.revision desc limit 1`,
          [campaign.id],
        );
        if (moderationCase) {
          if (!["APPROVED", "APPEAL_ACCEPTED"].includes(moderationCase.status)) {
            throw conflict("La campagne doit être approuvée par la modération avant toute commande ou paiement.");
          }
          const details = moderationCase.details ?? {};
          campaignDestination = details.destination ?? null;
          const audience = details.audience && typeof details.audience === "object" ? details.audience : {};
          const unsupportedAudience = (Array.isArray(details.unsupportedAudienceKeys) && details.unsupportedAudienceKeys.length > 0) ||
            Object.keys(audience).some((key) => !["contexts", "categories"].includes(key));
          if (["VIDEO", "CAROUSEL"].includes(details.format) || unsupportedAudience) {
            throw conflict("Cette version attend l'intégration de son format, de sa destination ou de son ciblage avant toute commande.");
          }
        }
        const firstPurchase = campaign.status === "DRAFT" && !campaign.sponsorship_order_id;
        const expiredRenewal = ["ACTIVE", "ENDED"].includes(campaign.status) &&
          campaign.period_expired === true && Boolean(campaign.sponsorship_order_id);
        if (campaign.kind !== "SPONSORED" || (!firstPurchase && !expiredRenewal)) {
          throw conflict("Une campagne ne peut être commandée qu'avant son premier achat ou après l'expiration de sa période payée.");
        }
        const destinationType = String(campaignDestination?.type ?? "").toUpperCase();
        const phoneDestination = ["PHONE", "WHATSAPP"].includes(destinationType) &&
          /^\+?[0-9]{7,15}$/.test(String(campaignDestination?.value ?? ""));
        if (!campaign.listing_id && !(campaign.image_url && (campaign.link_url || phoneDestination))) {
          throw badRequest("La campagne doit comporter une annonce publiée ou un visuel et une destination valide.");
        }
        if (campaign.listing_id) {
          if (campaign.listing_owner_id !== userId) throw notFound("Annonce liée introuvable.");
          if (campaign.listing_status !== "PUBLISHED" || campaign.listing_visibility === "HIDDEN") {
            throw badRequest("L'annonce liée doit être publiée et visible au moment du paiement.");
          }
          if (campaign.listing_expires_at && new Date(campaign.listing_expires_at) <= new Date()) {
            throw badRequest("L'annonce liée est expirée ; renouvelez-la avant de payer le sponsoring.");
          }
        }
        return;
      }
      if (String(product?.code ?? "").startsWith("PARTNER_BOOST_")) {
        if (!product.durationDays) throw conflict("Cette formule de mise en avant professionnelle n'a pas de durée.");
        await requireCertifiedProfessional(q, userId, target);
        return;
      }
      if (!product.durationDays) throw conflict("Ce produit de mise en avant n'a pas de durée.");
      if (target?.type !== "listing" || !target.id) throw badRequest("Choisissez l'annonce à mettre en avant.");
      const [l] = await q.query("select id, owner_id, status, visibility, expires_at, featured_until from ika_listings where id = $1", [target.id]);
      if (!l || l.owner_id !== userId) throw notFound("Annonce introuvable.");
      if (l.status !== "PUBLISHED" || l.visibility === "HIDDEN") throw badRequest("Seule une annonce publiée et visible peut être mise en avant.");
      // Décision D3 (02/12/2026) : une annonce échue (date de fin dépassée) ne peut plus être mise en avant, même avant le passage de la tâche d'expiration.
      if (l.expires_at && new Date(l.expires_at) <= new Date()) throw badRequest("Cette annonce est expirée ; renouvelez-la avant de la mettre en avant.");
      // Plafond des places « à la une » (même réglage que le parcours historique) ; une annonce déjà à la une peut être prolongée.
      if (!(l.featured_until && new Date(l.featured_until) > new Date())) {
        const cap = await payments.featuredCap();
        const [{ n }] = await q.query(
          `select count(*)::int as n from (
             select id from ika_listings where featured_until > now() and id <> $1
             union
             select listing_id from ika_payments where status = 'PENDING' and kind = 'BOOST' and created_at > now() - interval '30 minutes' and listing_id <> $1
             union
             select target_id from ika_commercial_orders where module_code = 'SPONSORED' and status = 'PAYMENT_INITIATED'
               and updated_at > now() - interval '30 minutes' and target_id <> $1
           ) t`, [l.id]);
        if (n >= cap) throw conflict("Les places « à la une » sont toutes prises pour le moment. Réessayez plus tard.");
      }
    },
    async activate(tx, order, items) {
      if (items.some((item) => String(item.product_code).startsWith("PARTNER_BOOST_"))) {
        await requireCertifiedProfessional(tx, order.user_id, { type: order.target_type, id: order.target_id });
        const days = daysOf(items);
        const [profile] = await tx.query(
          `insert into ika_advertiser_profiles (user_id, partner_boost_until)
           values ($1, clock_timestamp() + ($2 || ' days')::interval)
           on conflict (user_id) do update
             set partner_boost_until = greatest(coalesce(ika_advertiser_profiles.partner_boost_until, clock_timestamp()), clock_timestamp()) + ($2 || ' days')::interval,
                 updated_at = now()
           returning partner_boost_until`,
          [order.user_id, String(days)],
        );
        if (!profile) throw notFound("Profil professionnel introuvable pour activer la mise en avant.");
        return { expiresAt: profile.partner_boost_until };
      }
      if (items.some((item) => String(item.product_code).startsWith("SPONSOR_CAMPAIGN_"))) {
        // Le paiement peut être confirmé après une suspension intervenue depuis son initiation.
        // Recontrôler le compte dans la transaction du webhook, avant tout effet de diffusion.
        const [advertiser] = await tx.query(
          "select account_status from ika_profiles where user_id = $1 for update",
          [order.user_id],
        );
        if (!advertiser || advertiser.account_status !== "ACTIVE") {
          throw conflict("La campagne ne peut pas être activée : le compte annonceur n'est plus actif.");
        }
        const [moderationCase] = await tx.query(
          "select status from ika_campaign_moderation_cases where campaign_id = $1 order by revision desc limit 1",
          [order.target_id],
        );
        if (moderationCase) {
          if (!["APPROVED", "APPEAL_ACCEPTED"].includes(moderationCase.status)) {
            throw conflict("La campagne doit rester approuvée au moment de la confirmation du paiement.");
          }
          const days = daysOf(items);
          const [campaign] = await tx.query(
            `update ika_campaigns
                set sponsorship_order_id = $2,
                    status = 'ACTIVE',
                    starts_at = clock_timestamp(),
                    ends_at = clock_timestamp() + ($4 || ' days')::interval
              where id = $1 and created_by = $3 and kind = 'SPONSORED'
                and (
                  (status = 'DRAFT' and sponsorship_order_id is null)
                  or (status in ('ACTIVE', 'ENDED') and sponsorship_order_id is not null and ends_at <= clock_timestamp())
                )
              returning ends_at`,
            [order.target_id, order.id, order.user_id, String(days)],
          );
          if (!campaign) throw conflict("La campagne ne peut pas être activée avec cette commande.");
          return { expiresAt: campaign.ends_at };
        }
        // Campagnes historiques sans dossier TASK-050 : conserver leur circuit de validation existant.
        const [legacyCampaign] = await tx.query(
          "update ika_campaigns set sponsorship_order_id = $2 where id = $1 and created_by = $3 and kind = 'SPONSORED' and status = 'DRAFT' and sponsorship_order_id is null returning id",
          [order.target_id, order.id, order.user_id],
        );
        if (!legacyCampaign) throw conflict("La campagne ne peut pas être rattachée à cette commande.");
        return {};
      }
      const [l] = await tx.query(
        `update ika_listings set featured_until = greatest(coalesce(featured_until, now()), now()) + ($2 || ' days')::interval, updated_at = now()
          where id = $1 returning featured_until`, [order.target_id, String(daysOf(items))]);
      if (!l) throw notFound("Annonce de la commande introuvable.");
      return { expiresAt: l.featured_until };
    },
    async deactivate(tx, order, items) {
      if (items.some((item) => String(item.product_code).startsWith("PARTNER_BOOST_"))) {
        await tx.query(
          `update ika_advertiser_profiles set updated_at = now(),
             partner_boost_until = case
               when partner_boost_until - ($2 || ' days')::interval > now()
                 then partner_boost_until - ($2 || ' days')::interval
               else null end
           where user_id = $1 and partner_boost_until is not null`,
          [order.user_id, String(daysOf(items))],
        );
        return;
      }
      if (items.some((item) => String(item.product_code).startsWith("SPONSOR_CAMPAIGN_"))) {
        await tx.query(
          "update ika_campaigns set status = 'ENDED', ends_at = coalesce(ends_at, now()) where sponsorship_order_id = $1 and status in ('DRAFT','ACTIVE','PAUSED')",
          [order.id],
        );
        return;
      }
      await tx.query(
        `update ika_listings set updated_at = now(),
           featured_until = case when featured_until - ($2 || ' days')::interval > now() then featured_until - ($2 || ' days')::interval else null end
          where id = $1 and featured_until is not null`, [order.target_id, String(daysOf(items))]);
    },
  });

  orders.registerActivator("SUBSCRIPTIONS", {
    async validate(q, userId, target, product) {
      if (String(product?.code ?? "").startsWith("AGENCY_")) {
        if (!agencySubscriptions) throw conflict("Le service des abonnements agences n'est pas disponible.");
        return agencySubscriptions.validateOrder(q, userId, target, product);
      }
      if (target) throw badRequest("Un abonnement concerne le compte, pas une annonce.");
      if (!product.durationDays) throw conflict("Cet abonnement n'a pas de durée.");
      if (!(await payments.premiumModuleOpen())) throw forbidden("Le module Premium est désactivé.");
    },
    async activate(tx, order, items) {
      if (items.some((item) => String(item.product_code).startsWith("AGENCY_"))) {
        if (!agencySubscriptions) throw conflict("Le service des abonnements agences n'est pas disponible.");
        return agencySubscriptions.activateOrder(tx, order, items);
      }
      const days = daysOf(items);
      const [p] = await tx.query(
        "update ika_profiles set premium_until = greatest(coalesce(premium_until, now()), now()) + ($2 || ' days')::interval where user_id = $1 returning premium_until",
        [order.user_id, String(days)]);
      if (!p) throw notFound("Profil introuvable pour activer l'abonnement.");
      await tx.query(
        "insert into ika_premium_grants (id, user_id, granted_by, days, reason, payment_id) values ($1, $2, null, $3, $4, $5) on conflict do nothing",
        [newId("pg"), order.user_id, days, `Commande ${order.reference}`, order.payment_id]);
      // Annonces incluses dans la formule (en plus du quota gratuit) : crédits valables pendant toute la durée achetée.
      let lots;
      try { lots = creditsFromSubscriptionItems(items); } catch (error) { throw conflict(error.message); }
      for (const { count, days: creditDays } of lots) {
        await tx.query(
          `insert into ika_publication_credits (id, user_id, order_id, duration_days)
           select 'pcr-' || gen_random_uuid()::text, $1::text, $2::text, $3::int from generate_series(1, $4::int)`,
          [order.user_id, order.id, creditDays, count]);
      }
      return { expiresAt: p.premium_until };
    },
    async deactivate(tx, order, items) {
      if (items.some((item) => String(item.product_code).startsWith("AGENCY_"))) {
        if (!agencySubscriptions) throw conflict("Le service des abonnements agences n'est pas disponible.");
        return agencySubscriptions.deactivateOrder(tx, order, items);
      }
      await tx.query(
        `update ika_profiles set premium_until = case when premium_until - ($2 || ' days')::interval > now() then premium_until - ($2 || ' days')::interval else null end
          where user_id = $1 and premium_until is not null`, [order.user_id, String(daysOf(items))]);
      await tx.query("delete from ika_premium_grants where user_id = $1 and reason = $2", [order.user_id, `Commande ${order.reference}`]);
      await tx.query("delete from ika_publication_credits where order_id = $1 and listing_id is null and used_at is null", [order.id]);
    },
  });

  // Publication payante : la commande donne des CRÉDITS (le compte, pas une annonce). L'annonce est créée ensuite par le parcours normal
  // (brouillon, vérifications, modération) ; elle consomme un crédit seulement si elle dépasse le quota gratuit (listings.create).
  // Rien n'est publié par le paiement : la modération décide toujours. Remboursement : seuls les crédits encore libres sont retirés.
  orders.registerActivator("PUBLICATION", {
    async validate(_q, _userId, target, product) {
      if (target) throw badRequest("Une formule de publication concerne le compte : l'annonce se crée ensuite, à sa soumission.");
      if (!product.durationDays) throw conflict("Cette formule de publication n'a pas de durée.");
    },
    async activate(tx, order, items) {
      let lots;
      try { lots = creditsFromItems(items); } catch (error) { throw conflict(error.message); }
      for (const { count, days } of lots) {
        await tx.query(
          `insert into ika_publication_credits (id, user_id, order_id, duration_days)
           select 'pcr-' || gen_random_uuid()::text, $1::text, $2::text, $3::int from generate_series(1, $4::int)`,
          [order.user_id, order.id, days, count]);
      }
      return {};
    },
    async deactivate(tx, order) {
      await tx.query("delete from ika_publication_credits where order_id = $1 and listing_id is null and used_at is null", [order.id]);
    },
  });
}
