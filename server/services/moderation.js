import { badRequest, conflict, forbidden, notFound } from "../lib/errors.js";
import { asBadRequest } from "../lib/errors.js";
import {
  assertCanSanction,
  assertDecision,
  assertFeaturedCap,
  assertSanction,
  assertStaffRoleChange,
  STAFF_ROLES,
  canBeFeatured,
} from "../lib/rules.js";
import { LISTING_COLUMNS, iso, isLive, toCard } from "./cards.js";
import { findSimilar } from "./duplicates.js";

export function createModeration(ctx, accounts, engagement, moderationAudit = null) {
  const { db } = ctx;

  async function settingInt(key, fallback, queryer = db) {
    const rows = await queryer.query("select value from ika_settings where key = $1", [key]);
    const n = Number(rows[0]?.value);
    return Number.isInteger(n) && n >= 0 ? n : fallback;
  }

  return {
    async queue(userId) {
      await accounts.requirePermission(userId, "moderation.review");
      const pending = await db.query(
        `select ${LISTING_COLUMNS} from ika_listings where status = 'PENDING' order by created_at asc`,
      );
      const reports = await db.query(
        `select r.id, r.listing_id, r.reason, r.details, l.title
         from ika_reports r left join ika_listings l on l.id = r.listing_id
         where r.status = 'OPEN' order by r.created_at desc`,
      );
      const online = await db.query(
        `select id, title, neighborhood, featured_until from ika_listings
         where status = 'PUBLISHED' order by featured_until desc nulls last, published_at desc limit 20`,
      );
      const suspended = await db.query("select id, title, moderation_note from ika_listings where status = 'SUSPENDED' order by updated_at desc limit 50");
      const journal = await db.query(
        "select action, note, created_at, listing_id from ika_audit order by created_at desc limit 12",
      );
      const stats = await db.query(
        `select
           (select count(*)::int from ika_listings where status = 'PUBLISHED') as published,
           (select count(*)::int from ika_listings where status = 'PENDING') as pending,
           (select count(*)::int from ika_reports where status = 'OPEN') as open_reports,
           (select count(*)::int from ika_listings where created_at > now() - interval '7 days') as new_7d,
           (select count(*)::int from ika_contact_events where created_at > now() - interval '7 days') as contacts_7d,
           (select count(*)::int from ika_contact_events where created_at > now() - interval '14 days'
              and created_at <= now() - interval '7 days') as contacts_prev_7d`,
      );
      const s = stats[0];
      return {
        pending: await Promise.all(
          pending.map(async (row) => {
            const card = toCard(row, { revealPhone: true });
            card.similarIds = await findSimilar(db, card, { excludeId: card.id });
            return card;
          }),
        ),
        reports: reports.map((r) => ({
          id: r.id,
          listingId: r.listing_id,
          reason: r.reason,
          details: r.details ?? "",
          title: r.title ?? "Annonce retirée",
        })),
        publishedCount: Number(s.published),
        stats: {
          published: Number(s.published),
          pending: Number(s.pending),
          openReports: Number(s.open_reports),
          newListings7d: Number(s.new_7d),
          contacts7d: Number(s.contacts_7d),
          contactsPrev7d: Number(s.contacts_prev_7d),
        },
        suspended: suspended.map((row) => ({ id: row.id, title: row.title, moderationNote: row.moderation_note ?? "" })),
        online: online.map((row) => ({
          id: row.id,
          title: row.title,
          neighborhood: row.neighborhood,
          featured: isLive(row.featured_until),
        })),
        journal: journal.map((row) => ({
          action: row.action,
          note: row.note ?? "",
          listingId: row.listing_id ?? "",
          createdAt: iso(row.created_at),
        })),
      };
    },

    async decide(userId, id, action, reason) {
      await accounts.requirePermission(userId, "moderation.review");
      asBadRequest(() => assertDecision(action, reason));
      const step = {
        CORRECTION: { from: "PENDING", to: "CORRECTION", kind: "LISTING_CORRECTION", title: "Corrections demandées" },
        SUSPEND: { from: "PUBLISHED", to: "SUSPENDED", kind: "LISTING_SUSPENDED", title: "Annonce suspendue" },
        REACTIVATE: { from: "SUSPENDED", to: "PUBLISHED", kind: "LISTING_APPROVED", title: "Annonce remise en ligne" },
      }[action];
      if (step) {
        const note = step.to === "PUBLISHED" ? null : reason;
        await db.transaction(async (tx) => {
          const rows = await tx.query(
            `update ika_listings set status = $2, moderation_note = $3, updated_at = now(),
               featured_until = case when $2 = 'PUBLISHED' then featured_until end
             where id = $1 and status = $4 returning id`,
            [id, step.to, note, step.from],
          );
          if (!rows[0]) throw conflict("Annonce déjà traitée.");
          await tx.query(
            "insert into ika_listing_events (listing_id, actor_id, actor_kind, action, old_value, new_value) values ($1,$2,'STAFF',$3,$4,$5)",
            [id, userId, action, step.from, step.to],
          );
          await accounts.audit(userId, action, id, reason, tx);
          await moderationAudit?.log(userId, { action: `listing_${action.toLowerCase()}`, targetType: "listing", targetId: id, details: { reason, status: step.to } }, tx);
        });
        const [owner] = await db.query("select owner_id, title from ika_listings where id = $1", [id]);
        await engagement.notify(owner.owner_id, { kind: step.kind, title: `${step.title} : ${owner.title}`, body: note ?? "", link: "#/mes-annonces" });
        return { ok: true };
      }
      if (action === "APPROVE") {
        // Publication et point d'historique de prix dans une seule instruction : l'un ne va pas sans l'autre.
        // Un point n'est ajouté que si le prix a changé depuis le dernier point.
        // Durée de publication : si le propriétaire a choisi une date de début future, l'annonce est « Programmée » (invisible jusqu'à cette date) ;
        // sa date de fin est conservée si elle est future, sinon (aucune date choisie, ou date passée) 45 jours après le début effectif (règle d'origine).
        // Annonce payée par un crédit : à la PREMIÈRE validation, la période payée part du début effectif et borne la date de fin (une date
        // plus courte choisie par le propriétaire est gardée) ; aux validations suivantes, elle n'est jamais relancée.
        const updated = await db.transaction(async (tx) => {
          const result = await tx.query(
          `with paid as (
             select c.id, c.period_ends_at, c.period_ends_at is null as first,
                    greatest(l.starts_at, now()) + (c.duration_days * interval '1 day') as new_end
               from ika_publication_credits c join ika_listings l on l.id = c.listing_id where l.id = $1 and l.status = 'PENDING'
           ), upd as (
             update ika_listings
             set status = case when starts_at is not null and starts_at > now() then 'SCHEDULED' else 'PUBLISHED' end,
                 published_at = case when starts_at is not null and starts_at > now() then null else now() end,
                 updated_at = now(), moderation_note = null,
                 expires_at = case
                   when (select first from paid) then
                     case when expires_at > greatest(starts_at, now()) and expires_at < (select new_end from paid) then expires_at
                          else (select new_end from paid) end
                   when expires_at is not null and expires_at > now() then expires_at
                   when (select period_ends_at from paid) > greatest(starts_at, now()) then (select period_ends_at from paid)
                   else greatest(starts_at, now()) + interval '45 days' end
             where id = $1 and status = 'PENDING' returning id, price, status
           ), period as (
             update ika_publication_credits c set period_ends_at = paid.new_end from paid, upd
              where c.id = paid.id and paid.first returning 1
           ), point as (
             insert into ika_listing_price_history (id, listing_id, price)
             select 'pr-' || gen_random_uuid()::text, upd.id, upd.price from upd
             where upd.price is distinct from (
               select h.price from ika_listing_price_history h where h.listing_id = upd.id
               order by h.recorded_at desc, h.id desc limit 1)
             returning 1
           )
           select id, status from upd`,
          [id],
          );
          if (!result[0]) throw conflict("Annonce déjà traitée.");
          await tx.query(
            "insert into ika_listing_events (listing_id, actor_id, actor_kind, action, old_value, new_value) values ($1,$2,'STAFF','APPROVE','PENDING',$3)",
            [id, userId, result[0].status],
          );
          await accounts.audit(userId, "APPROVE", id, result[0].status === "SCHEDULED" ? "programmée" : "", tx);
          await moderationAudit?.log(userId, { action: "listing_approve", targetType: "listing", targetId: id, details: { reason, status: result[0].status } }, tx);
          return result;
        });
        if (!updated[0]) throw conflict("Annonce déjà traitée.");
        // Alertes immédiates : annonceur prévenu, puis personnes dont une recherche enregistrée correspond (à la publication effective).
        const owner = await db.query("select owner_id, title from ika_listings where id = $1", [id]);
        if (updated[0].status === "SCHEDULED") {
          await engagement.notify(owner[0].owner_id, { kind: "LISTING_APPROVED", title: `Annonce validée, publication programmée : ${owner[0].title}`, link: "#/mes-annonces" });
          return { ok: true, alertsSent: 0, scheduled: true };
        }
        await engagement.notify(owner[0].owner_id, { kind: "LISTING_APPROVED", title: `Annonce publiée : ${owner[0].title}`, link: `#/annonce/${id}` });
        const { notified } = await engagement.onPublished(id);
        return { ok: true, alertsSent: notified };
      }
      const updated = await db.transaction(async (tx) => {
        const result = await tx.query(
          `update ika_listings
           set status = 'REJECTED', moderation_note = $2, updated_at = now(), published_at = null
           where id = $1 and status = 'PENDING' returning id`,
          [id, reason],
        );
        if (!result[0]) throw conflict("Annonce déjà traitée.");
        await tx.query(
          "insert into ika_listing_events (listing_id, actor_id, actor_kind, action, old_value, new_value) values ($1,$2,'STAFF','REJECT','PENDING','REJECTED')",
          [id, userId],
        );
        await accounts.audit(userId, "REJECT", id, reason, tx);
        await moderationAudit?.log(userId, { action: "listing_reject", targetType: "listing", targetId: id, details: { reason, status: "REJECTED" } }, tx);
        return result;
      });
      const owner = await db.query("select owner_id, title from ika_listings where id = $1", [id]);
      await engagement.notify(owner[0].owner_id, { kind: "LISTING_REJECTED", title: `Annonce refusée : ${owner[0].title}`, body: reason, link: "#/mes-annonces" });
      return { ok: true };
    },

    async dismissReport(userId, id) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const rows = await tx.query("update ika_reports set status = 'DISMISSED' where id = $1 returning id", [String(id)]);
        if (!rows[0]) throw notFound("Signalement introuvable.");
        await accounts.audit(userId, "DISMISS_REPORT", null, String(id), tx);
        await moderationAudit?.log(userId, { action: "report_dismiss", targetType: "report", targetId: String(id) }, tx);
        return { ok: true };
      });
    },

    async hideComment(userId, id) {
      await accounts.requirePermission(userId, "moderation.review");
      return db.transaction(async (tx) => {
        const rows = await tx.query("update ika_comments set status = 'HIDDEN' where id = $1 returning id, listing_id", [String(id)]);
        if (!rows[0]) throw notFound("Commentaire introuvable.");
        await accounts.audit(userId, "HIDE_COMMENT", rows[0].listing_id, String(id), tx);
        await moderationAudit?.log(userId, { action: "comment_hide", targetType: "comment", targetId: String(id), details: { listingId: rows[0].listing_id } }, tx);
        return { ok: true, listingId: rows[0].listing_id };
      });
    },

    async setFeatured(userId, id, on, { days = 7, tx = null } = {}) {
      const featuredDays = Math.max(1, Math.min(365, Math.floor(Number(days)) || 7));
      await accounts.requirePermission(userId, "contenu.gerer");
      const queryer = tx ?? db;
      const rows = await queryer.query("select status, visibility from ika_listings where id = $1", [id]);
      if (!rows[0]) throw notFound("Annonce introuvable.");
      if (on) {
        if (!canBeFeatured(rows[0].status, rows[0].visibility)) {
          throw badRequest("Seule une annonce publiée et visible peut être mise à la une.");
        }
        const max = await settingInt("featured_max", 6, queryer);
        // Le même verrou et le même client transactionnel sont conservés, y compris lorsqu'un appelant
        // regroupe la mise à la une avec une autre opération métier.
        const apply = async (client) => {
          await client.query("select pg_advisory_xact_lock(727002)");
          const others = await client.query(
            `select count(*)::int as n from (
               select id from ika_listings where featured_until > now() and id <> $1
               union
               select listing_id from ika_payments
               where status = 'PENDING' and created_at > now() - interval '30 minutes' and listing_id <> $1
             ) t`,
            [id],
          );
          asBadRequest(() => assertFeaturedCap(Number(others[0]?.n ?? 0), max));
          await client.query("update ika_listings set featured_until = now() + make_interval(days => $2::int), updated_at = now() where id = $1", [id, featuredDays]);
          await accounts.audit(userId, "FEATURE", id, "", client);
          await moderationAudit?.log(userId, { action: "listing_feature", targetType: "listing", targetId: id, details: { days: featuredDays } }, client);
        };
        if (tx) await apply(tx);
        else await db.transaction(apply);
      } else {
        const apply = async (client) => {
          await client.query("update ika_listings set featured_until = null, updated_at = now() where id = $1", [id]);
          await accounts.audit(userId, "UNFEATURE", id, "", client);
          await moderationAudit?.log(userId, { action: "listing_unfeature", targetType: "listing", targetId: id }, client);
        };
        if (tx) await apply(tx);
        else await db.transaction(apply);
      }
      return { ok: true };
    },

    async listAccounts(userId) {
      // Le répertoire contient des coordonnées personnelles : réservé aux ADMIN/SUPERADMIN.
      // L'accès ADMIN est en plus conditionné à la délégation Owner « users » dans la route.
      await accounts.requireStaff(userId, "ADMIN");
      const rows = await db.query(
        `select user_id, full_name, phone, staff_role, account_status, status_reason
         from ika_profiles order by created_at desc limit 100`,
      );
      return rows.map((row) => ({
        userId: row.user_id,
        fullName: row.full_name || "Sans nom",
        phone: row.phone ?? "",
        staffRole: row.staff_role,
        accountStatus: row.account_status,
        statusReason: row.status_reason ?? "",
      }));
    },

    async setAccountStatus(userId, targetId, status, rawReason, rawUntil = null) {
      const actor = await accounts.requirePermission(userId, "moderation.restrict");
      const reason = String(rawReason ?? "").trim().slice(0, 500);
      if (targetId === userId) throw forbidden("Vous ne pouvez pas modifier votre propre compte.");
      asBadRequest(() => assertSanction(status, reason));
      // Durée déterminée : date de fin future (10 ans au plus). Sans date = jusqu'à levée manuelle (à vie pour un blocage).
      let until = null;
      if (status !== "ACTIVE" && rawUntil) {
        until = new Date(rawUntil);
        if (Number.isNaN(until.getTime()) || until.getTime() <= Date.now() + 60_000) throw badRequest("La date de fin de sanction doit être dans le futur.");
        if (until.getTime() > Date.now() + 3660 * 86_400_000) throw badRequest("Durée maximale : 10 ans. Sans date, la sanction dure jusqu'à sa levée.");
      }
      const target = await db.query("select staff_role from ika_profiles where user_id = $1", [targetId]);
      if (!target[0]) throw notFound("Compte introuvable.");
      try {
        assertCanSanction(actor.staff_role, target[0].staff_role, status);
      } catch (error) {
        throw forbidden(error.message);
      }
      // Sanction, retrait des annonces, fermeture des sessions et trace d'audit : tout ou rien.
      await db.transaction(async (tx) => {
        await tx.query(
          "update ika_profiles set account_status = $2, status_reason = $3, status_until = $4 where user_id = $1",
          [targetId, status, status === "ACTIVE" ? null : reason, status === "ACTIVE" ? null : until],
        );
        if (status !== "ACTIVE") {
          // Geler immédiatement les campagnes payées encore en diffusion.
          // Les pauses manuelles et les révisions conservent leur motif initial.
          await tx.query(
            `with paused as (
               update ika_campaigns c
                  set status = 'PAUSED',
                      pause_started_at = coalesce(c.pause_started_at, clock_timestamp()),
                      pause_reason = 'ACCOUNT_RESTRICTED'
                where c.created_by = $1 and c.kind = 'SPONSORED'
                  and c.status = 'ACTIVE' and c.sponsorship_order_id is not null
                  and c.ends_at > clock_timestamp()
                  and exists (
                    select 1 from ika_commercial_orders o
                     where o.id = c.sponsorship_order_id and o.status in ('PAID', 'ACTIVATED')
                  )
                returning c.id
             )
             insert into ika_campaign_automation_events (id, campaign_id, event, note)
             select 'cpa_' || gen_random_uuid()::text, id, 'PAUSED_ACCOUNT_RESTRICTED',
                    'Pause automatique : compte annonceur restreint ou banni. La durée payée est gelée jusqu’à la levée de la sanction.'
               from paused`,
            [targetId],
          );
        }
        if (status === "BANNED") {
          // Annonces retirées : masquées, plus à la une, visibilité d'origine mémorisée ; sessions fermées.
          await tx.query(
            `update ika_listings
             set visibility_before_ban = visibility, visibility = 'HIDDEN', featured_until = null, updated_at = now()
             where owner_id = $1 and visibility <> 'HIDDEN' and visibility_before_ban is null`,
            [targetId],
          );
          await tx.query("delete from ika_sessions where user_id = $1", [targetId]);
        } else {
          await tx.query(
            `update ika_listings
             set visibility = coalesce(visibility_before_ban, 'NORMAL'), visibility_before_ban = null, updated_at = now()
             where owner_id = $1 and visibility_before_ban is not null`,
            [targetId],
          );
        }
        if (status === "ACTIVE") {
          // Si l'annonce liée est encore cachée/expirée, elle garde la campagne en pause.
          // Le temps payé reste gelé jusqu'à sa remise en état.
          await tx.query(
            `with blocked as (
               update ika_campaigns c
                  set pause_reason = case
                    when exists (
                      select 1 from ika_listings l
                       where l.id = c.listing_id
                         and (l.status = 'EXPIRED' or (l.expires_at is not null and l.expires_at <= clock_timestamp()))
                    ) then 'LISTING_EXPIRED'
                    else 'LISTING_REVIEW'
                  end
                where c.created_by = $1 and c.kind = 'SPONSORED'
                  and c.status = 'PAUSED' and c.pause_reason = 'ACCOUNT_RESTRICTED'
                  and c.listing_id is not null
                  and not exists (
                    select 1 from ika_listings l
                     where l.id = c.listing_id and l.status = 'PUBLISHED'
                       and l.visibility <> 'HIDDEN'
                       and (l.expires_at is null or l.expires_at > clock_timestamp())
                  )
                returning c.id, c.pause_reason
             )
             insert into ika_campaign_automation_events (id, campaign_id, event, note)
             select 'cpa_' || gen_random_uuid()::text, id,
                    case when pause_reason = 'LISTING_EXPIRED' then 'PAUSED_LISTING_EXPIRED' else 'PAUSED_LISTING_REVIEW' end,
                    'La sanction du compte est levée, mais l’annonce liée n’est pas publiable. La campagne reste en pause et sa durée payée demeure gelée.'
               from blocked`,
            [targetId],
          );
          // Reprendre uniquement les campagnes dont la seule cause de pause était la sanction.
          await tx.query(
            `with resumed as (
               update ika_campaigns c
                  set status = 'ACTIVE',
                      ends_at = c.ends_at + (resume.resumed_at - c.pause_started_at),
                      paused_duration_ms = c.paused_duration_ms +
                        greatest(0, floor(extract(epoch from (resume.resumed_at - c.pause_started_at)) * 1000)::bigint),
                      pause_started_at = null,
                      pause_reason = 'MANUAL'
                 from (select clock_timestamp() as resumed_at) resume
                where c.created_by = $1 and c.kind = 'SPONSORED'
                  and c.status = 'PAUSED' and c.pause_reason = 'ACCOUNT_RESTRICTED'
                  and c.sponsorship_order_id is not null and c.pause_started_at is not null
                  and c.ends_at > c.pause_started_at
                  and exists (
                    select 1 from ika_commercial_orders o
                     where o.id = c.sponsorship_order_id and o.status in ('PAID', 'ACTIVATED')
                  )
                  and (
                    c.listing_id is null or exists (
                      select 1 from ika_listings l
                       where l.id = c.listing_id and l.status = 'PUBLISHED'
                         and l.visibility <> 'HIDDEN'
                         and (l.expires_at is null or l.expires_at > resume.resumed_at)
                    )
                  )
                returning c.id
             )
             insert into ika_campaign_automation_events (id, campaign_id, event, note)
             select 'cpa_' || gen_random_uuid()::text, id, 'RESUMED_ACCOUNT_RESTORED',
                    'Reprise automatique après levée de la sanction ; la durée payée a été prolongée de toute la période de suspension.'
               from resumed`,
            [targetId],
          );
        }
        await accounts.audit(userId, "SANCTION", null, `${status} ${targetId} ${reason}${until ? ` jusqu'au ${until.toISOString().slice(0, 10)}` : status === "ACTIVE" ? "" : " (sans date de fin)"}`, tx);
        await moderationAudit?.log(userId, { action: "account_status", targetType: "user", targetId, details: { status, reason, until: until?.toISOString() ?? null } }, tx);
      });
      return { ok: true };
    },

    async setStaffRole(userId, targetId, role) {
      await accounts.requireStaff(userId, "SUPERADMIN"); // refus rapide ; revérifié sous verrou ci-dessous
      if (!["USER", ...STAFF_ROLES].includes(role)) throw badRequest("Rôle inconnu.");
      if (targetId === userId) throw forbidden("Vous ne pouvez pas modifier votre propre rôle.");
      await db.transaction(async (tx) => {
        // Les changements de rôle sont sérialisés : deux SUPERADMIN qui se rétrogradent en même temps
        // sont traités l'un après l'autre, et le second voit que ses droits ont déjà disparu.
        await tx.query("select pg_advisory_xact_lock(727003)");
        const actor = (await tx.query("select staff_role, account_status, superadmin_slot from ika_profiles where user_id = $1", [userId]))[0];
        if (!actor || actor.staff_role !== "SUPERADMIN" || actor.account_status !== "ACTIVE" || !["PRINCIPAL", "SECONDARY"].includes(actor.superadmin_slot)) throw forbidden("Réservé au super administrateur titulaire d’un emplacement.");
        try {
          assertStaffRoleChange(actor.staff_role, role);
        } catch (error) {
          throw badRequest(error.message);
        }
        // Protection du dernier titulaire actif d’un emplacement : un Superadmin historique sans slot ne compte pas.
        if (role !== "SUPERADMIN") {
          const target = (await tx.query("select staff_role, superadmin_slot from ika_profiles where user_id = $1", [targetId]))[0];
          if (target?.staff_role === "SUPERADMIN") {
            const others = await tx.query(
              "select count(*)::int as n from ika_profiles where staff_role = 'SUPERADMIN' and account_status = 'ACTIVE' and superadmin_slot in ('PRINCIPAL', 'SECONDARY') and user_id <> $1",
              [targetId]
            );
            if (target.superadmin_slot && Number(others[0]?.n ?? 0) === 0) throw forbidden("Impossible de rétrograder le dernier titulaire d’un emplacement Superadmin actif.");
          }
        }
        // Deux emplacements Superadmin exactement (principal, secondaire), jamais de troisième ; l'emplacement suit le rôle.
        let slot = null;
        if (role === "SUPERADMIN") {
          const taken = await tx.query("select user_id, superadmin_slot from ika_profiles where staff_role = 'SUPERADMIN'");
          const mine = taken.find((r) => r.user_id === targetId);
          if (!mine && taken.length >= 2) throw forbidden("Les deux emplacements de super administrateur sont déjà occupés.");
          const used = new Set(taken.map((r) => r.superadmin_slot));
          slot = mine?.superadmin_slot ?? ["PRINCIPAL", "SECONDARY"].find((x) => !used.has(x)) ?? null;
          if (!slot) throw forbidden("Aucun emplacement Superadmin libre : le compte ne peut pas recevoir ces privilèges.");
        }
        const updated = await tx.query(
          "update ika_profiles set staff_role = $2, superadmin_slot = $3 where user_id = $1 returning user_id",
          [targetId, role, slot],
        );
        if (!updated[0]) throw notFound("Compte introuvable.");
        // Garde-fou final : il doit toujours rester au moins un SUPERADMIN actif.
        const left = await tx.query("select count(*)::int as n from ika_profiles where staff_role = 'SUPERADMIN' and account_status = 'ACTIVE' and superadmin_slot in ('PRINCIPAL', 'SECONDARY')");
        if (Number(left[0]?.n ?? 0) < 1) throw badRequest("Il doit rester au moins un titulaire actif d’un emplacement Superadmin.");
        await accounts.audit(userId, "STAFF_ROLE", null, `${role} ${targetId}`, tx);
        await moderationAudit?.log(userId, { action: "account_role", targetType: "user", targetId, details: { role } }, tx);
      });
      return { ok: true };
    },
  };
}
