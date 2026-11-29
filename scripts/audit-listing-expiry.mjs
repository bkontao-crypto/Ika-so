// Audit en lecture seule des dates des annonces existantes. Aucune donnée n'est modifiée.
// Usage : DATABASE_URL=… npm run audit:listing-expiry
if (!process.env.DATABASE_URL) {
  console.error("[audit-expiration] DATABASE_URL est obligatoire.");
  process.exit(2);
}

const { createDb } = await import("../server/db.js");
const db = createDb(process.env.DATABASE_URL);
try {
  const rows = await db.transaction(async (tx) => {
    await tx.query("SET TRANSACTION READ ONLY");
    return tx.query(
      `select status,
              count(*)::int as total,
              count(*) filter (where expires_at is null)::int as without_expiry,
              count(*) filter (where expires_at <= now())::int as expiry_passed,
              count(*) filter (where expires_at > now())::int as expiry_future,
              count(*) filter (where starts_at is not null and starts_at > now())::int as start_future,
              count(*) filter (where status = 'PUBLISHED' and expires_at <= now())::int as published_already_due,
              count(*) filter (where status = 'SCHEDULED' and starts_at <= now())::int as scheduled_start_due
         from ika_listings
        group by status
        order by status`,
    );
  });
  console.log("AUDIT DES DATES D'ANNONCES — LECTURE SEULE");
  console.log("Statut | Total | Sans échéance | Échéance passée | Échéance future | Début futur | Publiées déjà échues | Programmées à démarrer");
  for (const r of rows) {
    console.log([
      r.status, r.total, r.without_expiry, r.expiry_passed, r.expiry_future,
      r.start_future, r.published_already_due, r.scheduled_start_due,
    ].join(" | "));
  }
  console.log("[audit-expiration] Terminé : aucune ligne modifiée.");
} catch (error) {
  console.error("[audit-expiration] Échec :", error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
