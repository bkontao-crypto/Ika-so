// Crédits de publication payés (Phase 3B). Un crédit est créé par l'activateur PUBLICATION (ou SUBSCRIPTIONS, avec annonces incluses) quand une commande est payée (webhook signé),
// puis consommé par la création d'une annonce qui dépasse le quota gratuit (listings.create), dans la même transaction que l'annonce.
// Monétisation coupée (général, module ou catégorie) : aucun crédit n'est utilisé, le plafond gratuit s'applique comme avant.
// Exception décidée par le propriétaire (29 nov. 2026) : un abonnement Premium actif ouvre la publication même si le module PUBLICATION (ou la catégorie du compte) est fermé ;
// la coupure générale de la monétisation reste prioritaire.

// Un crédit venu d'un abonnement n'est utilisable que tant que cet abonnement court (annonces « pendant toute la durée achetée »).
// Rien n'est supprimé : le crédit non utilisé cesse seulement de compter. Les crédits des formules de publication n'expirent pas.
const USABLE = `not exists (select 1 from ika_commercial_orders o where o.id = c.order_id and o.module_code = 'SUBSCRIPTIONS' and o.expires_at <= now())`;

export function createPublicationCredits({ db, monetization }) {
  // `monetization` peut être fourni tardivement (fonction) : le service est créé avant le Monetization Manager dans createServices.
  const manager = typeof monetization === "function" ? monetization : () => monetization;

  return {
    /**
     * La publication payante est-elle autorisée pour ce compte ? Oui si le module PUBLICATION l'est, ou si la monétisation est allumée
     * en général et que le compte a un abonnement Premium en cours. Toute erreur = fermé.
     */
    async open(userId) {
      try {
        const m = manager();
        if ((await m?.moduleOpen(userId, "PUBLICATION")) === true) return true;
        if ((await m?.config())?.enabled !== true) return false; // coupure générale : rien ne passe
        const rows = await db.query("select 1 from ika_profiles where user_id = $1 and premium_until > now()", [userId]);
        return rows.length > 0;
      } catch {
        return false;
      }
    },

    /**
     * Annonces actives couvertes par un crédit dont la période payée n'est pas terminée : elles ne comptent pas dans le quota gratuit.
     * Une annonce prolongée au-delà de sa période payée revient dans le quota gratuit (sinon un seul paiement vaudrait pour toujours).
     */
    async usedActive(q, userId) {
      const [row] = await q.query(
        `select count(*)::int as n from ika_publication_credits c join ika_listings l on l.id = c.listing_id
          where c.user_id = $1 and l.status in ('PENDING', 'PUBLISHED') and (c.period_ends_at is null or c.period_ends_at > now())`,
        [userId],
      );
      return Number(row?.n ?? 0);
    },

    async hasFree(q, userId) {
      const rows = await q.query(
        `select 1 from ika_publication_credits c where c.user_id = $1 and c.listing_id is null and c.used_at is null and ${USABLE} limit 1`,
        [userId],
      );
      return rows.length > 0;
    },

    /**
     * Dans la transaction de création de l'annonce : verrouille un crédit libre et le lie à l'annonce. La période payée ne commence
     * qu'au début effectif de la publication (modération) : l'attente de validation ne la raccourcit pas. null = plus de crédit libre.
     */
    async consume(tx, userId, listingId) {
      const [credit] = await tx.query(
        `select c.id, c.duration_days from ika_publication_credits c
          where c.user_id = $1 and c.listing_id is null and c.used_at is null and ${USABLE}
          order by c.created_at, c.id limit 1 for update skip locked`,
        [userId],
      );
      if (!credit) return null;
      await tx.query("update ika_publication_credits set listing_id = $2, used_at = now() where id = $1", [credit.id, listingId]);
      return { id: credit.id, durationDays: credit.duration_days };
    },

    /** Solde du compte : crédits libres et utilisés. */
    async balance(userId) {
      const [row] = await db.query(
        `select count(*) filter (where c.listing_id is null and c.used_at is null and ${USABLE})::int as free,
                count(*) filter (where c.used_at is not null)::int as used
           from ika_publication_credits c where c.user_id = $1`,
        [userId],
      );
      return { free: Number(row?.free ?? 0), used: Number(row?.used ?? 0) };
    },
  };
}
