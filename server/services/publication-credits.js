// Crédits de publication payés (Phase 3B). Un crédit est créé par l'activateur PUBLICATION quand une commande est payée (webhook signé),
// puis consommé par la création d'une annonce qui dépasse le quota gratuit (listings.create), dans la même transaction que l'annonce.
// Monétisation coupée (général, module ou catégorie) : aucun crédit n'est utilisé, le plafond gratuit s'applique comme avant.

export function createPublicationCredits({ db, monetization }) {
  // `monetization` peut être fourni tardivement (fonction) : le service est créé avant le Monetization Manager dans createServices.
  const manager = typeof monetization === "function" ? monetization : () => monetization;

  return {
    /** Le module PUBLICATION est-il autorisé pour ce compte ? Toute erreur = fermé. */
    async open(userId) {
      try {
        const decision = await manager()?.check(userId, { module: "PUBLICATION" });
        return decision?.allowed === true;
      } catch {
        return false;
      }
    },

    /** Annonces encore actives qui ont consommé un crédit : elles ne comptent pas dans le quota gratuit. */
    async usedActive(q, userId) {
      const [row] = await q.query(
        `select count(*)::int as n from ika_publication_credits c join ika_listings l on l.id = c.listing_id
          where c.user_id = $1 and l.status in ('PENDING', 'PUBLISHED')`,
        [userId],
      );
      return Number(row?.n ?? 0);
    },

    async hasFree(q, userId) {
      const rows = await q.query(
        "select 1 from ika_publication_credits where user_id = $1 and listing_id is null and used_at is null limit 1",
        [userId],
      );
      return rows.length > 0;
    },

    /**
     * Dans la transaction de création de l'annonce : verrouille un crédit libre, le lie à l'annonce et applique sa durée de publication
     * (la modération conserve une date d'expiration future déjà posée). Renvoie null s'il n'y a plus de crédit libre.
     */
    async consume(tx, userId, listingId) {
      const [credit] = await tx.query(
        `select id, duration_days from ika_publication_credits
          where user_id = $1 and listing_id is null and used_at is null
          order by created_at, id limit 1 for update skip locked`,
        [userId],
      );
      if (!credit) return null;
      await tx.query("update ika_publication_credits set listing_id = $2, used_at = now() where id = $1", [credit.id, listingId]);
      await tx.query("update ika_listings set expires_at = now() + ($2 || ' days')::interval where id = $1", [listingId, String(credit.duration_days)]);
      return { id: credit.id, durationDays: credit.duration_days };
    },

    /** Solde du compte : crédits libres et utilisés. */
    async balance(userId) {
      const [row] = await db.query(
        `select count(*) filter (where listing_id is null and used_at is null)::int as free,
                count(*) filter (where used_at is not null)::int as used
           from ika_publication_credits where user_id = $1`,
        [userId],
      );
      return { free: Number(row?.free ?? 0), used: Number(row?.used ?? 0) };
    },
  };
}
