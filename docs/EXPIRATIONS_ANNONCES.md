# Durées de publication et annonces expirées — documentation technique

Branche : `feature/expiration-annonces` (non fusionnée). Spécification fonctionnelle : cahier du 27 novembre 2026 (validée ; développement autorisé par le propriétaire le 28 novembre 2026).

## 1. Principe

Chaque annonce peut avoir une date de début (`starts_at`) et une date de fin (`expires_at`). Une tâche automatique (chaque minute et au démarrage du serveur) :
1. publie les annonces programmées (`SCHEDULED` → `PUBLISHED`) ;
2. expire les annonces échues (`PUBLISHED` → `EXPIRED`, retrait immédiat de tout espace public, mise à la une retirée, données conservées) ;
3. envoie les avertissements (paliers réglables, par défaut J-7, J-3, J-1, jour J) ;
4. archive automatiquement les annonces non traitées après le délai réglé (30 jours par défaut) : `ARCHIVED` avec `archived_mode = 'AUTO'`.

Aucune annonce n'est jamais supprimée par ce système. La suppression de compte demandée par l'utilisateur reste inchangée.

## 2. Choix de conception

- **Migration** : `099_expiration_annonces.sql`. Vérification du 28/11/2026 : sur `main`, le dernier numéro est `096_visites_reporter_archive.sql` (table des visites uniquement) ; aucune table `ika_listing_events` ni `ika_expiry_warnings` et aucune colonne `starts_at` / `expired_at` / `archived_at` / `archived_mode` n'y a été trouvée (recherche de code, à reconfirmer par la CI sur base vierge). Les créations utilisent `if not exists`. À revérifier avant fusion : si `main` a reçu une autre migration 099, renuméroter. (097 = contacts centralisés, 098 = monétisation.)
- **Statuts** : `SCHEDULED` ajouté à la contrainte de `ika_listings.status`. « Expire bientôt » se déduit de `expires_at` (pas de statut stocké). « Archivée automatiquement » = `ARCHIVED` + `archived_mode = 'AUTO'`. Tous les filtres existants `status = 'PUBLISHED'` masquent donc d'office les annonces programmées, expirées et archivées.
- **Idempotence** : verrou `pg_try_advisory_xact_lock(727010)`, transitions par `UPDATE … WHERE statut d'origine`, avertissements uniques par `(annonce, palier, date de fin)`. Aucun état en mémoire : un redémarrage rattrape tout au passage suivant.
- **Avertissements** : si plusieurs paliers sont franchis d'un coup, un seul message part (le plus proche) ; les autres sont enregistrés pour ne pas être renvoyés.
- **Prolongation** : 30 jours au plus (plafond absolu dans `server/lib/expiry.js`, réglable à la baisse par le Superadmin), comptés depuis la validation réelle ; date choisie strictement postérieure à aujourd'hui ; annonce publiée ou expirée ; le service remplace l'ancien « Prolonger 45 jours » (la route `POST /listings/:id/outcome` est interceptée avant l'ancien gestionnaire, qui garde `RESUBMIT`).
- **Dates d'une annonce en ligne** : la date de fin ne peut pas dépasser le plafond de prolongation ni être supprimée (pas de contournement par « Modifier »).
- **Historique** : `ika_listing_events` (acteur propriétaire / équipe / système, ancienne et nouvelle valeur).
- **Réglages Superadmin** : clé `listing_expiry` de `ika_superadmin_settings` ; vue `#/expirations` du Owner Control Center (SUPERADMIN seul).
- **Défaut d'origine conservé** : sans date de fin choisie, la validation par la modération fixe 45 jours (comportement existant).

## 3. Fichiers

- `migrations/099_expiration_annonces.sql`
- `server/lib/expiry.js` (règles pures), `server/services/listing-expiry.js`, `server/routes/expirations.js`
- `server/app.js`, `server/index.js`, `server/services/index.js` (branchements)
- `server/services/moderation.js` (validation : début programmé, date de fin conservée), `server/services/listings.js` (favoris, commentaires)
- `public/js/components/expiry-alert.js`, `public/js/app.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`
- `public/js/owner/v-expirations.js`, `public/js/owner/main.js`
- `test/expiry-rules.test.js`, `test/listing-expiry.test.js`

## 4. Routes

Propriétaire : `GET /api/me/expiry-alerts`, `POST /api/listings/:id/outcome` (SOLD, RENTED, ARCHIVED, RENEW), `GET|PUT /api/listings/:id/dates`, `GET /api/listings/:id/history`.
Superadmin : `GET /api/superadmin/expirations`, `GET|PUT /api/superadmin/expirations/settings`, `GET /api/superadmin/expirations/:id/history`.

## 5. Retour arrière

1. Retirer la branche / `git revert` de la fusion.
2. Base (si la migration 099 a été appliquée) :
```sql
update ika_listings set status = 'PENDING' where status = 'SCHEDULED';
alter table ika_listings drop constraint if exists ika_listings_status_check;
alter table ika_listings add constraint ika_listings_status_check
  check (status in ('DRAFT','PENDING','PUBLISHED','REJECTED','EXPIRED','SOLD','RENTED','ARCHIVED'));
drop table if exists ika_expiry_warnings;
drop table if exists ika_listing_events;
drop index if exists ika_listings_expiry_idx, ika_listings_starts_idx, ika_listings_archive_idx;
alter table ika_listings drop constraint if exists ika_listings_archived_mode_check;
alter table ika_listings drop column if exists starts_at, drop column if exists expired_at,
  drop column if exists archived_at, drop column if exists archived_mode;
delete from ika_superadmin_settings where key = 'listing_expiry';
```
Ne pas exécuter sans sauvegarde. Les annonces passées en `EXPIRED` / `ARCHIVED` par la tâche resteraient dans cet état.

## 6. Risques et décisions en attente

1. **`server/lib/retention.js`** purge à la demande les annonces `EXPIRED` / `ARCHIVED` de plus de 12 mois : contraire à « aucune suppression définitive » si lancé. Non modifié ; décision du propriétaire requise.
2. **Annonces déjà publiées** : la modération leur a déjà donné `expires_at = validation + 45 jours`. À la première exécution, celles dont la date est passée (déjà invisibles) passent en `EXPIRED` et leurs propriétaires voient la fenêtre d'alerte, puis archivage automatique 30 jours plus tard. Aucune donnée n'est perdue. À valider avant fusion.
3. **Durée initiale non plafonnée** : avant mise en ligne, un propriétaire peut choisir une date de fin lointaine. Décision requise (ex. plafond réglable).
4. **Annonce `SCHEDULED`** : non modifiable via « Modifier » (l'existant ne l'autorise pas) ; ses dates ne se changent donc pas depuis l'interface.
5. **Interprétation du « jour J »** : l'option envoie un message au moment de l'expiration ; la fenêtre d'alerte à la connexion s'affiche dans tous les cas.
6. **Affichage « Archivée automatiquement »** : visible dans l'historique et le tableau Superadmin ; la liste « Mes annonces » affiche « Archivée » (la carte annonce ne porte pas encore le mode).
7. **Contrôle Service Worker** : `npm run stamp-sw` à lancer (fichiers de `public/` modifiés), sinon la CI échoue.
8. **Notification et transaction** : les messages partent après validation de la transaction ; un arrêt entre les deux perd le message (la fenêtre à la connexion reste).
9. **Analytics** : `listing_archived` est émis via `analytics.emit` (à comparer avec l'ancien `track`).
10. **Fuseau** : jours calculés en UTC (Mali = UTC+0).
11. **Branche en retard sur `main`** : fusionner `main` dans la branche avant la Pull Request (conflits possibles sur `app.js`, `account.js`, `index.js`).

## 7. Tests

Exécutés en local (Node 22) : `test/expiry-rules.test.js` 10/10 ; `test/listing-expiry.test.js` 11/11 sur une copie allégée du service.
À exécuter avant fusion : `npm ci`, `npm run stamp-sw`, `npm test` (PostgreSQL 16 requis par la suite d'intégration), migration `099` sur une base jetable avec données réelles anonymisées, puis recette : programmée invisible avant début ; J-7/J-3/J-1 ; jour J masqué ; alerte à la connexion (mobile et ordinateur) ; Vendu / Louée / Archiver / Prolonger 7 et 30 jours ; 31 jours refusé ; archivage après le délai ; connexion après archivage ; autre propriétaire refusé ; redémarrage serveur ; traitement répété sans doublon ; non-régression recherche, carte, favoris, boosts.
