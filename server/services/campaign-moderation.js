import { randomUUID } from "node:crypto";
import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { parseStoredDataUrl, storeDataUrl } from "../lib/file-storage.js";

const FORMATS = new Set(["IMAGE", "BANNER", "SPONSORED_POST", "VIDEO"]);
const PLACEMENTS = new Set(["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS"]);
const CASE_STATUSES = new Set(["SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED", "CHANGES_REQUESTED", "APPEALED", "ESCALATED", "APPEAL_ACCEPTED", "APPEAL_REJECTED", "APPEAL_CHANGES_REQUESTED"]);
const STAFF_CAMPAIGN_MODERATION_LINK = "/owner.html#/campaigns";
const advertiserCampaignLink = (caseId) => `#/mes-campagnes-publicitaires?case=${encodeURIComponent(caseId)}`;
const staffCampaignLink = (caseId) => `${STAFF_CAMPAIGN_MODERATION_LINK}?case=${encodeURIComponent(caseId)}`;
const IMAGE_REF = /^(\/media\/[\w.-]+\.(jpe?g|png|webp)|\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\/api\/campaign-media\/[A-Za-z0-9_-]{1,100}\/[A-Za-z0-9_-]{1,100}\/[0-9a-f-]{36}\.(jpg|png|webp))$/i;
const MEDIA_REF = /^(\/media\/[\w.-]+\.(jpe?g|png|webp)|\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\/api\/campaign-media\/[A-Za-z0-9_-]{1,100}\/[A-Za-z0-9_-]{1,100}\/[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm))$/i;
const LINK_REF = /^(#\/[\w\-./%?=&]{0,200}|https:\/\/[^\s"'<>]{3,280})$/i;
const SENSITIVE_AUDIENCE_KEYS = /religion|ethnic|race|sex|gender|sexual|orientation|health|medical|politic|criminal|union|disab/i;

const str = (value, max = 500) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
const isoDate = (value, label) => {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw badRequest(`${label} invalide.`);
  return date.toISOString();
};
const objectOnly = (value, label) => {
  if (value == null) return {};
  if (typeof value !== "object" || Array.isArray(value)) throw badRequest(`${label} doit être un objet.`);
  const visit = (item, depth = 0) => {
    if (depth > 4) throw badRequest(`${label} est trop imbriqué.`);
    if (Array.isArray(item)) {
      if (item.length > 20) throw badRequest(`${label} contient trop de critères.`);
      return item.map((entry) => visit(entry, depth + 1));
    }
    if (item && typeof item === "object") {
      const keys = Object.keys(item);
      if (keys.length > 20) throw badRequest(`${label} contient trop de critères.`);
      const safe = {};
      for (const key of keys) {
        if (SENSITIVE_AUDIENCE_KEYS.test(key)) throw badRequest("Le ciblage ne peut pas utiliser de données personnelles sensibles.");
        safe[str(key, 60)] = visit(item[key], depth + 1);
      }
      return safe;
    }
    if (typeof item === "string") return str(item, 120);
    if (typeof item === "number" && Number.isFinite(item)) return item;
    if (typeof item === "boolean" || item == null) return item;
    throw badRequest(`${label} contient une valeur non autorisée.`);
  };
  const safe = visit(value);
  if (JSON.stringify(safe).length > 2000) throw badRequest(`${label} dépasse la taille autorisée.`);
  return safe;
};

function normalizeAudience(value) {
  const raw = objectOnly(value, "Audience");
  // Les anciennes clés non sensibles restent acceptées pour compatibilité, mais seul le contexte
  // de navigation et la catégorie consultée sont conservés et utilisés par le moteur de diffusion.
  const list = (items, label, upper = false) => {
    if (items == null) return [];
    if (!Array.isArray(items) || items.length > 20) throw badRequest(`${label} doit être une liste de 20 valeurs maximum.`);
    return [...new Set(items.map((item) => {
      const value = str(item, 80);
      if (!value) throw badRequest(`${label} contient une valeur vide.`);
      return upper ? value.toUpperCase() : value;
    }))];
  };
  const contexts = list(raw.contexts, "Les contextes", true);
  const categories = list(raw.categories, "Les catégories");
  const allowedContexts = new Set(["HOMEPAGE", "CITY", "NEIGHBORHOOD", "CATEGORY", "RECOMMENDATIONS", "BUY", "RENT", "LAND", "MAP", "DISCOVER", "ADVERTISERS", "PARTNERS", "LISTING_DETAIL"]);
  if (contexts.some((item) => !allowedContexts.has(item))) throw badRequest("Contexte de navigation non reconnu.");
  return { contexts, categories };
}

function normalizeInput(input = {}, previous = null) {
  const source = { ...(previous ?? {}), ...input };
  const name = str(source.name, 80);
  const objective = str(source.objective, 120);
  const format = str(source.format, 30).toUpperCase();
  const content = str(source.content, 500);
  if (name.length < 2) throw badRequest("Nom de campagne obligatoire (2 caractères minimum).");
  if (!objective) throw badRequest("Objectif de la campagne obligatoire.");
  if (!FORMATS.has(format)) throw badRequest("Format publicitaire non reconnu.");
  if (!content) throw badRequest("Le contenu publicitaire est obligatoire.");

  const listingId = str(source.listingId, 80) || null;
  const imageUrl = str(source.imageUrl, 300) || null;
  if (imageUrl && !IMAGE_REF.test(imageUrl)) throw badRequest("Visuel invalide : utilisez un fichier média hébergé sur le site.");
  const destination = source.destination && typeof source.destination === "object" && !Array.isArray(source.destination)
    ? source.destination : { type: "INTERNAL", value: source.linkUrl ?? "" };
  const destinationType = str(destination.type, 20).toUpperCase();
  let destinationValue = str(destination.value, 300);
  if (!["INTERNAL", "EXTERNAL", "PHONE", "WHATSAPP"].includes(destinationType)) {
    throw badRequest("Type de destination publicitaire invalide.");
  }
  let linkUrl = null;
  if (destinationType === "PHONE" || destinationType === "WHATSAPP") {
    destinationValue = destinationValue.replace(/[ ()-]/g, "");
    if (!/^\+?[0-9]{7,15}$/.test(destinationValue)) {
      throw badRequest("Saisissez un numéro valide ; pour WhatsApp, utilisez le format international avec indicatif pays.");
    }
  } else {
    if (!LINK_REF.test(destinationValue)) throw badRequest("Destination invalide : utilisez une page interne ou un lien HTTPS.");
    if (destinationType === "EXTERNAL" && !/^https:\/\//i.test(destinationValue)) throw badRequest("La destination externe doit utiliser HTTPS.");
    linkUrl = destinationValue;
  }
  if (listingId && !/^[A-Za-z0-9_-]{1,80}$/.test(listingId)) throw badRequest("Identifiant d'annonce invalide.");

  const placement = str(source.placement ?? "HOMEPAGE", 30).toUpperCase();
  if (!PLACEMENTS.has(placement)) throw badRequest("Emplacement publicitaire invalide.");
  const country = str(source.country, 80) || null;
  const city = str(source.city, 120) || null;
  const commune = str(source.commune, 120) || null;
  const neighborhood = str(source.neighborhood, 120) || null;
  const category = str(source.category, 80) || null;
  if (placement === "CITY" && !city) throw badRequest("La ville est obligatoire pour cet emplacement.");
  if (placement === "NEIGHBORHOOD" && (!city || !neighborhood)) throw badRequest("La ville et le quartier sont obligatoires pour cet emplacement.");
  if (placement === "CATEGORY" && !category) throw badRequest("La catégorie est obligatoire pour cet emplacement.");

  const startsAt = isoDate(source.startsAt, "Date de début");
  const endsAt = isoDate(source.endsAt, "Date de fin");
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) throw badRequest("La date de fin doit suivre la date de début.");
  const rawAudience = objectOnly(source.audience, "Audience");
  const unsupportedAudienceKeys = Object.keys(rawAudience).filter((key) => !["contexts", "categories"].includes(key));
  const audience = normalizeAudience(source.audience);

  if (Array.isArray(source.creativeAssets) && source.creativeAssets.length > 10) throw badRequest("Dix éléments créatifs au maximum sont autorisés.");
  const creativeAssets = Array.isArray(source.creativeAssets) ? source.creativeAssets.map((v) => str(v, 300)) : [];
  if (source.creativeAssets != null && !Array.isArray(source.creativeAssets)) throw badRequest("Les éléments créatifs doivent être une liste.");
  if (creativeAssets.some((v) => !MEDIA_REF.test(v))) throw badRequest("Un fichier créatif ne correspond pas à un média hébergé sur le site.");
  const ctaLabel = str(source.ctaLabel, 30) || null;
  const sortOrder = Math.max(0, Math.min(999, Number.parseInt(source.sortOrder ?? 0, 10) || 0));

  // Le budget et le prix ne sont volontairement pas acceptés ici : les tarifs et produits doivent être configurés côté serveur.
  if (source.budget != null || source.price != null || source.amount != null) {
    throw badRequest("Le budget et le prix seront proposés après approbation, selon le catalogue tarifaire actif.");
  }

  const details = {
    objective,
    format,
    destination: { type: destinationType, value: destinationValue },
    audience,
    unsupportedAudienceKeys,
    creativeAssets,
  };
  return { name, content, listingId, imageUrl, linkUrl, ctaLabel, sortOrder, startsAt, endsAt, placement, country, city, commune, neighborhood, category, details };
}

function assertRenderableFields(fields) {
  const destination = fields.details?.destination ?? {};
  const phoneDestination = ["PHONE", "WHATSAPP"].includes(destination.type) && /^\+?[0-9]{7,15}$/.test(String(destination.value ?? ""));
  if (!fields.listingId && !(fields.imageUrl && (fields.linkUrl || phoneDestination))) {
    throw badRequest("Une campagne SPONSORED doit être liée à une annonce ou disposer d'un visuel et d'une destination valide.");
  }
}

function event(q, caseId, actorId, eventType, reason = "", details = {}) {
  return q.query(
    `insert into ika_campaign_moderation_events (case_id, actor_id, event_type, reason, details)
     values ($1, $2, $3, $4, $5::jsonb)`,
    [caseId, actorId ?? null, eventType, str(reason, 2000), JSON.stringify(details ?? {})],
  );
}

export function createCampaignModeration({ db, accounts, orders, mediaStorage = null, notify = null }) {
  async function activeAccount(userId) {
    const profile = await accounts.ensureProfile(userId);
    if (!profile || profile.account_status !== "ACTIVE") {
      throw forbidden("Un compte actif est nécessaire pour soumettre une campagne publicitaire.");
    }
    if (!profile.phone_verified_at) throw forbidden("Confirmez votre numéro de téléphone avant de soumettre une campagne publicitaire.");
    return profile;
  }

  async function notifyUser(userId, note) {
    if (!notify) return;
    await notify(userId, note).catch(() => undefined);
  }

  async function notifyStaff(exceptUserId, note) {
    if (!notify) return;
    const staff = await db.query(
      "select user_id from ika_profiles where staff_role in ('MODERATOR', 'ADMIN', 'SUPERADMIN') and account_status = 'ACTIVE' and user_id <> $1",
      [exceptUserId],
    );
    await Promise.all(staff.map((row) => notify(row.user_id, note).catch(() => undefined)));
  }

  /** Reprend automatiquement une campagne payée uniquement après approbation de sa révision. */
  async function resumeAfterModeration(tx, campaignId) {
    const [campaign] = await tx.query(
      `select c.id, c.status, c.pause_reason, c.pause_started_at, c.ends_at,
              c.sponsorship_order_id, c.listing_id, c.created_by,
              o.status as order_status, p.account_status
         from ika_campaigns c
         left join ika_commercial_orders o on o.id = c.sponsorship_order_id
         left join ika_profiles p on p.user_id = c.created_by
        where c.id = $1 for update of c`,
      [campaignId],
    );
    if (!campaign || campaign.status !== "PAUSED" || campaign.pause_reason !== "CAMPAIGN_REVIEW") return false;
    if (!campaign.pause_started_at || !campaign.sponsorship_order_id || !["PAID", "ACTIVATED"].includes(campaign.order_status)) return false;
    // L'approbation éditoriale ne contourne jamais une sanction du compte annonceur.
    // On transfère le motif de pause sans toucher à pause_started_at : le temps payé reste gelé.
    if (campaign.account_status !== "ACTIVE") {
      await tx.query(
        "update ika_campaigns set pause_reason = 'ACCOUNT_RESTRICTED' where id = $1 and status = 'PAUSED' and pause_reason = 'CAMPAIGN_REVIEW'",
        [campaignId],
      );
      await tx.query(
        "insert into ika_campaign_automation_events (id, campaign_id, event, note) values ($1, $2, 'PAUSED_ACCOUNT_RESTRICTED', $3)",
        [`cpa_${randomUUID()}`, campaignId, "La révision est approuvée, mais la diffusion reste suspendue jusqu'à la levée de la sanction du compte annonceur."],
      );
      return false;
    }
    if (!campaign.ends_at || new Date(campaign.ends_at) <= new Date(campaign.pause_started_at)) {
      await tx.query("update ika_campaigns set status = 'ENDED', pause_reason = 'MANUAL', pause_started_at = null where id = $1 and status = 'PAUSED'", [campaignId]);
      return false;
    }
    if (campaign.listing_id) {
      const [listing] = await tx.query("select status, visibility, expires_at from ika_listings where id = $1", [campaign.listing_id]);
      const expired = listing?.status === "EXPIRED" || (listing?.expires_at && new Date(listing.expires_at) <= new Date());
      const publishable = listing && listing.status === "PUBLISHED" && listing.visibility !== "HIDDEN" && !expired;
      if (!publishable) {
        const reason = expired ? "LISTING_EXPIRED" : "LISTING_REVIEW";
        await tx.query("update ika_campaigns set pause_reason = $2 where id = $1 and status = 'PAUSED' and pause_reason = 'CAMPAIGN_REVIEW'", [campaignId, reason]);
        await tx.query(
          "insert into ika_campaign_automation_events (id, campaign_id, event, note) values ($1, $2, $3, $4)",
          [`cpa_${randomUUID()}`, campaignId, expired ? "PAUSED_LISTING_EXPIRED" : "PAUSED_LISTING_REVIEW", "La campagne est approuvée, mais son annonce liée n'est pas encore publiable."],
        );
        return false;
      }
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
        where c.id = $1 and c.status = 'PAUSED' and c.pause_reason = 'CAMPAIGN_REVIEW'
          and c.pause_started_at is not null and c.ends_at > c.pause_started_at
        returning c.ends_at, c.paused_duration_ms`,
      [campaignId],
    );
    if (!resumed) return false;
    await tx.query(
      "insert into ika_campaign_automation_events (id, campaign_id, event, note) values ($1, $2, 'RESUMED_CAMPAIGN_REVIEW', $3)",
      [`cpa_${randomUUID()}`, campaignId, "Reprise automatique après approbation de la révision publicitaire ; durée payée gelée pendant la revue."],
    );
    return true;
  }

  /** État explicite après approbation : évite d'annoncer un nouveau paiement quand la commande est déjà payée. */
  async function resumeNotificationState(tx, campaignId) {
    const [state] = await tx.query(
      `select c.status, c.pause_reason, o.status as order_status
         from ika_campaigns c
         left join ika_commercial_orders o on o.id = c.sponsorship_order_id
        where c.id = $1`,
      [campaignId],
    );
    const paid = ["PAID", "ACTIVATED", "EXPIRED"].includes(state?.order_status);
    return {
      waitingForListing: paid && state?.status === "PAUSED" && ["LISTING_REVIEW", "LISTING_EXPIRED"].includes(state.pause_reason),
      manuallyPaused: paid && state?.status === "PAUSED" && state.pause_reason === "MANUAL",
      ended: paid && state?.status === "ENDED",
    };
  }

  function approvalNotice(result) {
    if (result.resumed) return "Votre campagne a été approuvée et sa diffusion a repris automatiquement.";
    if (result.resumeState?.waitingForListing) return "Votre campagne est approuvée et déjà payée. La diffusion reprendra automatiquement dès que l'annonce liée sera de nouveau publiable.";
    if (result.resumeState?.manuallyPaused) return "Votre campagne est approuvée et payée, mais reste en pause conformément à votre choix manuel.";
    if (result.resumeState?.ended) return "Votre campagne est approuvée, mais sa période payée est terminée. Une nouvelle commande sera nécessaire pour une nouvelle période.";
    return "Votre campagne est approuvée. Le tarif sera présenté avant tout paiement.";
  }

  async function saveCampaign(tx, userId, campaignId, fields) {
    if (fields.listingId) {
      const [listing] = await tx.query("select id, owner_id, status, visibility, expires_at from ika_listings where id = $1", [fields.listingId]);
      if (!listing || listing.owner_id !== userId) throw notFound("Annonce liée introuvable.");
      if (listing.status !== "PUBLISHED" || listing.visibility === "HIDDEN" || (listing.expires_at && new Date(listing.expires_at) <= new Date())) {
        throw badRequest("L'annonce liée doit être publiée, visible et non expirée.");
      }
    }
    assertRenderableFields(fields);
    await tx.query(
      `insert into ika_campaigns
        (id, name, kind, status, content, listing_id, image_url, link_url, cta_label, sort_order,
         starts_at, ends_at, created_by, sponsored_placement, sponsored_country, sponsored_city, sponsored_commune, sponsored_neighborhood, sponsored_category)
       values ($1, $2, 'SPONSORED', 'DRAFT', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
      [campaignId, fields.name, fields.content, fields.listingId, fields.imageUrl, fields.linkUrl, fields.ctaLabel,
        fields.sortOrder, fields.startsAt, fields.endsAt, userId, fields.placement, fields.country, fields.city, fields.commune, fields.neighborhood, fields.category],
    );
  }

  async function insertCase(tx, campaignId, userId, revision, fields, eventType = "SUBMITTED") {
    const [row] = await tx.query(
      `insert into ika_campaign_moderation_cases (campaign_id, revision, status, submitted_by)
       values ($1, $2, 'SUBMITTED', $3) returning id, revision, status`,
      [campaignId, revision, userId],
    );
    if (!row) throw conflict("Le dossier de modération n'a pas pu être créé.");
    await event(tx, row.id, userId, eventType, "", fields.details);
    return row;
  }

  return {
    async submit(userId, input) {
      await activeAccount(userId);
      const videoRequired = input?.videoRequired === true;
      const requestedFormat = String(input?.format ?? "").toUpperCase();
      if (requestedFormat === "VIDEO" && !videoRequired) throw badRequest("Sélectionnez une vidéo pour le format Vidéo publicitaire.");
      if (videoRequired && requestedFormat !== "VIDEO") throw badRequest("Le format de campagne doit être Vidéo lorsque vous joignez une vidéo.");
      if (videoRequired && !input?.imageData && !input?.imageUrl) throw badRequest("Une image poster est obligatoire pour accompagner la vidéo.");
      if (videoRequired && !mediaStorage) throw conflict("Le stockage vidéo privé n'est pas encore configuré. La campagne n'a pas été créée.");
      const imageData = input?.imageData ?? null;
      if (imageData != null && typeof imageData !== "string") throw badRequest("Fichier image invalide.");
      if (imageData && imageData.length > 2_900_000) throw badRequest("Image trop volumineuse (2 Mo maximum).");
      if (imageData && input?.imageUrl) throw badRequest("Choisissez une image ou un visuel existant, pas les deux.");
      const fields = normalizeInput({ ...input, imageData: undefined, imageUrl: imageData ? null : input?.imageUrl });
      const campaignId = `cp_${randomUUID()}`;
      let uploadedMedia = null;
      if (imageData && mediaStorage) {
        let file;
        try { file = parseStoredDataUrl(imageData, { imagesOnly: true }); }
        catch (error) { throw badRequest(error.message); }
        try {
          uploadedMedia = await mediaStorage.upload({ ownerId: userId, campaignId, buffer: file.content, mimeType: file.mimeType });
          const fileName = uploadedMedia.objectKey.split("/").at(-1);
          fields.imageUrl = `/api/campaign-media/${encodeURIComponent(userId)}/${encodeURIComponent(campaignId)}/${fileName}`;
        } catch (error) {
          throw badRequest(error.message || "Le stockage du visuel publicitaire est indisponible.");
        }
      }
      let result;
      try {
        result = await db.transaction(async (tx) => {
          await tx.query("select pg_advisory_xact_lock(hashtext($1))", [`campaign-submit:${userId}`]);
          if (imageData && !mediaStorage) {
            const stored = await storeDataUrl(tx, imageData, { imagesOnly: true }).catch((error) => { throw badRequest(error.message); });
            fields.imageUrl = `/api/media/${stored.id}`;
          }
          await saveCampaign(tx, userId, campaignId, fields);
          const moderationCase = await insertCase(tx, campaignId, userId, 1, fields, "SUBMITTED");
          return { campaignId, caseId: moderationCase.id, revision: moderationCase.revision, status: moderationCase.status, campaignStatus: "DRAFT" };
        });
      } catch (error) {
        if (uploadedMedia) await mediaStorage.remove({ ownerId: userId, campaignId, objectKey: uploadedMedia.objectKey }).catch(() => undefined);
        throw error;
      }
      await notifyUser(userId, { kind: "CAMPAIGN_SUBMITTED", title: "Campagne reçue", body: "Votre campagne publicitaire a été transmise à la modération.", link: advertiserCampaignLink(result.caseId) });
      await notifyStaff(userId, { kind: "CAMPAIGN_REVIEW", title: "Campagne publicitaire à examiner", body: fields.name, link: staffCampaignLink(result.caseId) });
      return result;
    },

    async attachVideo(userId, campaignId, { buffer, mimeType } = {}) {
      await activeAccount(userId);
      if (!mediaStorage) throw conflict("Le stockage vidéo des campagnes n'est pas encore configuré.");
      const campaignKey = str(campaignId, 80);
      if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > 50 * 1024 * 1024) {
        throw badRequest("La vidéo doit être un fichier valide de 50 Mo maximum.");
      }
      const normalizedMime = String(mimeType ?? "").toLowerCase().split(";")[0].trim();
      if (!["video/mp4", "video/webm"].includes(normalizedMime)) {
        throw badRequest("Formats vidéo acceptés : MP4 et WebM.");
      }
      const campaignQuery = `select c.id, c.status, c.image_url, m.id as case_id, m.status as moderation_status,
                                  e.details->'creativeAssets' as creative_assets
                             from ika_campaigns c
                             join lateral (
                               select id, status from ika_campaign_moderation_cases
                                where campaign_id = c.id order by revision desc limit 1
                             ) m on true
                             left join lateral (
                               select details from ika_campaign_moderation_events
                                where case_id = m.id and event_type in ('SUBMITTED', 'RESUBMITTED')
                                order by created_at desc, id desc limit 1
                             ) e on true
                            where c.id = $1 and c.created_by = $2 and c.kind = 'SPONSORED'`;
      const assertCampaignCanReceiveVideo = (row) => {
        if (!row) throw notFound("Campagne introuvable.");
        if (row.status !== "DRAFT" || row.moderation_status !== "SUBMITTED") {
          throw conflict("La vidéo ne peut être ajoutée qu'à une campagne nouvellement soumise et encore en attente de modération.");
        }
        if (!row.image_url) throw badRequest("Une image poster est obligatoire pour accompagner la vidéo.");
        const existingAssets = Array.isArray(row.creative_assets) ? row.creative_assets : [];
        if (existingAssets.some((url) => typeof url === "string" && /\.(mp4|webm)$/i.test(url))) {
          throw conflict("Une vidéo est déjà associée à cette campagne.");
        }
        if (existingAssets.length >= 10) throw conflict("La campagne a déjà atteint la limite de dix médias créatifs.");
      };
      const [initialCampaign] = await db.query(campaignQuery, [campaignKey, userId]);
      assertCampaignCanReceiveVideo(initialCampaign);
      let uploadedMedia = null;
      try {
        try {
          uploadedMedia = await mediaStorage.upload({
            ownerId: userId, campaignId: campaignKey, buffer, mimeType: normalizedMime,
          });
        } catch (error) {
          throw badRequest(error?.message || "Le stockage vidéo publicitaire a refusé le fichier.");
        }
        const fileName = uploadedMedia.objectKey.split("/").at(-1);
        const mediaUrl = `/api/campaign-media/${encodeURIComponent(userId)}/${encodeURIComponent(campaignKey)}/${fileName}`;
        return await db.transaction(async (tx) => {
          const [lockedCampaign] = await tx.query(campaignQuery + " for update of c", [campaignKey, userId]);
          assertCampaignCanReceiveVideo(lockedCampaign);
          const [saved] = await tx.query(
            `update ika_campaign_moderation_events
                set details = jsonb_set(
                  coalesce(details, '{}'::jsonb),
                  '{creativeAssets}',
                  coalesce(details->'creativeAssets', '[]'::jsonb) || jsonb_build_array($2::text),
                  true
                )
              where id = (
                select e.id
                  from ika_campaign_moderation_events e
                 where e.case_id = $1 and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                 order by e.created_at desc, e.id desc
                 limit 1
              )
              returning id`,
            [lockedCampaign.case_id, mediaUrl],
          );
          if (!saved) throw conflict("Le dossier de modération ne peut pas recevoir ce média.");
          return { campaignId: campaignKey, mediaUrl, mimeType: uploadedMedia.mimeType || normalizedMime, fileSize: uploadedMedia.fileSize || buffer.length };
        });
      } catch (error) {
        if (uploadedMedia) {
          await mediaStorage.remove({ ownerId: userId, campaignId: campaignKey, objectKey: uploadedMedia.objectKey }).catch(() => undefined);
        }
        throw error;
      }
    },

    async getMedia(requesterId, ownerId, campaignId, fileName) {
      if (!mediaStorage) return null;
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(ownerId ?? "")) ||
          !/^[A-Za-z0-9_-]{1,100}$/.test(String(campaignId ?? "")) ||
          !/^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/i.test(String(fileName ?? ""))) return null;
      const objectKey = `campaigns/${ownerId}/${campaignId}/${fileName}`;
      const [campaign] = await db.query(
        `select c.created_by, c.status, c.starts_at, c.ends_at, c.image_url,
                (select e.details->'creativeAssets'
                   from ika_campaign_moderation_events e
                   join ika_campaign_moderation_cases m on m.id = e.case_id
                  where m.campaign_id = c.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                  order by m.revision desc, e.created_at desc limit 1) as creative_assets,
                p.account_status, o.status as order_status
           from ika_campaigns c
           left join ika_profiles p on p.user_id = c.created_by
           left join ika_commercial_orders o on o.id = c.sponsorship_order_id
          where c.id = $1 and c.created_by = $2 and c.kind = 'SPONSORED'`,
        [campaignId, ownerId],
      );
      const mediaUrl = `/api/campaign-media/${ownerId}/${campaignId}/${fileName}`;
      const isCampaignMedia = campaign?.image_url === mediaUrl ||
        (Array.isArray(campaign?.creative_assets) && campaign.creative_assets.includes(mediaUrl));
      if (!campaign || !isCampaignMedia) throw notFound("Fichier publicitaire introuvable.");
      const now = Date.now();
      const startsAt = campaign.starts_at ? new Date(campaign.starts_at).getTime() : 0;
      const endsAt = campaign.ends_at ? new Date(campaign.ends_at).getTime() : Number.POSITIVE_INFINITY;
      const isPublic = campaign.status === "ACTIVE" &&
        ["PAID", "ACTIVATED"].includes(campaign.order_status) &&
        campaign.account_status === "ACTIVE" && startsAt <= now && endsAt > now;
      let isStaff = false;
      if (!isPublic && requesterId) {
        try { await accounts.requirePermission(requesterId, "moderation.review"); isStaff = true; }
        catch { isStaff = false; }
      }
      const isOwner = Boolean(requesterId && campaign.created_by === requesterId);
      if (!isPublic && !isOwner && !isStaff) throw notFound("Fichier publicitaire introuvable.");
      const file = await mediaStorage.download({ ownerId, campaignId, objectKey });
      return { ...file, is_public: isPublic };
    },

    async listMine(userId) {
      await activeAccount(userId);
      const rows = await db.query(
        `select c.id as campaign_id, c.name, c.content, c.listing_id, c.image_url, c.link_url, c.cta_label,
                (select e.details->'creativeAssets'
                   from ika_campaign_moderation_events e
                   join ika_campaign_moderation_cases x on x.id = e.case_id
                  where x.campaign_id = c.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
                  order by x.revision desc, e.created_at desc limit 1) as creative_assets,
                c.sponsored_placement, c.sponsored_country, c.sponsored_city, c.sponsored_commune,
                c.sponsored_neighborhood, c.sponsored_category,
                case when c.status = 'ACTIVE' and c.ends_at <= now() then 'ENDED' else c.status end as campaign_status, c.created_at, c.starts_at, c.ends_at,
                case when c.status in ('ACTIVE', 'ENDED') and c.sponsorship_order_id is not null and c.ends_at <= now() then true else false end as can_renew,
                m.id as case_id, m.revision, m.status, m.decision, m.decision_reason, m.decided_at,
                m.appeal_due_at, m.appeal_decision, m.appeal_decision_reason, m.appeal_decided_at,
                latest_order.id as order_id, latest_order.reference as order_reference,
                latest_order.status as order_status, latest_order.total_amount as order_amount,
                latest_order.currency as order_currency
           from ika_campaigns c
           join lateral (
             select * from ika_campaign_moderation_cases x where x.campaign_id = c.id order by x.revision desc limit 1
           ) m on true
           left join lateral (
             select o.id, o.reference, o.status, o.total_amount, o.currency
               from ika_commercial_orders o
              where o.target_type = 'campaign' and o.target_id = c.id and o.module_code = 'SPONSORED'
                and o.status not in ('FAILED', 'CANCELLED', 'REFUNDED', 'EXPIRED')
              order by o.created_at desc, o.id desc limit 1
           ) latest_order on true
          where c.created_by = $1 and c.kind = 'SPONSORED'
          order by c.created_at desc limit 100`,
        [userId],
      );
      return rows;
    },

    async metricsMine(userId, campaignId, { from = null, to = null } = {}) {
      await activeAccount(userId);
      const campaignKey = str(campaignId, 80);
      const [campaign] = await db.query(
        `select id, name, status, impressions_count, starts_at, ends_at
           from ika_campaigns
          where id = $1 and created_by = $2 and kind = 'SPONSORED'`,
        [campaignKey, userId],
      );
      if (!campaign) throw notFound("Campagne introuvable.");

      const day = (value, fallback) => {
        if (!value) return fallback;
        const raw = String(value).trim();
        const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T00:00:00.000Z") : new Date(raw);
        if (Number.isNaN(parsed.getTime())) throw badRequest("Période de statistiques invalide.");
        return parsed;
      };
      const now = new Date();
      const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
      const defaultFrom = new Date(defaultTo.getTime() - 30 * 24 * 60 * 60_000);
      const start = day(from, defaultFrom);
      const endBase = day(to, defaultTo);
      const end = /^\d{4}-\d{2}-\d{2}$/.test(String(to ?? "")) ? new Date(endBase.getTime() + 24 * 60 * 60_000) : endBase;
      if (start >= end || end.getTime() - start.getTime() > 366 * 24 * 60 * 60_000) {
        throw badRequest("Choisissez une période valide de 366 jours maximum.");
      }
      const params = [campaignKey, start.toISOString(), end.toISOString()];
      const [impressions] = await db.query(
        `select count(*)::int as total, count(distinct visitor_hash)::int as reach
           from ika_campaign_visitor_impressions
          where campaign_id = $1 and shown_at >= $2 and shown_at < $3`,
        params,
      );
      const [clicks] = await db.query(
        `select count(*) filter (where event_type in ('CLICK', 'PHONE_CLICK', 'WHATSAPP_CLICK'))::int as total,
                count(*) filter (where event_type = 'CONTACT_CLICK')::int as attributed_contacts,
                count(*) filter (where event_type = 'CONTACT_CLICK' and metadata->>'channel' = 'PHONE')::int as attributed_phone_contacts,
                count(*) filter (where event_type = 'CONTACT_CLICK' and metadata->>'channel' = 'WHATSAPP')::int as attributed_whatsapp_contacts,
                count(*) filter (where event_type = 'MESSAGE_SENT')::int as attributed_messages,
                count(*) filter (where event_type = 'CLICK')::int as link_clicks,
                count(*) filter (where event_type = 'CLICK' and metadata->>'destinationType' = 'EXTERNAL')::int as external_clicks,
                count(*) filter (where event_type = 'PHONE_CLICK')::int as phone_clicks,
                count(*) filter (where event_type = 'WHATSAPP_CLICK')::int as whatsapp_clicks,
                count(distinct visitor_hash) filter (where event_type in ('CLICK', 'PHONE_CLICK', 'WHATSAPP_CLICK'))::int as unique_clickers
           from ika_campaign_events
          where campaign_id = $1 and created_at >= $2 and created_at < $3`,
        params,
      );
      const geography = await db.query(
        `select country, city, commune, neighborhood, count(*)::int as impressions,
                count(distinct visitor_hash)::int as reach
           from ika_campaign_visitor_impressions
          where campaign_id = $1 and shown_at >= $2 and shown_at < $3
          group by country, city, commune, neighborhood
          order by count(*) desc limit 30`,
        params,
      );
      const daily = await db.query(
        `select day, sum(impressions)::int as impressions, sum(clicks)::int as clicks, sum(contacts)::int as contacts, sum(messages)::int as messages
           from (
             select date_trunc('day', shown_at) as day, count(*) as impressions, 0::bigint as clicks, 0::bigint as contacts, 0::bigint as messages
               from ika_campaign_visitor_impressions
              where campaign_id = $1 and shown_at >= $2 and shown_at < $3
              group by date_trunc('day', shown_at)
             union all
             select date_trunc('day', created_at) as day, 0::bigint as impressions, count(*) as clicks, 0::bigint as contacts, 0::bigint as messages
               from ika_campaign_events
              where campaign_id = $1 and event_type in ('CLICK', 'PHONE_CLICK', 'WHATSAPP_CLICK') and created_at >= $2 and created_at < $3
              group by date_trunc('day', created_at)
             union all
             select date_trunc('day', created_at) as day, 0::bigint as impressions, 0::bigint as clicks, count(*) as contacts, 0::bigint as messages
               from ika_campaign_events
              where campaign_id = $1 and event_type = 'CONTACT_CLICK' and created_at >= $2 and created_at < $3
              group by date_trunc('day', created_at)
             union all
             select date_trunc('day', created_at) as day, 0::bigint as impressions, 0::bigint as clicks, 0::bigint as contacts, count(*) as messages
               from ika_campaign_events
              where campaign_id = $1 and event_type = 'MESSAGE_SENT' and created_at >= $2 and created_at < $3
              group by date_trunc('day', created_at)
           ) events
          group by day order by day`,
        params,
      );
      const financialRows = await db.query(
        `select currency,
                coalesce(sum(total_amount) filter (where paid_at is not null), 0)::numeric as paid_amount,
                coalesce(sum(total_amount) filter (where paid_at is not null and status = 'REFUNDED'), 0)::numeric as refunded_amount,
                count(*) filter (where paid_at is not null)::int as paid_orders
           from ika_commercial_orders
          where target_type = 'campaign' and target_id = $1 and module_code = 'SPONSORED'
          group by currency order by currency`,
        [campaignKey],
      );
      const financials = financialRows.map((row) => ({
        currency: row.currency,
        paid: Number(row.paid_amount || 0),
        refunded: Number(row.refunded_amount || 0),
        net: Number(row.paid_amount || 0) - Number(row.refunded_amount || 0),
        paidOrders: Number(row.paid_orders || 0),
        remainingBudget: null,
      }));
      return {
        generatedAt: new Date().toISOString(),
        campaign: { id: campaign.id, name: campaign.name, status: campaign.status, lifetimeImpressions: Number(campaign.impressions_count || 0) },
        period: { from: start.toISOString(), to: new Date(end.getTime() - 1).toISOString() },
        impressions: { total: Number(impressions?.total || 0), uniqueReach: Number(impressions?.reach || 0) },
        clicks: {
          total: Number(clicks?.total || 0), link: Number(clicks?.link_clicks || 0),
          external: Number(clicks?.external_clicks || 0), phone: Number(clicks?.phone_clicks || 0),
          whatsapp: Number(clicks?.whatsapp_clicks || 0), uniqueClickers: Number(clicks?.unique_clickers || 0),
        },
        geography,
        daily,
        conversions: {
          attributedContactClicks: Number(clicks?.attributed_contacts || 0),
          phone: Number(clicks?.attributed_phone_contacts || 0),
          whatsapp: Number(clicks?.attributed_whatsapp_contacts || 0),
          messagesSent: Number(clicks?.attributed_messages || 0),
          rate: impressions?.total ? Number(((Number(clicks?.attributed_contacts || 0) / Number(impressions.total)) * 100).toFixed(2)) : 0,
        },
        financials,
        definitions: {
          reach: "Nombre de navigateurs pseudonymisés distincts ayant reçu au moins une impression sur la période.",
          clicks: "Clics enregistrés côté serveur avant redirection ; un clic WhatsApp ou téléphone ne prouve pas une conversation ou un appel établi.",
          conversions: "Contacts initiés attribués : clics Appeler ou WhatsApp sur une annonce liée après passage par cette campagne. Messages envoyés : messages internes effectivement enregistrés depuis la fiche liée après un clic de cette campagne par le même navigateur pseudonymisé dans les 7 jours précédents. Chaque envoi réel est compté ; le journal ne conserve ni le texte du message ni l'identité du visiteur.",
          financials: "Cumul de toutes les commandes SPONSORED de cette campagne, indépendamment de la période sélectionnée. Aucun budget prévisionnel ou solde restant n'est enregistré : ces valeurs ne sont donc pas inventées."
        },
      };
    },

    async createSponsorshipOrder(userId, campaignId, { durationDays, termsVersion = null, acceptTerms = false } = {}) {
      await activeAccount(userId);
      if (!orders) throw conflict("Le service de commandes n'est pas disponible.");
      const days = Number(durationDays);
      if (!Number.isInteger(days) || days < 1 || days > 3660) throw badRequest("Choisissez une durée valide proposée par le catalogue.");
      const [campaign] = await db.query(
        `select c.id, c.status as campaign_status, c.sponsorship_order_id, c.ends_at <= clock_timestamp() as period_expired, m.status as moderation_status
           from ika_campaigns c
           join lateral (
             select status from ika_campaign_moderation_cases
              where campaign_id = c.id order by revision desc limit 1
           ) m on true
          where c.id = $1 and c.created_by = $2 and c.kind = 'SPONSORED'`,
        [str(campaignId, 80), userId],
      );
      if (!campaign) throw notFound("Campagne introuvable.");
      if (!["APPROVED", "APPEAL_ACCEPTED"].includes(campaign.moderation_status)) {
        throw conflict("La campagne doit être approuvée avant de choisir une formule et de payer.");
      }
      const firstPurchase = campaign.campaign_status === "DRAFT" && !campaign.sponsorship_order_id;
      const expiredRenewal = ["ACTIVE", "ENDED"].includes(campaign.campaign_status) &&
        campaign.period_expired === true && Boolean(campaign.sponsorship_order_id);
      if (!firstPurchase && !expiredRenewal) {
        throw conflict("Une nouvelle commande est possible uniquement pour une campagne approuvée non encore commandée ou arrivée à échéance.");
      }
      const [pendingOrder] = await db.query(
        `select id from ika_commercial_orders
          where target_type = 'campaign' and target_id = $1 and status in ('PENDING', 'PAYMENT_INITIATED')
          order by created_at desc limit 1`,
        [campaign.id],
      );
      if (pendingOrder) return orders.get(pendingOrder.id, userId);
      const productCode = "SPONSOR_CAMPAIGN_" + days + "D";
      const [product] = await db.query(
        "select code, country_code, terms_version, active from ika_commercial_products where code = $1",
        [productCode],
      );
      if (!product || product.active !== true) throw conflict("Cette durée de sponsoring n'est pas disponible à l'achat.");
      if (Number(product.terms_version) > 0 && acceptTerms !== true) {
        throw badRequest("Vous devez accepter les conditions de cette formule avant de créer la commande.");
      }
      if (termsVersion != null && Number(termsVersion) !== Number(product.terms_version)) {
        throw conflict("La version des conditions a changé ; rechargez les tarifs avant de continuer.");
      }
      return orders.createOrder(userId, {
        productCode,
        country: product.country_code,
        quantity: 1,
        termsVersion: termsVersion == null ? product.terms_version : Number(termsVersion),
        target: { type: "campaign", id: campaign.id },
      });
    },

    async historyMine(userId, campaignId) {
      await activeAccount(userId);
      const [campaign] = await db.query(
        "select id from ika_campaigns where id = $1 and created_by = $2 and kind = 'SPONSORED'",
        [str(campaignId, 80), userId],
      );
      if (!campaign) throw notFound("Campagne introuvable.");
      return db.query(
        `select m.revision, m.status, m.decision, m.decision_reason, m.decided_at,
                m.appeal_reason, m.appeal_decision, m.appeal_decision_reason, m.appeal_decided_at,
                e.event_type, e.reason, e.details, e.created_at, e.actor_id
           from ika_campaign_moderation_cases m
           join ika_campaign_moderation_events e on e.case_id = m.id
          where m.campaign_id = $1 order by m.revision, e.created_at, e.id`,
        [campaign.id],
      );
    },

    async resubmit(userId, campaignId, input) {
      await activeAccount(userId);
      const imageData = input?.imageData ?? null;
      if (imageData != null && typeof imageData !== "string") throw badRequest("Fichier image invalide.");
      if (imageData && imageData.length > 2_900_000) throw badRequest("Image trop volumineuse (2 Mo maximum).");
      if (imageData && input?.imageUrl) throw badRequest("Choisissez une image ou un visuel existant, pas les deux.");
      const cleanInput = { ...input };
      delete cleanInput.imageData;
      if (imageData) cleanInput.imageUrl = null;
      let uploadedMedia = null;
      const campaignKey = str(campaignId, 80);
      if (imageData && mediaStorage) {
        let file;
        try { file = parseStoredDataUrl(imageData, { imagesOnly: true }); }
        catch (error) { throw badRequest(error.message); }
        try {
          uploadedMedia = await mediaStorage.upload({ ownerId: userId, campaignId: campaignKey, buffer: file.content, mimeType: file.mimeType });
        } catch (error) {
          throw badRequest(error?.message || "Le stockage du visuel publicitaire est indisponible.");
        }
      }
      let result;
      try {
        result = await db.transaction(async (tx) => {
        const [campaign] = await tx.query(
          `select * from ika_campaigns
            where id = $1 and created_by = $2 and kind = 'SPONSORED' for update`,
          [str(campaignId, 80), userId],
        );
        if (!campaign) throw notFound("Campagne introuvable.");
        const [latest] = await tx.query(
          `select * from ika_campaign_moderation_cases
            where campaign_id = $1 order by revision desc limit 1 for update`,
          [campaign.id],
        );
        if (!latest) throw notFound("Dossier de modération introuvable.");
        const [pendingOrder] = await tx.query(
          `select id from ika_commercial_orders
            where target_type = 'campaign' and target_id = $1
              and status in ('PENDING', 'PAYMENT_INITIATED')
            order by created_at desc limit 1 for update`,
          [campaign.id],
        );
        if (pendingOrder) throw conflict("Terminez ou annulez le paiement en attente avant de modifier cette campagne.");
        const correctionRequested = ["CHANGES_REQUESTED", "APPEAL_CHANGES_REQUESTED"].includes(latest.status);
        const approvedRevision = ["APPROVED", "APPEAL_ACCEPTED"].includes(latest.status);
        if (!correctionRequested && !approvedRevision) {
          throw conflict("La campagne ne peut être resoumise qu'après une demande de corrections ou une approbation antérieure.");
        }
        if (campaign.status === "ENDED") throw conflict("Une campagne terminée ne peut pas être révisée.");
        if (campaign.status === "ACTIVE") {
          if (!campaign.sponsorship_order_id) throw conflict("Une campagne active sans commande ne peut pas être révisée par ce parcours.");
          await tx.query(
            "update ika_campaigns set status = 'PAUSED', pause_started_at = coalesce(pause_started_at, clock_timestamp()), pause_reason = 'CAMPAIGN_REVIEW' where id = $1 and status = 'ACTIVE'",
            [campaign.id],
          );
          await tx.query(
            "insert into ika_campaign_automation_events (id, campaign_id, event, note) values ($1, $2, 'PAUSED_CAMPAIGN_REVIEW', $3)",
            [`cpa_${randomUUID()}`, campaign.id, "Pause automatique pendant la révision d'une campagne déjà payée."],
          );
        }
        const [snapshot] = await tx.query(
          `select details from ika_campaign_moderation_events
            where case_id = $1 and event_type in ('SUBMITTED', 'RESUBMITTED')
            order by created_at desc, id desc limit 1`,
          [latest.id],
        );
        const details = snapshot?.details ?? {};
        const previous = {
          name: campaign.name, objective: details.objective ?? "",
          format: details.format ?? "IMAGE", destination: details.destination ?? { type: "INTERNAL", value: campaign.link_url ?? "" },
          audience: details.audience ?? {}, creativeAssets: details.creativeAssets ?? [],
          content: campaign.content, listingId: campaign.listing_id,
          imageUrl: campaign.image_url, ctaLabel: campaign.cta_label,
          sortOrder: campaign.sort_order, startsAt: campaign.starts_at, endsAt: campaign.ends_at,
          placement: campaign.sponsored_placement ?? "HOMEPAGE", country: campaign.sponsored_country,
          city: campaign.sponsored_city, commune: campaign.sponsored_commune,
          neighborhood: campaign.sponsored_neighborhood, category: campaign.sponsored_category,
        };
        const fields = normalizeInput(cleanInput, previous);
        if (imageData && uploadedMedia) {
          const fileName = uploadedMedia.objectKey.split("/").at(-1);
          fields.imageUrl = `/api/campaign-media/${encodeURIComponent(userId)}/${encodeURIComponent(campaignKey)}/${fileName}`;
        } else if (imageData) {
          const stored = await storeDataUrl(tx, imageData, { imagesOnly: true }).catch((error) => { throw badRequest(error.message); });
          fields.imageUrl = `/api/media/${stored.id}`;
        }
        if (fields.listingId) {
          const [listing] = await tx.query("select id, owner_id, status, visibility, expires_at from ika_listings where id = $1", [fields.listingId]);
          if (!listing || listing.owner_id !== userId) throw notFound("Annonce liée introuvable.");
          if (listing.status !== "PUBLISHED" || listing.visibility === "HIDDEN" || (listing.expires_at && new Date(listing.expires_at) <= new Date())) {
            throw badRequest("L'annonce liée doit être publiée, visible et non expirée.");
          }
        }
        assertRenderableFields(fields);
        await tx.query(
          `update ika_campaigns
              set name = $2, content = $3, listing_id = $4, image_url = $5, link_url = $6, cta_label = $7,
                  sort_order = $8, starts_at = $9, ends_at = $10, sponsored_placement = $11,
                  sponsored_country = $12, sponsored_city = $13, sponsored_commune = $14,
                  sponsored_neighborhood = $15, sponsored_category = $16
            where id = $1`,
          [campaign.id, fields.name, fields.content, fields.listingId, fields.imageUrl, fields.linkUrl, fields.ctaLabel,
            fields.sortOrder, fields.startsAt, fields.endsAt, fields.placement, fields.country, fields.city, fields.commune, fields.neighborhood, fields.category],
        );
        const next = await insertCase(tx, campaign.id, userId, Number(latest.revision) + 1, fields, "RESUBMITTED");
        return { campaignId: campaign.id, caseId: next.id, revision: next.revision, status: next.status, campaignStatus: campaign.status === "ACTIVE" ? "PAUSED" : campaign.status };
        });
      } catch (error) {
        if (uploadedMedia) {
          await mediaStorage.remove({ ownerId: userId, campaignId: campaignKey, objectKey: uploadedMedia.objectKey }).catch(() => undefined);
        }
        throw error;
      }
      await notifyUser(userId, { kind: "CAMPAIGN_RESUBMITTED", title: "Campagne resoumise", body: "Votre nouvelle version a été transmise à la modération.", link: advertiserCampaignLink(result.caseId) });
      await notifyStaff(userId, { kind: "CAMPAIGN_REVIEW", title: "Nouvelle version de campagne à examiner", body: str(input?.name, 80), link: staffCampaignLink(result.caseId) });
      return result;
    },

    async appeal(userId, caseId, reason) {
      await activeAccount(userId);
      const why = str(reason, 2000);
      if (why.length < 5) throw badRequest("Le motif du recours doit contenir au moins cinq caractères.");
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.query(
          `select m.*, c.created_by from ika_campaign_moderation_cases m
             join ika_campaigns c on c.id = m.campaign_id
            where m.id = $1 and c.created_by = $2 and c.kind = 'SPONSORED' for update of m`,
          [str(caseId, 80), userId],
        );
        if (!row) throw notFound("Dossier de modération introuvable.");
        if (row.status !== "REJECTED" || row.appeal_submitted_at) throw conflict("Ce dossier ne peut plus recevoir de recours.");
        await tx.query(
          `update ika_campaign_moderation_cases
              set status = 'APPEALED', appeal_submitted_by = $2, appeal_submitted_at = now(), appeal_reason = $3
            where id = $1`,
          [row.id, userId, why],
        );
        await event(tx, row.id, userId, "APPEALED", why);
        return { caseId: row.id, status: "APPEALED" };
      });
      await notifyStaff(userId, { kind: "CAMPAIGN_APPEAL", title: "Recours publicitaire à examiner", body: why.slice(0, 180), link: staffCampaignLink(result.caseId) });
      return result;
    },

    async listForStaff(staffId, { status = null, limit = 50 } = {}) {
      await accounts.requirePermission(staffId, "moderation.review");
      const filter = status == null || status === "" ? null : str(status, 30).toUpperCase();
      if (filter && !CASE_STATUSES.has(filter)) throw badRequest("Filtre de modération invalide.");
      const take = Math.max(1, Math.min(100, Number.parseInt(limit, 10) || 50));
      const rows = await db.query(
        `select m.id as case_id, m.campaign_id, m.revision, m.status, m.submitted_by, m.submitted_at,
                m.reviewer_id, m.review_started_at, m.decision, m.decision_reason, m.appeal_submitted_at,
                m.appeal_reason, m.appeal_reviewer_id, m.appeal_due_at,
                c.name, c.content, c.image_url, c.link_url, c.listing_id, c.sponsored_placement,
                coalesce(p.full_name, u.name) as advertiser_name,
                latest.details as submission_details
           from ika_campaign_moderation_cases m
           join ika_campaigns c on c.id = m.campaign_id
           left join ika_profiles p on p.user_id = m.submitted_by
           left join ika_users u on u.id = m.submitted_by
           left join lateral (
             select e.details from ika_campaign_moderation_events e
              where e.case_id = m.id and e.event_type in ('SUBMITTED', 'RESUBMITTED')
              order by e.created_at desc, e.id desc limit 1
           ) latest on true
          where ($1::text is null or m.status = $1)
          order by case when m.status in ('SUBMITTED', 'IN_REVIEW', 'APPEALED', 'ESCALATED') then 0 else 1 end,
                   m.submitted_at asc, m.id asc
          limit $2`,
        [filter, take],
      );
      return rows;
    },

    async startReview(staffId, caseId, phase = "INITIAL") {
      await accounts.requirePermission(staffId, "moderation.review");
      const stage = str(phase, 20).toUpperCase();
      if (!["INITIAL", "APPEAL"].includes(stage)) throw badRequest("Phase de revue invalide.");
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.query(
          "select * from ika_campaign_moderation_cases where id = $1 for update",
          [str(caseId, 80)],
        );
        if (!row) throw notFound("Dossier de modération introuvable.");
        if (stage === "INITIAL") {
          const [submission] = await tx.query(
            `select c.image_url, e.details
               from ika_campaigns c
               left join lateral (
                 select details from ika_campaign_moderation_events
                  where case_id = $2 and event_type in ('SUBMITTED', 'RESUBMITTED')
                  order by created_at desc, id desc limit 1
               ) e on true
              where c.id = $1`,
            [row.campaign_id, row.id],
          );
          if (String(submission?.details?.format ?? "").toUpperCase() === "VIDEO") {
            const assets = Array.isArray(submission?.details?.creativeAssets) ? submission.details.creativeAssets : [];
            if (!submission?.image_url || !assets.some((url) => typeof url === "string" && /\.(mp4|webm)$/i.test(url))) {
              throw conflict("La campagne vidéo doit contenir son fichier vidéo et son image poster avant le début de la modération.");
            }
          }
          if (row.status === "IN_REVIEW" && row.reviewer_id === staffId) return { caseId: row.id, status: row.status, phase: stage, unchanged: true };
          if (row.status !== "SUBMITTED") throw conflict("Ce dossier n'est pas en attente d'une première revue.");
          await tx.query(
            `update ika_campaign_moderation_cases set status = 'IN_REVIEW', reviewer_id = $2, review_started_at = now()
              where id = $1`,
            [row.id, staffId],
          );
        } else {
          if (!["APPEALED", "ESCALATED"].includes(row.status)) throw conflict("Ce dossier ne comporte pas de recours en attente.");
          if (row.reviewer_id === staffId) throw forbidden("Le recours doit être examiné par un modérateur différent.");
          if (row.appeal_reviewer_id === staffId) return { caseId: row.id, status: row.status, phase: stage, unchanged: true };
          if (row.appeal_reviewer_id && row.appeal_reviewer_id !== staffId) throw conflict("Un autre modérateur a déjà pris ce recours.");
          await tx.query("update ika_campaign_moderation_cases set appeal_reviewer_id = $2 where id = $1", [row.id, staffId]);
        }
        await event(tx, row.id, staffId, "REVIEW_STARTED", "", { phase: stage });
        return { caseId: row.id, status: stage === "INITIAL" ? "IN_REVIEW" : row.status, phase: stage };
      });
      return result;
    },

    async decide(staffId, caseId, { action, reason = "" } = {}) {
      await accounts.requirePermission(staffId, "moderation.review");
      const decision = str(action, 30).toUpperCase();
      if (!["APPROVED", "REJECTED", "CHANGES_REQUESTED"].includes(decision)) throw badRequest("Décision de modération inconnue.");
      const why = str(reason, 2000);
      if (decision !== "APPROVED" && why.length < 5) throw badRequest("Un motif détaillé est obligatoire pour ce refus ou cette demande de corrections.");
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.query("select * from ika_campaign_moderation_cases where id = $1 for update", [str(caseId, 80)]);
        if (!row) throw notFound("Dossier de modération introuvable.");
        if (row.status !== "IN_REVIEW" || row.reviewer_id !== staffId) throw conflict("Vous devez prendre ce dossier en revue avant de décider.");
        await tx.query(
          `update ika_campaign_moderation_cases
              set status = $2, decision = $2, decision_reason = $3, decided_at = now()
            where id = $1`,
          [row.id, decision, why],
        );
        await event(tx, row.id, staffId, decision, why);
        const [campaign] = await tx.query("select created_by, name from ika_campaigns where id = $1", [row.campaign_id]);
        const resumed = decision === "APPROVED" ? await resumeAfterModeration(tx, row.campaign_id) : false;
        const resumeState = decision === "APPROVED" ? await resumeNotificationState(tx, row.campaign_id) : null;
        return { caseId: row.id, campaignId: row.campaign_id, status: decision, advertiserId: campaign?.created_by, name: campaign?.name, resumed, resumeState };
      });
      if (result.advertiserId) {
        await notifyUser(result.advertiserId, {
          kind: "CAMPAIGN_DECISION",
          title: decision === "APPROVED" ? "Campagne approuvée" : decision === "REJECTED" ? "Campagne refusée" : "Corrections demandées",
          body: decision === "APPROVED" ? approvalNotice(result) : why,
          link: advertiserCampaignLink(result.caseId),
        });
      }
      return { caseId: result.caseId, campaignId: result.campaignId, status: result.status, resumed: result.resumed };
    },

    async decideAppeal(staffId, caseId, { action, reason = "" } = {}) {
      await accounts.requirePermission(staffId, "moderation.review");
      const decision = str(action, 30).toUpperCase();
      if (!["ACCEPTED", "REJECTED", "CHANGES_REQUESTED"].includes(decision)) throw badRequest("Décision de recours inconnue.");
      const why = str(reason, 2000);
      if (why.length < 5) throw badRequest("Un motif détaillé est obligatoire pour la décision du recours.");
      const result = await db.transaction(async (tx) => {
        const [row] = await tx.query("select * from ika_campaign_moderation_cases where id = $1 for update", [str(caseId, 80)]);
        if (!row) throw notFound("Dossier de modération introuvable.");
        if (!["APPEALED", "ESCALATED"].includes(row.status)) throw conflict("Ce recours n'est plus en attente.");
        if (row.reviewer_id === staffId) throw forbidden("Le recours doit être décidé par un modérateur différent.");
        if (row.appeal_reviewer_id !== staffId) throw conflict("Vous devez prendre ce recours en revue avant de décider.");
        const next = decision === "ACCEPTED" ? "APPEAL_ACCEPTED" : decision === "REJECTED" ? "APPEAL_REJECTED" : "APPEAL_CHANGES_REQUESTED";
        await tx.query(
          `update ika_campaign_moderation_cases
              set status = $2, appeal_reviewer_id = $3, appeal_decision = $4, appeal_decided_at = now(), appeal_decision_reason = $5
            where id = $1`,
          [row.id, next, staffId, decision, why],
        );
        await event(tx, row.id, staffId, next, why);
        const [campaign] = await tx.query("select created_by from ika_campaigns where id = $1", [row.campaign_id]);
        const resumed = decision === "ACCEPTED" ? await resumeAfterModeration(tx, row.campaign_id) : false;
        const resumeState = decision === "ACCEPTED" ? await resumeNotificationState(tx, row.campaign_id) : null;
        return { caseId: row.id, status: next, advertiserId: campaign?.created_by, resumed, resumeState };
      });
      if (result.advertiserId) {
        await notifyUser(result.advertiserId, {
          kind: "CAMPAIGN_APPEAL_DECISION",
          title: "Décision sur votre recours",
          body: decision === "ACCEPTED" ? approvalNotice(result).replace("Votre campagne", "Votre recours a été accepté : votre campagne") : why,
          link: advertiserCampaignLink(result.caseId),
        });
      }
      return { caseId: result.caseId, status: result.status, resumed: result.resumed };
    },

    async escalateOverdueAppeals() {
      const result = await db.transaction(async (tx) => {
        const overdue = await tx.query(
          `select id, campaign_id from ika_campaign_moderation_cases
            where status = 'APPEALED' and appeal_due_at is not null and appeal_due_at <= now()
            order by appeal_due_at, id limit 100 for update skip locked`,
        );
        for (const row of overdue) {
          await tx.query("update ika_campaign_moderation_cases set status = 'ESCALATED', escalated_at = now() where id = $1 and status = 'APPEALED'", [row.id]);
          await event(tx, row.id, null, "ESCALATED", "Délai cible de 48 heures dépassé.");
        }
        return overdue;
      });
      if (result.length && notify) {
        const admins = await db.query("select user_id from ika_profiles where staff_role = 'SUPERADMIN' and account_status = 'ACTIVE'");
        await Promise.all(admins.flatMap((admin) => result.map((caseRow) => notify(admin.user_id, {
          kind: "CAMPAIGN_APPEAL_ESCALATED",
          title: "Recours publicitaire en retard",
          body: "Un recours dépasse le délai cible de 48 heures.",
          link: staffCampaignLink(caseRow.id),
        }).catch(() => undefined))));
      }
      return result.length;
    },
  };
}
