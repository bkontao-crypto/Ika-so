# ÉTAT DE REPRISE AGENT — IKA SÔ

- Mise à jour : 28 novembre 2026 (UTC) — réunion et correction des PR #19, #20, #21
- Branche : `integration/pr-19-20-21` (non fusionnée ; fusion dans `main` sur accord du propriétaire). Retour arrière du code : `git revert -m 1 <commit de fusion>` ; bases : scripts `scripts/rollback/099`, puis `098`, puis `097`.
- Corrigé : restes de conflit ; migration des expirations renumérotée 099 avec retour arrière ; confidentialité des fils centralisés côté propriétaire ; interrupteur Messagerie sur la boîte commune ; débordement mobile « Durées & expirations ».
- Garde-fou : `test/depot-integrite.test.js` (restes de conflit, syntaxe, numéros de migration uniques).
- Ne pas résoudre un conflit dans l'éditeur web GitHub. Prochaine migration libre : 100.
- Ouvert : aucun écran pour les contacts centralisés (le lien des notifications `/owner#/contacts-centralises` ne mène à rien) ; contacts centralisés et monétisation désactivés par défaut (à arbitrer face à « tout activé ») ; achat en ligne mise à la une / Premium soumis à l'interrupteur de monétisation ; points de `docs/EXPIRATIONS_ANNONCES.md` §6.
- Les fiches ci-dessous décrivent l'état de chaque branche avant réunion.

---

## Fiches précédentes (avant réunion)

### Branche `feature/systeme-economique-ika-so`
- Mise à jour : 28 novembre 2026 (UTC) — Phase 1 du système économique
- Branche : `feature/systeme-economique-ika-so` (non fusionnée ; fusion dans `main` seulement après vérification finale du propriétaire — décision C)
- Statut : Phase 1 terminée et vérifiée ; Phase 2 à faire

#### Mission en cours : système économique (cahier d'ordonnance v1.0 du 28/11/2026)
- Décisions du propriétaire (28/11) : A = achats en ligne mise à la une / Premium soumis à l'interrupteur général, chacun avec son interrupteur propre (SPONSORED, SUBSCRIPTIONS) ; B = nouvelle catégorie « Propriétaire professionnel » ; C = tout sur une branche, fusion après validation finale ; D = Phase 1 d'abord.
- Numérotation des migrations (PR ouvertes le 28/11) : 096 = visites (PR #18), 097 = contacts centralisés (PR #19), 098 = monétisation Phase 1 (cette branche). Les migrations suivantes de cette branche commencent à 099. Ne jamais réutiliser 096 ou 097.
- Phase 1 livrée : voir `ARCHITECTURE_MONETISATION.md` (règle pure, Monetization Manager, migration 098, catalogue, routes `/api/staff/economy/*`, écran Owner « Gestion économique », repli permissif de `payments.js` supprimé).
- Tests : `npm test` avec PostgreSQL local (`DATABASE_URL_TEST`) → 582/582 (référence avant travaux : 573/573).
- Point ouvert : ajouter « Propriétaire professionnel » (désactivé par défaut) aux catégories de la gestion centralisée des contacts — ce code est sur la branche `feature/contacts-centralises`, non fusionnée et partie d'un autre chantier ; à faire sur cette branche, avec accord.
- Prochaine tâche exacte : Phase 2 — migration 099 `ika_commercial_orders` + `ika_order_items` (photographie prix/conditions, statuts §17.2, transitions serveur), `ika_payments.order_id` et `currency` (défaut XOF), raccord `payments.js` pour les produits du catalogue, facture, tests de paiement §29.2.

---

### Branche `feature/expiration-annonces`
- Mise à jour : 28 novembre 2026 (Africa/Bamako)
- Branche : `feature/expiration-annonces` (non fusionnée ; `main` inchangée par cette branche)
- Statut : en cours — prêt à valider (mise à jour sur `main`, tests complets, `stamp-sw` et recette à faire)

#### 1. Dernière tâche
Durées de publication et annonces expirées (cahier du 27/11/2026, développement autorisé par le propriétaire le 28/11). Réalisé : migration 097 (renumérotée : le 096 de `main` est pris par les visites), règles pures, service et tâche automatique (chaque minute et au démarrage), routes propriétaire et Superadmin, fenêtre d'alerte à la connexion, « Mes annonces » (prolonger à date choisie, 30 jours au plus, confirmations), dates de début et de fin dans le formulaire, vue Superadmin `#/expirations`, masquage serveur des favoris et commentaires d'une annonce échue, documentation `docs/EXPIRATIONS_ANNONCES.md`.

#### 2. Fichiers modifiés
- `migrations/099_expiration_annonces.sql` — dates, statut `SCHEDULED`, archivage, historique, avertissements (additive)
- `server/lib/expiry.js`, `server/services/listing-expiry.js`, `server/routes/expirations.js` — nouveaux
- `server/app.js`, `server/index.js`, `server/services/index.js` — branchements et minuterie
- `server/services/moderation.js` — validation : début programmé, date de fin conservée
- `server/services/listings.js` — favoris et commentaires refusent une annonce échue
- `public/js/components/expiry-alert.js` (nouveau), `public/js/app.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`
- `public/js/owner/v-expirations.js` (nouveau), `public/js/owner/main.js`
- `test/expiry-rules.test.js`, `test/listing-expiry.test.js` — nouveaux
- `docs/EXPIRATIONS_ANNONCES.md` (nouveau), `SUIVI_EXECUTION.md`, cette fiche

#### 3. Vérifications
- `node --test test/expiry-rules.test.js` (local, Node 22) — 10/10 réussis, sur le fichier exact
- `node --test test/listing-expiry.test.js` (local) — 11/11 réussis, sur une copie allégée du service (SQL abrégé, même logique) ; pas rejoué sur le fichier exact
- Non exécuté : `npm test` complet et PostgreSQL 16 (aucun accès réseau pour cloner), `npm run stamp-sw` / `stamp-sw:check`, migration 097 sur une base, parcours navigateur mobile et ordinateur, redémarrage serveur réel

#### 4. Points ouverts / blocages
- **Branche en retard sur `main`** : `main` a reçu plusieurs commits le 28/11 (planificateur de visites, migration 096, bloc contact, version du Service Worker). Fusionner `main` dans la branche avant toute Pull Request ; conflits possibles sur `public/js/app.js`, `public/js/pages/account.js`, `server/index.js`, `server/services/index.js`, `server/app.js`, `public/js/owner/main.js`. En cas de conflit, conserver les deux ensembles de changements. Vérifier aussi qu'aucune autre migration 097 n'est apparue.
- Décision propriétaire : `server/lib/retention.js` (purge à 12 mois des annonces expirées et archivées) contredit « aucune suppression définitive » ; non modifié.
- Décision propriétaire : plafond éventuel de la durée initiale d'une annonce ; défaut de 45 jours de la modération conservé.
- Les annonces déjà publiées dont `expires_at` est passée passeront en `EXPIRED` au premier lancement (déjà invisibles) : à valider.
- `npm run stamp-sw` obligatoire avant fusion (la CI contrôle le Service Worker).
- Ni la carte annonce ni « Mes annonces » ne distinguent encore « Archivée automatiquement » (visible dans l'historique et le tableau Superadmin).
- Une annonce `SCHEDULED` n'est pas modifiable depuis « Modifier » (comportement existant).
- `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` pas encore mis à jour.
- Autres points ouverts antérieurs inchangés (Analytics, MFA, sauvegardes, paiements, test `stored_files`).

#### 5. Prochaine tâche exacte
Sur la branche `feature/expiration-annonces` : fusionner `main` dans la branche et résoudre les conflits, puis `npm ci`, `npm run stamp-sw`, `npm test` avec PostgreSQL 16, corriger les échecs éventuels (surtout tests existants sur `moderation.decide`, `listings` et le contrôle Service Worker), puis recette locale selon `docs/EXPIRATIONS_ANNONCES.md` §7. Ne pas fusionner dans `main` sans accord explicite.

#### 6. Fichiers que le prochain agent doit consulter
1. `ETAT_REPRISE_AGENT.md` — lire en premier.
2. `SUIVI_EXECUTION.md` — §3 (risque Haute expirations) et §7 (entrée du 28/11).
3. `docs/EXPIRATIONS_ANNONCES.md` — §2 conception, §5 retour arrière, §6 risques, §7 recette.
4. `server/services/listing-expiry.js` et `migrations/099_expiration_annonces.sql`.
5. `CAHIER_DES_CHARGES.md`, `ARCHITECTURE_TECHNIQUE.md` — à compléter à la livraison.
Ne pas relire toute la discussion si ces éléments suffisent.

---

### État de référence `main` (avant réunion)
- Mise à jour : 28 novembre 2026 (UTC) — corrections de l’audit d’audience
- Branche : `main` (fusion de `fix/corrections-audit` sur accord du propriétaire ; retour arrière : `git revert -m 1 <commit de fusion>`)
- Statut : fusionné ; contrôle en ligne à faire

#### Déclaration du propriétaire
> « Le site IKA SÔ est en cours de développement. À ce stade, je n’apporte aucune garantie sur sa conformité juridique ou réglementaire. Une fois le développement terminé et avant le lancement, je produirai les différents documents juridiques nécessaires à l’activation de toutes les fonctionnalités soumises à une loi ou à une obligation juridique. »

Texte de référence : `CAHIER_DES_CHARGES.md`. Ce n’est ni une validation juridique ni une preuve que les fonctionnalités sont éteintes.

#### Intervention précédente (interrupteurs communauté)
Trois interrupteurs ajoutés au Centre des activations (15 au total), activés par défaut, bloqués par le serveur (403), sans suppression de données ni migration. Clés : `main.modules.comments|reviews|messaging`.

| Coupé | Bloqué | Reste ouvert |
|---|---|---|
| Commentaires | publier (annonces, publications) | lire, signaler, modérer |
| Avis | publier, modifier, répondre | lire, supprimer son avis ou sa réponse, signaler, modérer |
| Messagerie | écrire depuis une annonce, répondre, « Contacter » de Découvrir | lire, bloquer, débloquer, signaler |

- La coupure vaut aussi pour le Super Admin. Non concernés : réclamations, réponses aux demandes annonceur, boîte WhatsApp, formulaire d’accueil.
- Écrans : saisie remplacée par un message. Les boutons « Écrire » et « Donner mon avis » restent et mènent à ce message.
- Le serveur coupe immédiatement ; l’écran public suit après rechargement de la page (réglages en cache 60 s).

##### Vérifications
- Suite complète 573/573 ; nouveau test `test/interrupteurs-communaute.test.js`, qui échoue si un blocage est retiré.
- Chromium, base jetable : activé, coupé (1366 px et 390 px), réactivé (390 px), sans débordement. Seule erreur : image d’essai absente (404).
- Après fusion : 573/573 ; marge du message revue au navigateur (boîte et conversation).
- Non vérifié : production.

#### Intervention précédente
Centre des activations fusionné dans `main` (`50bec85`). Coupures CRM et Premium fusionnées (`8bbaf6f`). Contrôle en ligne non confirmé.

#### Corrections de l’audit d’audience (fusionnées)
Détail : tableau final de `docs/audit/AUDIT_ANALYTICS_2026-11-27.md`.
- **Fenêtre d’inscription inchangée** : le bouton « Refuser » a été retiré (23/11, `78e7e79`) ; ne pas le remettre sans demande. « Tout refuser » reste dans « Gérer mes choix ».
- Choix valide sur l’appareil conservé à l’inscription et avec Google ; sans choix, tout accepté.
- Durée de consultation soumise au choix « Statistiques » ; texte du panneau précisé (`CONSENT_VERSION` inchangée pour ne pas effacer les choix enregistrés).
- Chemins normalisés (ajouter toute nouvelle page à `PAGE_PATHS`, un test l’exige) ; doublons 10 s ; annonce vérifiée.
- `scripts/purge-analytics.mjs` : manuelle ; jamais exécutée sur des données réelles ; durée à valider.
- Tests : 579/579 ; témoins négatifs (4) ; Chromium mobile : après « Tout refuser », choix conservé et aucun envoi ; sans choix, envois présents. Parcours Google réel et production non vérifiés.

#### Points ouverts prioritaires
1. Avant lancement : désactiver ce qui n’est pas autorisé (principe 8). Tout n’a pas encore d’interrupteur confirmé ; aucun recensement complet fait.
2. Consentement à l’inscription sans refus distinct : à traiter avec le juriste avant lancement.
3. Écarts 3 à 7 de l’audit (portée du choix « Statistiques », chemins, purge, chiffres gonflables, documents périmés).
4. Corriger le nettoyage de fichiers du test `test/star-badge-pg.test.js`.
5. Finaliser et tester la récupération MFA Superadmin.
6. Prouver sauvegarde chiffrée hors serveur et restauration sur base jetable.
7. Valider les paiements et fournisseurs en réel ; recetter la production.

#### Prochaine tâche exacte
Après le déploiement, le propriétaire contrôle sur le site : le Centre des activations (cases CRM et Premium comprises), une fiche annonce et l’Observatoire. Puis, à autoriser : interrupteurs manquants par petits lots (commentaires, avis, messagerie), activés par défaut, sur branche dédiée.

---

## Instructions au prochain agent

- Ne rien appliquer sur `main`, la base de production ni Render sans autorisation explicite.
- Ne pas modifier `retention.js` ni plafonner la durée initiale avant décision du propriétaire.
- Ne pas affirmer un test réussi sans l'avoir exécuté ; distinguer réussis, échoués et non exécutés.
- Répondre en français, de façon concise ; lectures ciblées.