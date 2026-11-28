# ÉTAT DE REPRISE AGENT — IKA SÔ

- Mise à jour : 28 novembre 2026 (Africa/Bamako)
- Branche : `feature/expiration-annonces` (non fusionnée ; `main` inchangée par cette branche)
- Statut : en cours — prêt à valider (mise à jour sur `main`, tests complets, `stamp-sw` et recette à faire)

## 1. Dernière tâche

Durées de publication et annonces expirées (cahier du 27/11/2026, développement autorisé par le propriétaire le 28/11). Réalisé : migration 097 (renumérotée : le 096 de `main` est pris par les visites), règles pures, service et tâche automatique (chaque minute et au démarrage), routes propriétaire et Superadmin, fenêtre d'alerte à la connexion, « Mes annonces » (prolonger à date choisie, 30 jours au plus, confirmations), dates de début et de fin dans le formulaire, vue Superadmin `#/expirations`, masquage serveur des favoris et commentaires d'une annonce échue, documentation `docs/EXPIRATIONS_ANNONCES.md`.

## 2. Fichiers modifiés

- `migrations/097_expiration_annonces.sql` — dates, statut `SCHEDULED`, archivage, historique, avertissements (additive)
- `server/lib/expiry.js`, `server/services/listing-expiry.js`, `server/routes/expirations.js` — nouveaux
- `server/app.js`, `server/index.js`, `server/services/index.js` — branchements et minuterie
- `server/services/moderation.js` — validation : début programmé, date de fin conservée
- `server/services/listings.js` — favoris et commentaires refusent une annonce échue
- `public/js/components/expiry-alert.js` (nouveau), `public/js/app.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`
- `public/js/owner/v-expirations.js` (nouveau), `public/js/owner/main.js`
- `test/expiry-rules.test.js`, `test/listing-expiry.test.js` — nouveaux
- `docs/EXPIRATIONS_ANNONCES.md` (nouveau), `SUIVI_EXECUTION.md`, cette fiche

## 3. Vérifications

- `node --test test/expiry-rules.test.js` (local, Node 22) — 10/10 réussis, sur le fichier exact
- `node --test test/listing-expiry.test.js` (local) — 11/11 réussis, sur une copie allégée du service (SQL abrégé, même logique) ; pas rejoué sur le fichier exact
- Non exécuté : `npm test` complet et PostgreSQL 16 (aucun accès réseau pour cloner), `npm run stamp-sw` / `stamp-sw:check`, migration 097 sur une base, parcours navigateur mobile et ordinateur, redémarrage serveur réel

## 4. Points ouverts / blocages

- **Branche en retard sur `main`** : `main` a reçu plusieurs commits le 28/11 (planificateur de visites, migration 096, bloc contact, version du Service Worker). Fusionner `main` dans la branche avant toute Pull Request ; conflits possibles sur `public/js/app.js`, `public/js/pages/account.js`, `server/index.js`, `server/services/index.js`, `server/app.js`, `public/js/owner/main.js`. En cas de conflit, conserver les deux ensembles de changements. Vérifier aussi qu'aucune autre migration 097 n'est apparue.
- Décision propriétaire : `server/lib/retention.js` (purge à 12 mois des annonces expirées et archivées) contredit « aucune suppression définitive » ; non modifié.
- Décision propriétaire : plafond éventuel de la durée initiale d'une annonce ; défaut de 45 jours de la modération conservé.
- Les annonces déjà publiées dont `expires_at` est passée passeront en `EXPIRED` au premier lancement (déjà invisibles) : à valider.
- `npm run stamp-sw` obligatoire avant fusion (la CI contrôle le Service Worker).
- Ni la carte annonce ni « Mes annonces » ne distinguent encore « Archivée automatiquement » (visible dans l'historique et le tableau Superadmin).
- Une annonce `SCHEDULED` n'est pas modifiable depuis « Modifier » (comportement existant).
- `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` pas encore mis à jour.
- Autres points ouverts antérieurs inchangés (Analytics, MFA, sauvegardes, paiements, test `stored_files`).

## 5. Prochaine tâche exacte

Sur la branche `feature/expiration-annonces` : fusionner `main` dans la branche et résoudre les conflits, puis `npm ci`, `npm run stamp-sw`, `npm test` avec PostgreSQL 16, corriger les échecs éventuels (surtout tests existants sur `moderation.decide`, `listings` et le contrôle Service Worker), puis recette locale selon `docs/EXPIRATIONS_ANNONCES.md` §7. Ne pas fusionner dans `main` sans accord explicite.

## 6. Fichiers que le prochain agent doit consulter

1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `SUIVI_EXECUTION.md` — §3 (risque Haute expirations) et §7 (entrée du 28/11).
3. `docs/EXPIRATIONS_ANNONCES.md` — §2 conception, §5 retour arrière, §6 risques, §7 recette.
4. `server/services/listing-expiry.js` et `migrations/097_expiration_annonces.sql`.
5. `CAHIER_DES_CHARGES.md`, `ARCHITECTURE_TECHNIQUE.md` — à compléter à la livraison.
Ne pas relire toute la discussion si ces éléments suffisent.

## 7. Instructions au prochain agent

- Ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite.
- Ne pas modifier `retention.js` ni plafonner la durée initiale avant décision du propriétaire.
- Ne pas affirmer un test réussi sans l'avoir exécuté ; distinguer réussis, échoués et non exécutés.
- Répondre en français, de façon concise ; lectures ciblées.
