/**
 * Durées de conservation PAR DÉFAUT (décision prise pour le propriétaire le 03/11/2026, révisable ; à faire valider par un juriste malien).
 * Commande manuelle : simulation par défaut, suppression avec --apply --confirm=PURGER.
 * Purge automatique (décision du propriétaire, 14/12/2026) : COUPÉE par défaut, activée seulement par RETENTION_AUTO=PURGER ;
 * elle ne touche jamais aux annonces (« aucune suppression définitive »), qui restent à la commande manuelle.
 * Jamais supprimés ici : factures et paiements (obligation comptable, 10 ans proposés), liste noire, journal des demandes de droits,
 * annonces vendues ou louées (elles nourrissent l'« expérience » du profil), comptes.
 */
export const RETENTION = {
  otpDays: 7,               // codes SMS : inutiles après quelques jours
  sessionGraceDays: 7,      // sessions expirées
  proofFileDays: 90,        // pièces justificatives : effacées 90 jours après la décision (le badge reste, la note de contrôle aussi)
  applicationDocumentYears: 1, // pièces jointes aux demandes annonceur : un an après la décision, renouvelable par le titulaire (échéance dans documents_expire_at)
  notificationReadDays: 180,
  notificationAnyDays: 365,
  threadMonths: 24,         // conversations sans message depuis 24 mois
  visitMonths: 24,
  closedListingMonths: 12,  // annonces refusées, expirées ou archivées depuis 12 mois (sans paiement)
  loginHistoryMonths: 13,   // historique de connexion (centre Utilisateurs)
  auditMonths: 36,          // journal d'actions de l'équipe
  inactiveAccountMonths: 24 // SIGNALÉ seulement : jamais supprimé automatiquement
};

export const RETENTION_CONFIRM_WORD = "PURGER";

const rules = (r = RETENTION) => [
  { key: "otp", label: `Codes SMS de plus de ${r.otpDays} jours`,
    from: "ika_otp", where: `created_at < now() - interval '${r.otpDays} days'` },
  { key: "sessions", label: `Sessions expirées depuis plus de ${r.sessionGraceDays} jours`,
    from: "ika_sessions", where: `expires_at < now() - interval '${r.sessionGraceDays} days'` },
  { key: "login_history", label: `Historique de connexion de plus de ${r.loginHistoryMonths} mois`,
    from: "ika_login_history", where: `created_at < now() - interval '${r.loginHistoryMonths} months'` },
  { key: "notifications", label: `Notifications lues depuis ${r.notificationReadDays} jours, ou de plus de ${r.notificationAnyDays} jours`,
    from: "ika_notifications", where: `(read_at is not null and read_at < now() - interval '${r.notificationReadDays} days') or created_at < now() - interval '${r.notificationAnyDays} days'` },
  { key: "threads", label: `Conversations sans message depuis ${r.threadMonths} mois (messages inclus)`,
    from: "ika_threads", where: `last_message_at < now() - interval '${r.threadMonths} months'` },
  { key: "visits", label: `Demandes de visite closes depuis ${r.visitMonths} mois`,
    from: "ika_visit_requests", where: `status <> 'PENDING' and created_at < now() - interval '${r.visitMonths} months'` },
  { key: "listings", label: `Annonces refusées, expirées ou archivées depuis ${r.closedListingMonths} mois, sans paiement`,
    from: "ika_listings l", where: `l.status in ('REJECTED','EXPIRED','ARCHIVED') and l.updated_at < now() - interval '${r.closedListingMonths} months' and not exists (select 1 from ika_payments p where p.listing_id = l.id)` },
  { key: "audit", label: `Journal d'actions de l'équipe de plus de ${r.auditMonths} mois`,
    from: "ika_audit", where: `created_at < now() - interval '${r.auditMonths} months'` },
];

const expiredApplicationDocs = `from ika_advertiser_applications where documents_expire_at < now() and documents <> '[]'::jsonb`;
const proofFiles = (r) => `from stored_files f join ika_proofs p on p.file_id = f.id where p.status <> 'PENDING' and p.reviewed_at < now() - interval '${r.proofFileDays} days'`;

/** Simulation : combien de lignes seraient concernées. Ne modifie rien. */
export async function planRetention(db, r = RETENTION) {
  const out = [];
  for (const rule of rules(r)) {
    const n = (await db.query(`select count(*)::int as n from ${rule.from} where ${rule.where}`))[0].n;
    out.push({ key: rule.key, label: rule.label, count: n });
  }
  const files = (await db.query(`select count(*)::int as n ${proofFiles(r)}`))[0].n;
  out.push({ key: "proof_files", label: `Pièces justificatives décidées depuis plus de ${r.proofFileDays} jours (fichier effacé, décision conservée)`, count: files });
  const appDocs = (await db.query(`select count(*)::int as n ${expiredApplicationDocs}`))[0].n;
  out.push({ key: "application_documents", label: "Demandes annonceur dont les pièces jointes ont dépassé leur échéance d'un an non renouvelée (fichiers effacés, décision conservée)", count: appDocs });
  const inactive = (await db.query(
    `select count(*)::int as n from ika_users u join ika_profiles p on p.user_id = u.id
     where u.deleted_at is null and p.staff_role = 'USER'
       and coalesce((select max(s.created_at) from ika_sessions s where s.user_id = u.id), u.created_at) < now() - interval '${r.inactiveAccountMonths} months'
       and not exists (select 1 from ika_listings l where l.owner_id = u.id and l.status = 'PUBLISHED')
       and not exists (select 1 from ika_payments y where y.user_id = u.id)`))[0].n;
  out.push({ key: "inactive_accounts", label: `Comptes sans connexion depuis ${r.inactiveAccountMonths} mois, sans annonce en ligne ni paiement (SIGNALÉS seulement, jamais supprimés ici)`, count: inactive, reportOnly: true });
  return out;
}

/** Suppression réelle, dans une seule transaction, avec trace dans le journal. */
export async function applyRetention(db, { actor = "cli", r = RETENTION, except = [], fileStorage = null } = {}) {
  return db.transaction(async (tx) => {
    // Un fichier Supabase n'est retiré de sa référence SQL qu'après suppression confirmée.
    // Si le stockage est indisponible, la référence reste présente et la purge pourra être rejouée.
    const removeStoredFile = async (id) => {
      const rows = await tx.query("select storage_key from stored_files where id = $1::uuid", [id]);
      if (!rows[0]) return true;
      const key = String(rows[0].storage_key ?? "");
      if (key.startsWith("supabase:")) {
        const match = /^supabase:([a-z0-9_-]+)\/(.+)$/.exec(key);
        if (!match || !fileStorage) return false;
        try { await fileStorage.remove({ bucket: match[1], objectKey: match[2] }); }
        catch { return false; }
      }
      await tx.query("delete from stored_files where id = $1::uuid", [id]);
      return true;
    };
    const done = [];
    // Les fichiers des pièces d'abord (la référence passe à NULL), puis les anciennes copies d'origine.
    const files = await tx.query(`select f.id::text as id ${proofFiles(r)}`);
    let proofFilesRemoved = 0, proofFilesPending = 0;
    for (const f of files) {
      if (await removeStoredFile(f.id)) proofFilesRemoved += 1;
      else proofFilesPending += 1;
    }
    await tx.query(`update ika_proofs set legacy_file_data = null where status <> 'PENDING' and reviewed_at < now() - interval '${r.proofFileDays} days' and legacy_file_data is not null`);
    done.push({ key: "proof_files", count: proofFilesRemoved, pending: proofFilesPending });
    const appRows = await tx.query(`select id, documents ${expiredApplicationDocs} for update`);
    let appFiles = 0, appFilesPending = 0;
    for (const a of appRows) {
      const retained = [];
      for (const d of Array.isArray(a.documents) ? a.documents : []) {
        if (!d?.fileId) continue;
        if (await removeStoredFile(d.fileId)) appFiles += 1;
        else { retained.push(d); appFilesPending += 1; }
      }
      await tx.query(
        "update ika_advertiser_applications set documents = $2::jsonb, documents_expire_at = case when $3::int = 0 then null else documents_expire_at end, updated_at = now() where id = $1",
        [a.id, JSON.stringify(retained), retained.length],
      );
    }
    done.push({ key: "application_documents", count: appFiles, pending: appFilesPending });
    for (const rule of rules(r).filter((x) => !except.includes(x.key))) {
      const alias = rule.from.split(" ")[1];
      const rows = await tx.query(`with d as (delete from ${rule.from} where ${rule.where} returning 1) select count(*)::int as n from d`);
      done.push({ key: rule.key, count: rows[0].n });
      void alias;
    }
    await tx.query("insert into ika_audit (id, actor_id, action, listing_id, note) values ($1,$2,'RETENTION_PURGE',null,$3)",
      [`aud-ret-${Date.now()}`, actor, done.map((d) => `${d.key}:${d.count}${d.pending ? `:pending=${d.pending}` : ""}`).join(" ").slice(0, 480)]);
    return done;
  });
}

/** Règles réservées à la commande manuelle : la purge automatique ne les exécute jamais. */
export const MANUAL_ONLY = ["listings"];

/**
 * Purge quotidienne, seulement si RETENTION_AUTO vaut exactement « PURGER » (sinon rien n'est programmé, renvoie null).
 * Premier passage 10 minutes après le démarrage. Une erreur est journalisée et n'arrête pas le serveur.
 */
export function startScheduledRetention(db, { env = process.env, logger = null, fileStorage = null, delayMs = 10 * 60_000, everyMs = 24 * 60 * 60_000 } = {}) {
  if (env.RETENTION_AUTO !== RETENTION_CONFIRM_WORD) return null;
  let running = false;
  const run = async () => {
    if (running) return null;
    running = true;
    try {
      const done = await applyRetention(db, { actor: "auto", except: MANUAL_ONLY, fileStorage });
      logger?.info("conservation_purge", Object.fromEntries(done.map((d) => [d.key, { count: d.count, pending: d.pending ?? 0 }])));
      return done;
    } catch (error) {
      logger?.error("conservation_purge_echec", { error: String(error?.message ?? error) });
      return null;
    } finally {
      running = false;
    }
  };
  const first = setTimeout(run, delayMs);
  const timer = setInterval(run, everyMs);
  first.unref();
  timer.unref();
  return { run, stop: () => { clearTimeout(first); clearInterval(timer); } };
}

const ANALYTICS_OLD = "from ika_analytics_events where occurred_at < now() - make_interval(months => $1::int)";
const checkMonths = (months) => { if (!Number.isInteger(months) || months < 1 || months > 120) throw new Error("Durée en mois obligatoire : entier de 1 à 120."); };

/** Statistiques brutes plus anciennes que `months` mois. Simulation : ne modifie rien. */
export async function planAnalyticsPurge(db, months) {
  checkMonths(months);
  return (await db.query(`select count(*)::int as n ${ANALYTICS_OLD}`, [months]))[0].n;
}

/** Suppression par lots (chaque lot est validé seul : une interruption n'annule pas les précédents), avec trace au journal. */
export async function applyAnalyticsPurge(db, months, { actor = "cli", batch = 5000 } = {}) {
  checkMonths(months);
  let total = 0;
  for (;;) {
    const [{ n }] = await db.query(`with d as (delete from ika_analytics_events where id in (select id ${ANALYTICS_OLD} limit $2) returning 1) select count(*)::int as n from d`, [months, batch]);
    total += n;
    if (n < batch) break;
  }
  await db.query("insert into ika_audit (id, actor_id, action, listing_id, note) values ($1,$2,'RETENTION_PURGE',null,$3)",
    [`aud-stat-${Date.now()}`, actor, `statistiques>${months}mois:${total}`]);
  return total;
}
