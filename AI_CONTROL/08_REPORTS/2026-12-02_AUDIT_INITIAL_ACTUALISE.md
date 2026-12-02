# AUDIT INITIAL IKA SÔ — ACTUALISATION PHASE 0

- Date : 2 décembre 2026
- Référentiel : Ordonnances générales consolidées v1.0 du 03/11/2026, notamment §21 (phasage), §22 (acceptation), §23 (suivi), §25 (première action autorisée) ; Directive générale de développement piloté par suivi v1.0 du 04/11/2026.
- Dépôt : `bkontao-crypto/Ika-so`
- Base examinée : `main`, commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` (2 décembre 2026, 06:24:20 UTC).
- Nature : audit statique du dépôt, des migrations, des règles, des tests et du suivi ; aucune connexion à la base de production, aucun déploiement, aucune migration réelle et aucune modification de code applicatif.
- Statut : diagnostic Phase 0 actualisé ; les phases structurelles restent soumises à validation.

## 1. Résumé exécutif

IKA SÔ est désormais une application JavaScript/Node.js et PostgreSQL de taille importante. Le dépôt examiné contient 1 033 chemins suivis, dont 420 fichiers JavaScript, 220 fichiers SQL, 116 migrations et 158 fichiers de tests `.test.js`. La plateforme possède déjà un socle significatif : annonces, recherche, profils annonceurs, favoris, avis, abonnements/follow, messagerie textuelle, modération, MFA, Owner Control Center, analytique, paiements et sponsoring.

Le précédent audit initial du 4 novembre 2026 est devenu partiellement obsolète : plusieurs lacunes qu'il signalait ont depuis reçu des implémentations (MFA, permissions nommées, emplacements Superadmin, analytique, profils sociaux, récupération de mot de passe, abonnements et sponsoring). Il ne faut donc ni repartir de zéro ni réutiliser ses classifications sans les actualiser.

**Preuve CI actuelle :** le workflow GitHub Actions `46824376638`, sur le commit audité, a exécuté `npm ci`, `npm run stamp-sw:check` et `npm test` avec PostgreSQL 16 de service. Résultat : **846 tests réussis, 0 échec, 0 ignoré**. C'est une preuve automatisée sur la base de test CI, pas une recette de production ni un test des fournisseurs réels.

## 2. Architecture constatée

| Couche | État constaté |
|---|---|
| Runtime | Node.js 22 minimum ; Express 5.1 ; PostgreSQL via `pg` 8.16.3 |
| Frontend | JavaScript natif en modules, SPA à routes hash, CSS local, PWA/service worker |
| Serveur | `server/app.js` (sécurité HTTP, session, CSRF/origine, limitation), `server/routes` (API), `server/services` (règles métier et SQL), `server/lib` (règles et utilitaires) |
| Base | 116 migrations SQL versionnées ; migrations appliquées au démarrage par `server/index.js`, transaction par migration et verrou consultatif dans `server/migrate.js` |
| Fichiers | stockage applicatif PostgreSQL ; scripts de sauvegarde chiffrée et de restauration de test présents |
| CI | GitHub Actions ; PostgreSQL 16 ; vérification du cache Service Worker et suite Node |
| Fournisseurs | adaptateurs SMS, e-mail, paiements et WhatsApp présents dans le code ; disponibilité réelle des comptes, secrets et contrats non vérifiée |

Les migrations 114 à 116 concernent respectivement l'identifiant de connexion/e-mail facultatif, le gel du temps des campagnes en pause et la pause automatique liée à l'état d'une annonce.

## 3. Inventaire fonctionnel — état du code, à confirmer en recette

| Domaine | Classement | Constat actuel |
|---|---|---|
| Accueil, recherche et catalogue | Présent / à recetter | pages, filtres, catégories, annonces et fiches existent ; rendu sur appareils réels non vérifié ici |
| Publication et gestion des annonces | Présent / à recetter | brouillons, validation, expiration, médias, localisation et règles métier présentes |
| Comptes et connexion | Présent / à compléter | e-mail facultatif, @identifiant, mot de passe, téléphone malien, Google, récupération et OTP ; migration 114 |
| Types de comptes V1 | Partiel / à confirmer | l'interface propose Client, Propriétaire, Agence ; le choix est converti en parcours annonceur et/ou `display_role`, sans colonne `account_type` distincte dans la migration 114 |
| MFA | Présent / configuration à vérifier | TOTP et codes de secours, méthodes e-mail/SMS selon configuration ; `MFA_ENCRYPTION_KEY` nécessaire ; réglage `mfa_required` initialisé à false |
| Rôles de sécurité | Présent / contrôle exhaustif restant | USER, MODERATOR, ADMIN, SUPERADMIN ; contrôles serveur `requireStaff` et `requirePermission` |
| Permissions nommées | Présentes / couverture à auditer | migrations 025 et 065 définissent les permissions et les rôles ; le test PostgreSQL permissions-db.test.js vérifie la concordance code/base, les droits par rôle, les octrois temporaires et les permissions non délégables. requireStaff coexiste encore avec requirePermission : la matrice exhaustive des routes reste à établir. Un commentaire de server/lib/permissions.js affirmant que les trois codes de la migration 065 ne sont pas en base est obsolète et contredit la migration 065 et son test. |
| Deux emplacements Superadmin | Partiel / contrôle de données requis | unicité des emplacements PRINCIPAL et SECONDARY ; la migration 093 précise qu'un éventuel surplus de comptes SUPERADMIN reste sans emplacement pour régularisation manuelle |
| Profils et réseau | Présent / à recetter | profils publics, publications, abonnements/follow, équipes, avis et favoris présents |
| Messagerie | Présent mais limité | fils et messages textuels, blocage et signalement ; pièces jointes multimédias et temps réel complet non établis par cet audit |
| Modération et confiance | Présent / audit d'accès à compléter | annonces, signalements, sanctions, justificatifs et journaux présents ; contrôle de chaque route staff à poursuivre |
| Centre Superadmin | Présent / audit fonctionnel à compléter | Owner Control Center, journaux, modules, observatoire et vues analytiques ; données réelles de production non consultées |
| Analytique | Présent / périmètre partiel | événements listés, agrégations et vues ; pas de collecte d'adresse IP ; `visitor_id`, `session_id`, `country_code` sont actuellement laissés à null dans la construction d'événement |
| Abonnements et sponsoring | Présent dans le code / exploitation non vérifiée | plans agences, commandes, campagnes et règles de pause ; activation commerciale configurée OFF selon le dernier diagnostic communiqué |
| Paiements et retraits | Socle présent / fournisseurs à recetter | commandes, webhooks, journaux financiers et adaptateurs ; aucun paiement fournisseur réel vérifié dans cet audit |
| Sauvegarde/restauration | Scripts présents / preuve opérationnelle manquante | `backup.sh` chiffre et copie vers une destination distante ; `restore-check.sh` cible une base jetable ; aucun résultat récent de sauvegarde distante ou restauration n'a été fourni |

## 4. Sécurité — éléments positifs observés

- Mots de passe hachés avec scrypt ; sessions opaques dont seul le hachage est stocké.
- Cookies de session protégés ; middleware MFA qui empêche une session non vérifiée d'être considérée comme connectée lorsque la MFA est active.
- Contrôle d'origine des écritures, en-têtes de sécurité/CSP, limitation de débit et requêtes SQL paramétrées.
- Vérification du numéro par OTP : code à 6 chiffres, durée de 10 minutes, 5 essais maximum, délai de renvoi de 30 secondes et plafond de 5 demandes par heure dans le service.
- Le téléphone de connexion/récupération est réservé à un numéro déjà vérifié par SMS ; le canal DEMO ne donne pas le badge de vérification.
- Le Superadmin Owner Center applique une garde serveur SUPERADMIN ; le masquage d'une fonction dans l'interface n'est pas considéré comme un contrôle suffisant.
- Les scripts de migration appliquent une transaction par fichier et un verrou consultatif.

Ces observations sont des constats de lecture et de tests automatisés ; elles ne constituent pas un test d'intrusion ni une validation de la configuration de production.

## 5. Anomalies, écarts et risques à traiter

| ID | Priorité | Constat | Action de contrôle recommandée |
|---|---|---|---|
| P0-01 | Critique de gouvernance | Les documents de suivi ne reflètent plus l'état GitHub : `CURRENT_TASK.md` annonce encore TASK-016 active et PR #118 en brouillon alors que PR #118 est fusionnée ; les PR #121 à #124 sont aussi fusionnées | Réconcilier les statuts, commits, CI et prochaines tâches dans les fichiers de suivi |
| P0-02 | Élevée | `Important/SUIVI.md` affiche une dernière mise à jour du 21/11/2026 ; l'audit initial historique date du 04/11/2026 | Maintenir un journal daté et un audit actualisé, sans supprimer l'historique |
| P0-03 | Élevée | Les permissions nommées coexistent avec des contrôles historiques par rang ; la couverture exhaustive de chaque route n'est pas encore démontrée. Le commentaire de server/lib/permissions.js sur les codes 065 est périmé, mais les migrations 065 et le test permissions-db.test.js confirment leur présence attendue | Terminer la matrice route/service, vérifier les gardes de chaque opération sensible et corriger le commentaire documentaire périmé après revue |
| P0-04 | Élevée | La migration 093 autorise explicitement des comptes SUPERADMIN supplémentaires sans emplacement, en attendant une régularisation manuelle | Vérifier les données et faire respecter exactement les deux titulaires/emplacements sans rétrograder ni supprimer un compte sans décision du propriétaire |
| P0-05 | Élevée | Le choix Client/Propriétaire/Agence est présent dans l'interface, mais le schéma inspecté ne montre pas de champ de type de compte distinct ; le parcours passe par `display_role` et la demande annonceur | Définir et tester le résultat métier attendu pour chaque choix, y compris la persistance après rechargement et l'échec SMS |
| P0-06 | Élevée | Le réglage MFA obligatoire est initialisé à false ; la configuration effective en production n'est pas accessible dans cet audit | Vérifier l'état réel du réglage, la clé de chiffrement et les comptes privilégiés avant toute mise en exploitation |
| P0-07 | Élevée | La collecte analytique reste partielle : identifiant visiteur, session et pays non alimentés ; la version du texte de consentement est marquée provisoire dans le code | Valider le périmètre légal et les indicateurs avant d'étendre la collecte |
| P0-08 | Élevée | Aucune preuve récente de sauvegarde distante et de restauration de contrôle n'est présente dans les éléments vérifiés | Exécuter une sauvegarde et une restauration uniquement dans le cadre autorisé et sur cible jetable |
| P0-09 | Moyenne | Les tests CI sont verts mais ne remplacent pas les recettes navigateur, Android, SMS, WhatsApp et paiements réels | Organiser une recette contrôlée avec comptes et fournisseurs de test |
| P0-10 | Moyenne | Documentation publique et technique partiellement périmée : README annonce deux dépendances alors que package.json en déclare trois ; plusieurs descriptions de l'authentification et du suivi sont dépassées | Harmoniser README, index du dossier de suivi, cartographie API, audit et procédures |
| P0-11 | Élevée | Le démarrage serveur appelle automatiquement `migrate(db)` ; une mise en production peut donc appliquer les migrations en attente au démarrage | Avant tout déploiement, dresser la liste des migrations en attente, sauvegarder, tester et obtenir une autorisation distincte |

## 6. État GitHub et preuve CI

- Commit `main` audité : `d82556bf11af1bc10626335d8d43328f0b8ad6fa`.
- PR #118 : fusionnée le 02/12/2026 à 04:30:53 UTC.
- PR #121 : fusionnée le 02/12/2026 à 05:25:49 UTC.
- PR #122 : fusionnée le 02/12/2026 à 06:00:55 UTC.
- PR #123 : fusionnée le 02/12/2026 à 06:16:33 UTC.
- PR #124 : fusionnée le 02/12/2026 à 06:24:21 UTC.
- Aucune PR ouverte au moment du contrôle.
- Workflow `46824376638`, job `143265694082` : `npm ci` réussi ; `stamp-sw:check` réussi ; `npm test` réussi ; 846 pass, 0 fail, 0 skipped.

Les fusions ci-dessus sont des événements GitHub constatés ; ce rapport ne les a pas déclenchées.

## 7 bis. Audit ciblé des permissions — vérifications complémentaires du 02/12/2026

### Éléments confirmés dans le code et les tests
- migrations/065_permissions_contenu_offres_owner.sql ajoute contenu.gerer, offres.tarifs et owner.stats et attribue les droits de rôle correspondants. Le commentaire de server/lib/permissions.js qui affirme que ces codes ne sont pas encore en base est donc périmé.
- test/permissions-db.test.js vérifie la concordance stricte entre ALL_PERMISSIONS, ROLE_PERMISSIONS, les tables PostgreSQL, les permissions non délégables, les octrois temporaires et le retour arrière/réapplication de la migration 065.
- accounts.requirePermission refuse une permission inconnue, un rôle inconnu, un compte USER, un compte banni ou restreint ; il vérifie aussi la porte MFA du personnel.
- Les opérations de personnalisation de l'accueil et du site (lecture staff, aperçu, dépôt d'image, brouillon, publication, pied de page) vérifient contenu.gerer dans server/services/site-header.js. Les opérations de lecture, traitement et suppression des formulaires d'accueil le vérifient dans server/services/home-forms.js.
- L'attribution et le retrait de permissions individuelles sont contrôlés dans server/services/permission-grants.js par permissions.grant, avec motif, cible limitée aux MODERATOR/ADMIN, refus des permissions non délégables et journalisation d'audit.
- Certains services conservent légitimement requireStaff pour des opérations de seuil de rôle (ex. changement de rôle), tandis que d'autres utilisent des permissions nommées. Ce mélange impose une matrice exhaustive avant de conclure à la couverture totale.

### Contrôles restant ouverts
- Établir la liste complète des routes /staff/* et relier chaque route à son contrôle effectif dans le service appelé.
- Vérifier les endpoints qui délèguent la garde au service plutôt qu'à la route, et leurs tests HTTP négatifs (USER, rôle insuffisant, compte restreint/banni).
- Vérifier la correspondance de tous les codes de permission et les migrations effectivement appliquées sur une base de test fraîche ; aucune lecture de la base de production n'est autorisée dans cet audit.
- Vérifier les données réelles des titulaires Superadmin uniquement dans un environnement de test ou via une procédure explicitement autorisée.

## 8. Limites de cet audit

Non réalisés dans cette session :
- connexion à la base de production ou lecture de ses données ;
- vérification de l'état réel des migrations appliquées sur Neon ;
- lecture ou modification des paramètres Render/Neon ;
- déploiement ou contrôle du site après déploiement ;
- envoi de SMS/WhatsApp réel, paiement réel, remboursement réel ;
- parcours navigateur complet ordinateur/Android/iPhone, thèmes clair/sombre et accessibilité ;
- test de charge, test d'intrusion, exercice de restauration à partir d'une sauvegarde distante ;
- lecture exhaustive de chaque ligne des 1 033 chemins du dépôt. L'audit a ciblé les règles, points d'entrée, services, migrations, tests, docs et zones de risque.

## 9. Ordre de traitement proposé après validation du diagnostic

1. **Clôturer la Phase 0 documentaire** : synchroniser `CURRENT_TASK.md`, `LIVE.md`, `Important/SUIVI.md`, backlog et cartographie avec l'état réel de GitHub.
2. **Audit ciblé des comptes et accès** : matrice route par route, permissions nommées, rôles, deux emplacements Superadmin, MFA obligatoire et tests d'isolation.
3. **Clôturer TASK-019** : contrat serveur des trois choix de compte, persistance, OTP Mali, récupération sans e-mail, compatibilité anciens comptes, recette navigateur.
4. **Contrôle analytique et conformité** : consentement, données collectées, exactitude des indicateurs, rapprochement avec l'ordonnance et validation juridique.
5. **Continuité et sauvegardes** : preuve de sauvegarde chiffrée, restauration en base jetable, inventaire des migrations et procédure de retour arrière.
6. **Recette fonctionnelle globale** : annonces, profils, messagerie, modération, Owner Center, paiements, notifications et appareils.
7. Présenter les résultats et obtenir la validation de la Phase 1 (conception Superadmin) avant tout changement structurel non déjà autorisé.

## 10. Décision et garde-fous

Conformément à l'article 25 de l'ordonnance, cette actualisation reste dans le périmètre de la **Phase 0 — audit**. Elle n'autorise aucune migration réelle, modification de données, modification Render/Neon, activation commerciale, fusion de PR ou déploiement. Les corrections de code et changements structurels seront présentés avec fichiers, risques, tests, sauvegarde et retour arrière, puis exécutés après validation du périmètre correspondant.
