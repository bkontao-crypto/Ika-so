# Durées de publication et annonces expirées — documentation technique

Documentation du système d'expiration intégré à `main`. Les corrections de cohérence sont préparées sur `fix/corrections-expiration-annonces`, branche issue de la version actuelle de `main`.

## 1. Principe

Chaque annonce peut avoir une date de début (`starts_at`) et une date de fin (`expires_at`). Une tâche automatique (chaque minute et au démarrage du serveur) :
1. publie les annonces programmées (`SCHEDULED` → `PUBLISHED`) ;
2. expire les annonces échues (`PUBLISHED` → `EXPIRED`, retrait immédiat de tout espace public, mise à la une retirée, données conservées) ;
3. envoie les avertissements (paliers réglables, par défaut J-7, J-3, J-1, jour J) ;
4. archive automatiquement les annonces non traitées après le délai réglé (30 jours par défaut) : `ARCHIVED` avec `archived_mode = 'AUTO'`.

Aucune annonce expirée ou archivée n'est supprimée définitivement, y compris lors d'une demande de suppression de compte : elle est conservée, masquée et les données personnelles du titulaire sont anonymisées. Les annonces encore actives non protégées par un paiement restent soumises à la procédure de suppression de compte existante.

## 2. Choix de conception

- **Migration** : `099_expiration_annonces.sql` est présente dans la branche principale actuelle. Elle ajoute `starts_at`, `expired_at`, `archived_at`, `archived_mode`, les tables d'événements et d'avertissements, les index et le statut `SCHEDULED`. La colonne `expires_at` existait avant cette migration et ne doit jamais être supprimée par son rollback. Vérifier l'état réel de la base cible avant toute opération ; la présence du fichier de migration ne prouve pas à elle seule qu'elle a été appliquée sur chaque environnement.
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

Le script de référence est `scripts/rollback/099_expiration_annonces_down.sql`. Il doit être exécuté uniquement après sauvegarde, sur décision explicite et après analyse des données qui seraient perdues.

Points de sécurité impératifs :

- La colonne `expires_at` préexistait à la migration 099 : **ne jamais la supprimer**.
- La migration 099 ajoute uniquement `starts_at`, `expired_at`, `archived_at` et `archived_mode`, ainsi que ses contraintes, index, tables et réglage.
- Le rollback supprime les tables `ika_listing_events` et `ika_expiry_warnings` : leur contenu historique serait perdu.
- Les annonces `SCHEDULED` repassent en `PENDING`.
- Les annonces `EXPIRED` et `ARCHIVED` conservent leur statut, mais certaines métadonnées associées à l'expiration sont retirées.
- Ne pas exécuter ce script en production pendant une correction ordinaire. Tester d'abord sur une base jetable et exporter les historiques à préserver.

Le script SQL de rollback ne doit jamais contenir de suppression de la colonne `expires_at`.

## 6. Décisions et points de vigilance validés

1. **Conservation** : aucune annonce `EXPIRED` ou `ARCHIVED` ne peut être supprimée définitivement, ni par la commande de rétention, ni par un autre traitement.
2. **Délai initial** : l'archivage automatique intervient après 30 jours par défaut. Le Superadmin peut régler ce délai. L'archivage ne supprime pas l'annonce ni son historique.
3. **Anciennes annonces** : exécuter `DATABASE_URL=… npm run audit:listing-expiry` pour obtenir les volumes par statut, sans modifier aucune donnée. Les lignes avec `expires_at` nul, passé ou futur doivent être examinées avant toute régularisation. Aucun UPDATE massif n'est autorisé sans validation explicite.
4. **Annonces programmées** : leurs dates doivent pouvoir être modifiées par le propriétaire depuis son espace, avec validation côté serveur.
5. **Historique** : la soumission, l'approbation, le refus, les transitions automatiques et les actions du propriétaire doivent être traçables.
6. **Service Worker** : après toute modification de fichiers publics, exécuter `npm run stamp-sw` puis vérifier `npm run stamp-sw:check`.
7. **Notifications** : les notifications sont émises après validation de la transaction ; le risque de perte en cas d'arrêt entre transaction et envoi reste à documenter.
8. **Fuseau** : les calculs de jours utilisent UTC, cohérent avec le Mali (UTC+0).
9. **Branche de correction** : elle est créée depuis le `main` actuel ; aucun rebasage aveugle sur les anciennes branches d'audit.

## 7. Tests

Exécutés en local (Node 22) : `test/expiry-rules.test.js` 10/10 ; `test/listing-expiry.test.js` 11/11 sur une copie allégée du service.
À exécuter avant fusion : `npm ci`, `npm run stamp-sw`, `npm test` (PostgreSQL 16 requis par la suite d'intégration), migration `099` sur une base jetable avec données réelles anonymisées, puis recette : programmée invisible avant début ; J-7/J-3/J-1 ; jour J masqué ; alerte à la connexion (mobile et ordinateur) ; Vendu / Louée / Archiver / Prolonger 7 et 30 jours ; 31 jours refusé ; archivage après le délai ; connexion après archivage ; autre propriétaire refusé ; redémarrage serveur ; traitement répété sans doublon ; non-régression recherche, carte, favoris, boosts.
