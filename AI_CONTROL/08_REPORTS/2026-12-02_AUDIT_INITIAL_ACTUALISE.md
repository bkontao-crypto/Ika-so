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
| Types de comptes V1 | Partiel / écart métier à résoudre | le menu Client/Propriétaire/Agence est lu côté navigateur ; la valeur n'est pas envoyée dans POST /auth/register. Le navigateur la convertit en parcours et en displayRole transmis à POST /me/otp ; accounts.requestOtp écrit alors display_role. Aucun champ account_type distinct n'a été constaté. En outre account-category.js déduit AGENCY/PRO_OWNER directement de display_role, alors que l'approbation annonceur est un indicateur distinct : une déclaration Agence peut donc alimenter la catégorie AGENCY avant validation professionnelle. Les effets commerciaux restent limités par les interrupteurs de monétisation actuellement annoncés OFF, mais la règle doit être clarifiée avant activation. |
| MFA | Présent / configuration à vérifier | TOTP et codes de secours, méthodes e-mail/SMS selon configuration ; `MFA_ENCRYPTION_KEY` nécessaire ; réglage `mfa_required` initialisé à false |
| Rôles de sécurité | Présent / contrôle exhaustif restant | USER, MODERATOR, ADMIN, SUPERADMIN ; contrôles serveur `requireStaff` et `requirePermission` |
| Permissions nommées | Présentes / couverture à auditer | migrations 025 et 065 définissent les permissions et les rôles ; le test PostgreSQL permissions-db.test.js vérifie la concordance code/base, les droits par rôle, les octrois temporaires et les permissions non délégables. requireStaff coexiste encore avec requirePermission : la matrice exhaustive des routes reste à établir. Un commentaire de server/lib/permissions.js affirmant que les trois codes de la migration 065 ne sont pas en base est obsolète et contredit la migration 065 et son test. |
| Deux emplacements Superadmin | Partiel / contrôle de données requis | unicité des emplacements PRINCIPAL et SECONDARY ; la migration 093 précise qu'un éventuel surplus de comptes SUPERADMIN reste sans emplacement pour régularisation manuelle |
| Profils et réseau | Présent / à recetter | profils publics, publications, abonnements/follow, équipes, avis et favoris présents |
| Messagerie | Présent mais limité | fils et messages textuels, blocage et signalement ; pièces jointes multimédias et temps réel complet non établis par cet audit |
| Modération et confiance | Présent / audit d'accès à compléter | annonces, signalements, sanctions, justificatifs et journaux présents ; contrôle de chaque route staff à poursuivre |
| Centre Superadmin | Présent / audit fonctionnel à compléter | Owner Control Center, journaux, modules, observatoire et vues analytiques ; données réelles de production non consultées |
| Analytique | Présent / périmètre partiel et volontairement minimisé | événements listés, agrégations et vues ; pas de collecte d'adresse IP ; visitor_id, session_id et country_code restent volontairement null en attendant validation juridique/APDP ; les métriques d'uniques, sessions et pays ne sont donc pas disponibles. Le refus de consentement retire l'association user_id mais n'empêche pas l'événement anonyme, sauf DNT/GPC ou interrupteur de collecte coupé. |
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
| P0-04 | Critique | La migration 093 impose l'unicité des valeurs PRINCIPAL/SECONDARY lorsqu'elles sont renseignées, mais n'impose pas l'existence de deux titulaires ; elle conserve les anciens comptes SUPERADMIN excédentaires avec superadmin_slot = NULL. Or accounts.requireStaff / requirePermission autorisent selon staff_role sans exiger un emplacement. En plus, moderation.setStaffRole protège le dernier compte SUPERADMIN actif (count staff_role), pas le dernier titulaire d'un emplacement : si un surplus historique existe, les deux titulaires PRINCIPAL/SECONDARY peuvent être rétrogradés successivement tant que le compte sans slot reste actif. Il peut alors rester un SUPERADMIN sans aucun emplacement, toujours pleinement privilégié. Le plafond bloque les nouvelles promotions au-delà de deux, mais ne corrige pas les surplus. Les tests actuels vérifient les deux promotions, le troisième refus et une rétrogradation simple, pas ce scénario. | Contrôler les données réelles via procédure autorisée ; décider avec le propriétaire de la régularisation ; protéger le dernier slot titulaire et exiger un emplacement dans toutes les gardes SUPERADMIN ; ajouter des tests avec un surplus historique, rétrogradations successives et refus d'accès du compte sans slot, sans rétrogradation automatique ni suppression |
| P0-05 | Élevée | Le choix Client/Propriétaire/Agence n'est pas transmis à POST /auth/register ni persisté comme account_type. Il est transformé en parcours et en display_role envoyé à /me/otp ; requestOtp écrit display_role. account-category.js classe ensuite directement ce libellé en AGENCY ou PRO_OWNER. Le test `agency-subscriptions-service-pg.test.js` confirme que le rôle affiché Agence suffit aujourd'hui pour ouvrir le parcours d'abonnement, sans approbation agence ; ce comportement peut être voulu, mais le contrat métier n'est pas matérialisé dans un champ `account_type` distinct. | Confirmer si le type déclaré Agence suffit à ouvrir les parcours commerciaux agence ou si une approbation est requise ; persister le choix de compte côté serveur dans un champ métier distinct de `display_role` ; si une vérification est exigée, l'appliquer au niveau des abonnements et avantages. Tester les parcours et la monétisation avant activation |
| P0-06 | Élevée | La porte MFA staffGate retourne immédiatement si MFA_ENCRYPTION_KEY est absente ; si `mfa_required` est déjà vrai en base et que la clé disparaît ensuite, l'obligation configurée ne bloque donc plus les comptes du personnel (fail-open). `server/index.js` autorise le démarrage sans clé absente et `preflight.js` ne vérifie pas cette configuration ; la MFA ne peut pas être activée sans clé, mais une exigence existante peut être contournée par sa suppression. Aucun test ciblé de ce scénario n'a été retrouvé ; l'état production n'est pas vérifié. | Vérifier la clé et le réglage en environnement autorisé ; si `mfa_required=true`, refuser le démarrage ou bloquer les accès privilégiés lorsque la clé manque ; ajouter un test de fail-closed |
| P0-07 | Élevée | Le code garde volontairement visitor_id/session_id/country_code à null dans l'attente d'une validation juridique/APDP ; les indicateurs de visiteurs uniques, sessions et pays sont donc indisponibles. Le refus de consentement anonymise le lien user_id, mais les événements anonymes restent collectés sauf DNT/GPC ou interrupteur OFF. `server/config.js` active la collecte par défaut sauf `ANALYTICS_ENABLED=false`. `Important/ARCHITECTURE_ANALYTICS.md` possède un avertissement de mise à jour qui indique bien « active par défaut » et invalide les mentions anciennes, mais son tableau de statut et des passages plus bas conservent encore les formulations « désactivée par défaut » ; le document reste donc ambigu si son avertissement n'est pas lu. | Faire valider le modèle de collecte et le texte de consentement par le responsable compétent ; corriger la documentation pour distinguer collecte événementielle anonyme, association au compte et identifiants visiteurs/sessions non activés |
| P0-08 | Élevée | Aucune preuve récente d'exécution de sauvegarde distante/restauration n'est présente. Le script restore-check.sh exige une confirmation textuelle mais ne vérifie pas techniquement que RESTORE_TEST_ADMIN_URL pointe vers un serveur jetable ; il crée une base temporaire au nom généré sur le cluster fourni, restaure l'archive puis supprime cette base. Il n'écrase pas la base indiquée dans l'URL, mais une URL de production ferait tout de même restaurer des données sensibles et consommer des ressources sur le cluster de production. Après restauration, il contrôle surtout la présence d'au moins une table, pas les volumes de données métier ni les pièces jointes. | Ne jamais exécuter avant validation de la cible jetable ; renforcer la protection de cible et les contrôles de cohérence (annonces, utilisateurs, justificatifs, médias) avant de considérer la restauration comme recette validée |
| P0-09 | Moyenne | Les tests CI sont verts mais ne remplacent pas les recettes navigateur, Android, SMS, WhatsApp et paiements réels | Organiser une recette contrôlée avec comptes et fournisseurs de test |
| P0-10 | Moyenne | Documentation publique et technique partiellement périmée : README annonce deux dépendances alors que package.json en déclare trois ; plusieurs descriptions de l'authentification et du suivi sont dépassées | Harmoniser README, index du dossier de suivi, cartographie API, audit et procédures |
| P0-11 | Élevée | Le démarrage serveur appelle automatiquement `migrate(db)` ; une mise en production peut donc appliquer les migrations en attente au démarrage | Avant tout déploiement, dresser la liste des migrations en attente, sauvegarder, tester et obtenir une autorisation distincte |
| P0-12 | Élevée | Le rôle MODERATOR possède les permissions `moderation.review` et `moderation.restrict` (ROLE_PERMISSIONS) et la matrice métier lui accorde le droit de restreindre un compte ; cependant `GET /staff/accounts` et `POST /staff/accounts/:id/status` appellent `requireOwnerModule(req, "users")`, et `ownerDelegations.canAccess` n'accorde au MODERATOR que le module `moderation`. `moderation.listAccounts` accepte `moderation.review` (permission MODERATOR) mais son accès au répertoire complet est bloqué par la garde Owner users — cela peut être un choix de confidentialité à confirmer. Plus nettement, `moderation.setAccountStatus` accepte `moderation.restrict` et la règle métier prévoit que MODERATOR puisse restreindre un compte, mais `POST /staff/accounts/:id/status` bloque ce rôle avant le service. | Confirmer la politique d'accès au répertoire des comptes ; pour la restriction, si la matrice reste applicable, autoriser MODERATOR à restreindre un rang inférieur sans lui ouvrir automatiquement le répertoire complet, garder les contrôles ADMIN par délégation users, puis ajouter des tests HTTP positifs/négatifs par rôle |
| P0-13 | Moyenne — décision métier à confirmer | Le code traite volontairement `display_role = 'Agence immobilière'` comme catégorie AGENCY, et `agencySubscriptions.requireAgency` s'appuie sur cette catégorie sans exiger une demande APPROVED. Le test `agency-subscriptions-service-pg.test.js` construit explicitement un compte avec ce seul `display_role` et valide l'achat d'abonnement. Ce comportement est donc couvert par un test et semble correspondre au modèle actuel de compte déclaré ; en outre, `advertiserApplications.decide` ne retire pas `display_role` lors d'un refus ou d'une demande d'informations. Si la vérification professionnelle doit conditionner les avantages agence, un compte refusé peut conserver la catégorie AGENCY. Il ne faut pas le qualifier de faille sans décision métier contraire. | Confirmer si le type déclaré « Agence » suffit pour acheter un abonnement agence, ou si l'approbation documentaire doit être un prérequis ; décider également du traitement de `display_role` en cas de refus. Conserver distincts le type de compte, le rôle d'affichage et le statut de vérification dans le contrat métier. |
| P0-14 | Élevée avant activation paiements | Les tests d'intégration de commandes/paiements utilisent le fournisseur fake ; `test/paydunya-payouts.test.js` couvre les déboursements, mais aucun test dédié n'a été retrouvé pour les adaptateurs checkout CinetPay (`createCinetpayProvider`) et PayDunya (`createPaydunyaProvider`). Les fichiers indiquent qu'ils n'ont pas été testés contre les vrais fournisseurs. | Ajouter des tests avec faux réseau pour création, notification, confirmation API, signature/hash invalide, statut pending, montant différent, doublon, référence inconnue et erreur réseau ; exécuter ensuite une recette fournisseur réelle contrôlée avant activation |
| P0-15 | Élevée avant activation inscription SMS | Le code `accounts.requestOtp` / `verifyOtp` implémente la création, l'expiration, le nombre d'essais, la consommation unique et la vérification du téléphone ; toutefois aucun test existant n'a été retrouvé appelant ces deux méthodes ou vérifiant la table `ika_otp`. `test/rules.test.js` couvre seulement le format +223 et le calcul de limitation ; `test/task-019-username-db.test.js` force directement `phone_verified_at` en base au lieu d'exécuter le parcours OTP. `test/sms-infobip.test.js` couvre l'adaptateur Infobip sur faux réseau ; aucun test dédié Twilio n'a été retrouvé et aucun fournisseur SMS n'a été exécuté en réel. | Ajouter des tests PostgreSQL/API pour code correct/incorrect, expiration, 5 essais, rejeu, numéro déjà pris, échec fournisseur, canal DEMO non vérifié et SMS vérifié ; réaliser ensuite un test SMS contrôlé avant production |
| P0-16 | Élevée — délégations Owner Center | DEC-003, `DELEGABLE_MODULES`, `matrice-owner-center.json` et l'interface `public/js/owner/v-modules.js` présentent des modules comme délégables à ADMIN. Mais `ownerCenter.dashboard` et `ownerCenter.feed` appellent une garde interne `requireStaff(SUPERADMIN)` ; les routes `/staff/owner/overview`, `/crm`, `/report.pdf`, `/premium-funnel`, `/regions`, `/subscriptions`, `/report`, `/pipeline`, `/trends`, `/charts`, `/complaints`, `/marketing`, `/campaigns`, `/monitoring`, `/health` et `/agencies` appellent des méthodes `stats` exigeant `owner.stats`, permission SUPER_ONLY et NON_DELEGABLE. L'attribution d'un module peut donc afficher certains onglets à l'ADMIN, mais les services associés refusent l'appel (403). Le centre utilisateurs (`userCenter`) est une exception : ses méthodes exigent ADMIN et fonctionnent derrière le module users. `test/owner-center.test.js` confirme que les méthodes Owner Center restent SUPERADMIN-only ; `test/permissions-service.test.js` décrit `owner.stats` comme réservé au SUPERADMIN et jamais délégable (56 statistiques) ; `test/delegable-modules.test.js` confirme en parallèle la liste DEC-003. Aucun test ne valide un ADMIN avec délégation de l'un de ces modules. | Décider module par module : soit implémenter réellement les droits ADMIN délégués avec permissions lecture seule et journalisation, soit retirer ces modules des délégations/UI et les déclarer SUPERADMIN-only. Ajouter tests HTTP ADMIN délégué / non délégué pour chaque module retenu |
| P0-17 | Moyenne — cohérence des rôles | `matrice-owner-center.json` indique « Modérateurs et utilisateurs : aucun accès à l'Owner Center ». Pourtant `ownerDelegations.accessFor` renvoie volontairement `modules: ["moderation"]` aux MODERATOR ; `test/owner-delegations-moderator.test.js` confirme qu'ils n'ont aucun autre module Owner. `public/js/owner/main.js` charge le shell dès qu'un module est présent et affiche tout non-SUPERADMIN comme « ADMIN · Modules délégués ». Le comportement de code/test est donc un accès limité au module moderation, mais il contredit la matrice et l'étiquette du rôle est erronée. | Confirmer si le module moderation doit rester dans le shell Owner Center ; si oui, mettre à jour la matrice et afficher le vrai rôle MODERATOR ; sinon, déplacer ce module dans un espace séparé et retirer l'accès du MODERATOR à /staff/owner/access |
| P0-18 | Moyenne — conservation des justificatifs | Plusieurs règles distinctes coexistent : pièces de preuve (`ika_proofs`) 90 jours après décision ; pièces des demandes annonceur un an après décision, renouvelables par le titulaire, purge par `scripts/retention.mjs` uniquement sur commande manuelle ; pièces du badge Étoile `retentionDays=0` par défaut (jusqu'à suppression manuelle), purge par `starBadge.sweep` seulement si le paramètre est supérieur à zéro. Les scripts et commentaires précisent que les durées par défaut restent à valider par un juriste malien. | Faire valider un calendrier de conservation par type de document ; décider si le badge Étoile peut rester à 0/illimité ; définir qui exécute et contrôle les purges manuelles, avec sauvegarde, simulation, audit et preuve d'exécution |

## 6. État GitHub et preuve CI

- Commit `main` audité : `d82556bf11af1bc10626335d8d43328f0b8ad6fa`.
- PR #118 : fusionnée le 02/12/2026 à 04:30:53 UTC.
- PR #121 : fusionnée le 02/12/2026 à 05:25:49 UTC.
- PR #122 : fusionnée le 02/12/2026 à 06:00:55 UTC.
- PR #123 : fusionnée le 02/12/2026 à 06:16:33 UTC.
- PR #124 : fusionnée le 02/12/2026 à 06:24:21 UTC.
- Aucune PR ouverte au moment du contrôle.
- Workflow `46824376638`, job `143265694082`, sur le commit `main` audité : `npm ci`, `stamp-sw:check` et `npm test` réussis ; 846 pass, 0 fail, 0 skipped.
- PR #125 : run `46830646264` terminé avec succès sur le commit documentaire `714c621f` ; installation, contrôle SW et tests réussis. Les mises à jour documentaires ultérieures de la cartographie et du suivi ont avancé le head de la PR ; aucun run n'était encore associé au head le plus récent lors du dernier contrôle.

Les fusions ci-dessus sont des événements GitHub constatés ; ce rapport ne les a pas déclenchées.

## 7 bis. Audit ciblé des permissions — vérifications complémentaires du 02/12/2026

### Éléments confirmés dans le code et les tests
- migrations/065_permissions_contenu_offres_owner.sql ajoute contenu.gerer, offres.tarifs et owner.stats et attribue les droits de rôle correspondants. Le commentaire de server/lib/permissions.js qui affirme que ces codes ne sont pas encore en base est donc périmé.
- test/permissions-db.test.js vérifie la concordance stricte entre ALL_PERMISSIONS, ROLE_PERMISSIONS, les tables PostgreSQL, les permissions non délégables, les octrois temporaires et le retour arrière/réapplication de la migration 065.
- accounts.requirePermission refuse une permission inconnue, un rôle inconnu, un compte USER, un compte banni ou restreint ; il vérifie aussi la porte MFA du personnel.
- Les opérations de personnalisation de l'accueil et du site (lecture staff, aperçu, dépôt d'image, brouillon, publication, pied de page) vérifient contenu.gerer dans server/services/site-header.js. Les opérations de lecture, traitement et suppression des formulaires d'accueil le vérifient dans server/services/home-forms.js.
- L'attribution et le retrait de permissions individuelles sont contrôlés dans server/services/permission-grants.js par permissions.grant, avec motif, cible limitée aux MODERATOR/ADMIN, refus des permissions non délégables et journalisation d'audit.
- Certains services conservent légitimement requireStaff pour des opérations de seuil de rôle (ex. changement de rôle), tandis que d'autres utilisent des permissions nommées. Ce mélange impose une matrice exhaustive avant de conclure à la couverture totale.

### Inventaire actualisé des routes administratives du routeur principal
- Une extraction des blocs complets de `server/routes/index.js` au commit applicatif audité a recensé 215 routes `/staff/*` : 94 GET, 90 POST, 29 PUT et 2 DELETE.
- Classification exclusive des gardes visibles dans le bloc : 69 utilisent `requireOwnerGate`/`requireOwnerModule`, 7 `requireStaff`, 1 `requirePermission`, et 138 `requireUser` avec délégation attendue au service métier. 46 déclarations sont multilignes.
- Les 138 routes authentifiées sans garde métier visible dans le bloc doivent être reliées à leur service et vérifiées individuellement. `requireUser` seul ne constitue pas une autorisation administrative.
- La matrice des 138 routes déléguées et des services appelés est ajoutée dans `docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md` ; la matrice des 77 routes à garde explicite est dans `docs/etape-0/MATRICE_ROUTES_STAFF_GARDES_EXPLICITES_2026-12-02.md`. Elles servent de base à la vérification individuelle, sans valoir validation de chaque garde.
- Contrôles de services confirmés par lecture ciblée : modération, restrictions de compte, décisions et révocations de badges, liste noire, délégations Owner, attribution de permissions, statistiques, monétisation, partenaires, paramètres de sécurité et exports.
- Les routes de files de pièces/alertes reposent sur `requireStaff` (MODERATOR minimum), ce qui correspond à la mission de modération documentaire ; les routes de consultation historique/téléchargement des pièces appliquent aussi la garde du module trust.
- La cartographie historique `docs/etape-0/CARTOGRAPHIE_ROUTES_API_ROLES.md` est datée du 11/11/2026 et affirme que les permissions nommées ne sont pas branchées ; cette affirmation est désormais obsolète. Le nouveau document ne la remplace pas encore et la comparaison exhaustive reste à faire.

### Contrôles restant ouverts
- Établir la liste complète des routes /staff/* et relier chaque route à son contrôle effectif dans le service appelé.
- Vérifier les endpoints qui délèguent la garde au service plutôt qu'à la route, et leurs tests HTTP négatifs (USER, rôle insuffisant, compte restreint/banni).
- Vérifier la correspondance de tous les codes de permission et les migrations effectivement appliquées sur une base de test fraîche ; aucune lecture de la base de production n'est autorisée dans cet audit.
- Vérifier les données réelles des titulaires Superadmin uniquement dans un environnement de test ou via une procédure explicitement autorisée.

## 7 ter. Contrôles complémentaires — Superadmin, MFA et continuité

### Superadmin : distinction entre emplacements et comptes réellement privilégiés
- La migration 093 attribue PRINCIPAL et SECONDARY aux deux plus anciens comptes Superadmin, mais laisse un éventuel surplus avec staff_role = SUPERADMIN et superadmin_slot = NULL.
- moderation.setStaffRole refuse une nouvelle promotion quand deux comptes Superadmin existent déjà. Cependant, accounts.requireStaff et accounts.requirePermission vérifient le rôle et le statut du compte, pas la présence d'un emplacement. Un surplus historique sans emplacement peut donc conserver les droits Superadmin.
- Le test superadmin-mfa-db.test.js vérifie la promotion du deuxième titulaire, le refus d'un troisième et l'unicité des emplacements. Il ne démontre pas qu'un compte historique sans emplacement est privé des routes privilégiées.
- Conclusion : « exactement deux emplacements » est garanti par l'index unique et le plafond de promotion ; « exactement deux comptes pouvant exercer les droits Superadmin » n'est pas encore garanti tant que les surplus historiques ne sont pas contrôlés et régularisés.

### MFA : dépendance à la clé
- mfa.staffGate retourne sans appliquer l'obligation lorsque MFA_ENCRYPTION_KEY est absente. C'est un comportement fail-open documenté pour éviter de bloquer l'inscription/connexion, mais cela signifie que l'obligation MFA ne protège pas le personnel si la clé n'est pas configurée.
- La valeur mfa_required est initialisée à false par migration 093. La configuration réelle de production n'a pas été consultée ; aucune conclusion n'est tirée sur l'état actuellement actif.

### Sauvegarde et restauration : limites des scripts
- scripts/backup.sh réalise un dump PostgreSQL custom, vérifie sa lisibilité, le chiffre avec age, l'envoie vers la destination rclone et vérifie la copie distante. Aucun résultat récent d'exécution n'a été observé.
- scripts/restore-check.sh exige une variable de confirmation explicite, mais ne valide pas techniquement l'identité/environnement du serveur RESTORE_TEST_ADMIN_URL avant CREATE DATABASE puis DROP DATABASE. Une URL de production pourrait donc être fournie par erreur ; ne pas lancer sans cible jetable confirmée.
- Après restauration, le script vérifie la présence de tables, mais ne compare pas les nombres d'annonces, utilisateurs, justificatifs et médias. Une restauration qui s'ouvre ne prouve pas à elle seule la complétude métier.

## 7 quater. TASK-019 — persistance réelle du choix de compte

- Dans public/js/pages/login.js, le formulaire lit bien CLIENT, OWNER ou AGENCY. Le code définit ensuite registrationTarget et registrationDisplayRole : AGENCY devient « Agence immobilière », OWNER devient « Propriétaire direct », CLIENT n'a pas de displayRole.
- Le corps envoyé à POST /auth/register contient name, username, email, password, acceptTerms et dataConsent, mais pas selectedAccountType ni accountType. Le service accounts.register n'accepte pas de champ de type de compte.
- Après création, le navigateur transmet le displayRole à POST /me/otp. accounts.requestOtp valide ce libellé contre OWNER_ROLES puis écrit display_role dans ika_profiles. Ce champ décrit donc le profil affiché et n'est pas un type de compte autonome.
- server/lib/account-category.js déduit la catégorie AGENCY ou PRO_OWNER à partir de display_role. server/services/monetization.js calcule les catégories à partir de ce champ, alors que l'approbation d'une demande annonceur est lue séparément. L'effet exact sur chaque module dépend de la configuration de monétisation ; les interrupteurs commerciaux restent annoncés OFF et aucune activation n'a été effectuée.
- Conclusion : l'interface des trois choix existe et oriente le parcours, mais la décision du propriétaire du 02/12/2026 n'est pas encore matérialisée par un attribut account_type distinct. Le mélange entre intention déclarée, rôle d'affichage et catégorie commerciale doit être clarifié avant activation commerciale ou clôture de TASK-019.

### Analytique et consentement — interprétation corrigée
- server/lib/analytics-events.js documente explicitement que visitor_id, session_id et country_code restent null en attendant l'avis juridique/APDP. Il ne s'agit donc pas d'un champ oublié à remplir immédiatement : c'est une limitation volontaire de minimisation.
- server/services/analytics.js écrit les événements si les deux interrupteurs (environnement et base) l'autorisent et si DNT/GPC ne demandent pas l'arrêt. Le consentement individuel conditionne l'association de l'événement à user_id ; en cas de refus, user_id est nul, mais l'événement anonyme reste enregistré. setConsent(false) anonymise également les événements historiques rattachés à cet utilisateur.
- Important/ARCHITECTURE_ANALYTICS.md indique dans son avertissement que la collecte est active par défaut, mais son tableau de statut et plusieurs sections conservent l'ancien texte « désactivée par défaut ». Cette documentation doit être harmonisée avec le code et la validation juridique ; l'état effectif de production n'a pas été consulté.

## 9 bis. Couverture des tests d'autorisation
- `test/permissions-db.test.js` vérifie les permissions nommées au niveau service/base ; `test/interdictions-http.test.js` couvre un échantillon HTTP (promotion Superadmin, auto-octroi, réglage MFA, accès USER à /staff/permissions), et `test/superadmin-mfa-db.test.js` vérifie les emplacements et la porte MFA.
- Aucun de ces tests ne prouve la couverture HTTP négative des 215 routes /staff/*. Le test d'un compte SUPERADMIN sans emplacement n'existe pas.

## 9 ter. Contradictions documentaires supplémentaires
- `Important/PLAN_ROLES_PERMISSIONS.md` conserve une ancienne formulation du plan de migration 041 indiquant que les Superadmin excédentaires passeraient ADMIN avec leurs droits conservés, tandis que `Important/LIVRAISON_MFA_ETAPE_3_2026-11-25.md` et la migration 093 indiquent qu'un surplus historique reste SUPERADMIN sans emplacement jusqu'à régularisation manuelle. Le comportement effectif observé dans la migration 093 est ce dernier. La politique finale doit être harmonisée sans rétrogradation automatique.
- L'en-tête de `server/services/mfa.js` dit encore que le service n'est pas branché à la connexion ni aux routes (étape 2b), alors que `accounts.requireStaff` et `accounts.requirePermission` appellent `staffGate`, que `createApp` le branche et que les tests de la migration MFA l'exercent. C'est un commentaire obsolète, pas une preuve que la porte MFA est inactive.
- La porte MFA comporte toujours un choix fail-open documenté dans la méthode `staffGate` : sans clé, le personnel n'est pas bloqué. Le risque dépend donc de la présence réelle de la clé en production, non consultée.
- La cartographie historique du 11/11 et l'introduction de `docs/etape-1/MATRICE_DROITS.md` décrivent les permissions nommées comme non branchées ; le code actuel les utilise dans de nombreux services et la suite permissions-db les teste. Le commentaire de `server/lib/permissions.js` affirmant que les codes de la migration 065 ne sont pas en base est également périmé. La nouvelle cartographie du 02/12 doit être la référence de lecture pour cet audit, tout en restant incomplète sur les 138 délégations de routes.

## 9 quater. Contrôle des migrations de sponsoring et du démarrage

- `server/index.js` appelle `migrate(db)` avant de construire les services et d'ouvrir le serveur. Une mise en production peut donc appliquer les migrations en attente au démarrage ; l'état réellement appliqué sur Neon n'a pas été consulté.
- `server/migrate.js` trie les fichiers SQL par nom, enregistre les migrations dans `_migrations`, applique chaque fichier dans une transaction et utilise `pg_advisory_xact_lock(727001)` avec une seconde vérification sous verrou. Une erreur est annotée avec le nom du fichier et interrompt le démarrage.
- Migration 115 : ajout des champs de pause et durée cumulée. Son retour arrière refuse de supprimer les colonnes si une campagne possède déjà un historique de pause.
- Migration 116 : ajout de `pause_reason` et de la table `ika_campaign_automation_events`. Son retour arrière refuse si l'historique d'automatisation existe ou si une campagne porte une cause de pause automatique.
- Ces retours arrière protègent les données métier déjà utilisées. Ils ne prouvent pas que les migrations ont été appliquées en production ni que les scripts ont été exécutés.
- Migration 114 (`114_connexion_identifiant.sql`) : rend `email` nullable, ajoute `username` nullable, impose au moins un identifiant email ou username et un format username de 3 à 24 caractères ; un index unique partiel protège les usernames. Le retour arrière `114_connexion_identifiant_down.sql` refuse si des comptes ont un email NULL, puis supprime la colonne username et rétablit email NOT NULL. Cette migration est donc dépendante des comptes sans e-mail ; son état appliqué en production reste inconnu.

## 9 quinquies. Contrôle ciblé du stockage et de l'accès aux pièces
- `server/lib/file-storage.js` limite les fichiers à JPEG, PNG, WebP et PDF, 2 Mo maximum, et vérifie les signatures binaires (pas uniquement le MIME déclaré). Les contenus sont stockés dans PostgreSQL via `stored_files`, pas sur le disque local Render.
- La route `GET /api/media/:id` délègue à `listings.publicImage` / `readPublicImage`. Les images publiques sont conditionnées par l'état publié/visible/non expiré de l'annonce ou par une référence publique de page ; les images privées sont servies en cache `private, no-store`. Les réponses ajoutent `nosniff` et `Vary: Cookie`.
- Les justificatifs PDF ne sont pas servis par la route image publique. `trust.viewProof` exige un compte staff et écrit un audit `VIEW_PROOF` avant de retourner le contenu ; `advertiserApplications.viewDocument` exige `moderation.review` et écrit `VIEW_APPLICATION_DOCUMENT`.
- Les routes de pièces utilisent la garde de module trust/agencies selon le parcours ; MODERATOR est autorisé pour la revue documentaire conformément à la matrice. Les droits exacts d'accès aux pièces et les journaux n'ont pas été testés en navigateur pendant cette session.
- Conclusion statique : contrôles de type, taille, stockage et accès ciblés présents ; recette dynamique des accès refusés/accordés et de l'absence de fuite reste à réaliser.

## 9 sexies. Contrôle ciblé des paiements et webhooks
- `selectProvider` refuse le fournisseur fake en production. CinetPay et PayDunya ne sont sélectionnés que si leurs clés sont présentes et si `PUBLIC_URL` est HTTPS en production.
- CinetPay : la notification ne fait foi que comme indice ; le serveur appelle `/payment/check` avec la clé API et le site ID, puis utilise le statut et le montant renvoyés par le fournisseur.
- PayDunya : vérifie le hash SHA-512 de la clé maître avec comparaison sûre, puis appelle la confirmation de facture chez le fournisseur ; le statut et le montant de cette confirmation font foi.
- `payments.webhook` exige que les paiements soient activés, vérifie le parseur fournisseur, dédoublonne les événements dans `ika_payment_events` et traite le paiement dans une transaction. Une référence inconnue annule la transaction pour permettre une nouvelle tentative ; le montant différent passe en MISMATCH ; un paiement confirmé est appliqué de façon idempotente.
- Le remboursement administratif exige `payments.manage`, un motif, un paiement PAID et une transaction avec verrou ; les remboursements partiels du fournisseur sont tracés mais non appliqués automatiquement.
- `POST /api/payments/webhook` est public par conception, limité en débit ; les opérations de rapprochement et remboursement sont gardées par Owner Center payments et `payments.manage`.
- Les fichiers CinetPay/PayDunya indiquent explicitement qu'aucun essai réel fournisseur n'a été effectué ; les tests utilisent un faux réseau. Les secrets et l'état effectif de production n'ont pas été consultés. Aucune transaction réelle n'a été créée ou remboursée durant l'audit.

## 9 septies. Contrôle ciblé de l'authentification, sessions et protections HTTP
- Mot de passe : `scrypt` avec paramètres N=16384, r=8, p=1 et sel aléatoire de 16 octets ; le hash factice est calculé si l'identifiant n'existe pas afin de réduire l'énumération temporelle.
- Session : jeton aléatoire de 32 octets ; seule son empreinte SHA-256 est enregistrée ; cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production ; durée 30 jours ; déconnexion supprime la session ; réinitialisation du mot de passe invalide toutes les sessions du compte.
- Authentification : connexion par email, @username ou téléphone uniquement si téléphone vérifié par SMS ; compte BANNED refusé ; la vérification de rang et de permission est relue côté service.
- Réinitialisation : réponse générique même si le compte n'existe pas ; token aléatoire haché, 30 minutes, limite de 3 demandes/heure ; compte banni et canal non disponible n'obtiennent pas de lien ; usage unique et suppression des autres sessions après changement.
- HTTP : en-têtes CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, HSTS en production ; `sameOriginOnly` exige une origine de même hôte lorsqu'elle est présente et du JSON pour les mutations, avec exceptions bornées pour les webhooks de paiement ; corps JSON limité à 3 Mo et webhook formulaire paiement à 32 Ko.
- Limites : limite générale en mémoire par instance (240 requêtes/minute et quota média distinct) ; elle est « best effort » et non partagée entre plusieurs instances. L'OTP possède ses propres limites en base. La configuration réelle TRUST_PROXY et les secrets de production n'ont pas été consultés.
- Aucun test d'intrusion, audit dynamique navigateur, scan dépendances ou essai de contournement CSRF n'a été exécuté pendant cette revue statique.

## 9 octies. Revue ciblée des services délégués — contrôle complémentaire

Lecture statique complémentaire de services appelés par les 138 routes déléguées. Cette tranche confirme des gardes internes sur des méthodes sensibles, mais ne vaut pas validation ligne par ligne des 138 routes.

| Services examinés | Contrôle observé | Conclusion limitée à la lecture effectuée |
|---|---|---|
| `geo` | `getForStaff` exige `requireStaff` (MODERATOR minimum) ; `save` vérifie l'appartenance à l'annonce en SQL et journalise ; le personnel ne modifie pas la géolocalisation | Lecture de modération séparée des droits du propriétaire ; contrôle d'appartenance serveur confirmé. |
| `advertiser-center` | Attribution Premium exige `requireStaff(SUPERADMIN)` | Décision Premium réservée au Superadmin dans le service. |
| `reviews`, `engagement`, `advertiser-profile`, `moderation` | Modération par `moderation.review` ; restriction de compte par `moderation.restrict` ; contrôle de statut/cible et audit dans le service | Gardes métier différenciées ; le blocage MODERATOR constaté sur la route de restriction intervient avant le service. |
| `trust` | Lecture des files par personnel ; décisions par `trust.proof_review`/`trust.agency_badge`, révocation par `trust.badge_remove`, liste noire par `trust.blacklist` | Séparation des droits de lecture et des décisions sensibles confirmée sur les méthodes examinées. |
| `site-header`, `home-forms`, `homepage-settings`, `partners` | `contenu.gerer` | Contrôle présent sur les opérations staff de lecture et de modification examinées. |
| `owner-delegations`, `places`, `owner-center`, `activations` | `requireStaff(SUPERADMIN)` pour délégations, pays/quartiers, centre Owner et activations | Garde Superadmin présente ; conflit avec la liste de modules Owner annoncés délégables traité au P0-16. |
| `permission-grants` | `permissions.grant` et `assertCanGrant` | Vérifie l'acteur, la cible, la délégabilité, le motif et journalise les octrois/retraits. |
| `monetization`, `agency-subscriptions`, `referral`, `referral-journal`, `orders` | Permissions `economie.modules`, `economie.produits`, `economie.tarifs`, `economie.partenaires`, `economie.commissions`, `economie.paiements`, `economie.remboursements` | Contrôles économiques distincts selon la configuration, les tarifs, les commissions, les paiements et les remboursements. |
| `stats` | `analytics.read` pour plusieurs lectures analytiques ; `owner.stats` pour les fonctions Owner et exports | `owner.stats` est SUPER_ONLY/NON_DELEGABLE ; cela explique les refus ADMIN sur plusieurs modules annoncés délégables (P0-16). |
| `alerts` | Gestion des alertes par `requireStaff(ADMIN)` ; modification des plans de boost par `requireStaff(SUPERADMIN)` | Le service applique un seuil plus strict que la garde de route sur certaines actions ; refus final côté service. |

### Précision sur les gardes des réglages Superadmin
- Les routes `GET /staff/superadmin-settings`, `GET /staff/superadmin-settings/:key` et `PUT /staff/superadmin-settings/:key` appellent explicitement `accounts.requireStaff(..., "SUPERADMIN")`. Le relevé de la matrice qui abrège ces appels à `requireStaff` ne signifie pas qu'elles utilisent le seuil par défaut MODERATOR.
- `superadminSettings.get/getAll` n'embarque pas sa propre garde ; la sécurité de ces trois routes repose donc sur la garde explicite au routeur. Ne pas déplacer ces appels ni exposer le service sans conserver ce contrôle.

## 9 octies. Conservation des justificatifs — plusieurs politiques

- `server/lib/retention.js` définit les pièces de preuve `ika_proofs` à 90 jours après décision et les pièces des demandes annonceur à un an après décision, renouvelables par le titulaire. `advertiserApplications.notifyExpiringDocuments` envoie un rappel 30 jours avant échéance ; la suppression des pièces annonceur se fait via `scripts/retention.mjs`, simulation par défaut puis `--apply --confirm=PURGER` après sauvegarde.
- Le badge Étoile utilise une politique distincte dans `server/lib/star-badge-policy.js` : `retentionDays=0` par défaut signifie conservation jusqu'à suppression manuelle ; `starBadge.sweep` purge uniquement si la valeur est supérieure à zéro. Le balayage des expirations est une action manuelle, pas une minuterie.
- Les trois régimes ne sont pas identiques et les commentaires de `server/lib/retention.js` indiquent que les durées par défaut sont à faire valider par un juriste malien. Aucune purge ni simulation de base n'a été exécutée pendant cet audit ; aucune donnée réelle n'a été consultée.
- Conclusion : les garde-fous de suppression (simulation, confirmation explicite, audit) sont présents, mais la politique de conservation des pièces d'identité et la preuve d'exécution régulière restent des décisions opérationnelles/juridiques ouvertes.

## 9 decies. Écart critique de délégation : Premium et badge Étoile

- `ownerDelegations.gate(userId, module)` commence par `accounts.requireStaff(userId, "MODERATOR")`, puis retourne `true` pour tout rôle différent de ADMIN. Un MODERATOR passe donc la garde `requireOwnerGate` quel que soit le module demandé ; le commentaire suppose que les services vérifient ensuite les permissions.
- Les routes `/staff/premium-requests`, `/staff/premium-requests/:id/steps/*`, `/staff/premium-refunds/:id/steps/*` et `/staff/premium-requests/:id/decision` utilisent toutes `requireOwnerGate(req, "payments")`. Les méthodes correspondantes dans `server/services/premium-requests.js` ne font appel ni à `requireStaff`, ni à `requirePermission`, ni à une garde Owner. La méthode `decide` peut approuver une demande et, dans le cas manuel non payé, prolonger `ika_profiles.premium_until` ; elle peut aussi rejeter et ouvrir un suivi de remboursement. Les étapes de remboursement peuvent clôturer ce suivi et notifier l'annonceur.
- Les routes `/staff/star-badge-settings`, `/staff/star-badge-requests/*`, `/staff/star-badge-sweep` et l'accès aux documents utilisent `requireOwnerGate(req, "trust")`. Dans `star-badge.js`, `listForStaff`, `completeStep`, `undoStep`, `decide`, `revoke` et `sweep` n'appliquent pas de permission interne. `saveSettings` et `viewDocument` n'exigent que `requireStaff` sans seuil explicite, donc MODERATOR minimum. Un MODERATOR peut donc lire les dossiers, modifier les réglages du badge, approuver/révoquer un badge, déclencher la purge et lire les pièces.
- Le commentaire de route du badge indique pourtant « superadmin, ou administrateur auquel le module Confiance a été délégué ». La matrice `docs/etape-1/MATRICE_DROITS.md` réserve les décisions Premium/badges à ADMIN sur délégation ou SUPERADMIN, pas au MODERATOR.
- Les tests métier `premium-etapes.test.js`, `premium-certification.test.js`, `premium-remboursement.test.js`, `star-badge.test.js` et `star-badge-pg.test.js` injectent un faux `requireStaff` qui renvoie toujours un profil vide ; ils vérifient les règles métier et l'audit, mais pas les rôles réels ni les refus HTTP. Aucun test HTTP de refus MODERATOR sur ces routes n'a été trouvé dans la revue.
- Qualification : risque d'élévation de privilèges côté personnel, à traiter en priorité critique. L'analyse démontre le chemin d'autorisation dans le code ; elle ne prouve pas qu'un modérateur a déjà utilisé ces routes en production. Aucune donnée ni aucun journal de production n'ont été consultés.
- Correction recommandée, après autorisation applicative : exclure MODERATOR au niveau des routes (par exemple `requireOwnerModule` pour les modules trust/payments) ET ajouter une garde métier interne à chaque méthode de décision/réglage/document. Clarifier avant cela si un ADMIN délégué peut réellement décider Premium/badges ou si ces décisions sont réservées au SUPERADMIN, car `premium.decide` est actuellement SUPER_ONLY alors que la matrice métier indique Admin sur délégation.

## 10. Limites de cet audit

Non réalisés dans cette session :
- connexion à la base de production ou lecture de ses données ;
- vérification de l'état réel des migrations appliquées sur Neon ;
- lecture ou modification des paramètres Render/Neon ;
- déploiement ou contrôle du site après déploiement ;
- envoi de SMS/WhatsApp réel, paiement réel, remboursement réel ;
- parcours navigateur complet ordinateur/Android/iPhone, thèmes clair/sombre et accessibilité ;
- test de charge, test d'intrusion, exercice de restauration à partir d'une sauvegarde distante ;
- lecture exhaustive de chaque ligne des 1 033 chemins du dépôt. L'audit a ciblé les règles, points d'entrée, services, migrations, tests, docs et zones de risque.

## 11. Ordre de traitement proposé après validation du diagnostic

1. **Clôturer la Phase 0 documentaire** : synchroniser `CURRENT_TASK.md`, `LIVE.md`, `Important/SUIVI.md`, backlog et cartographie avec l'état réel de GitHub.
2. **Audit ciblé des comptes et accès** : matrice route par route, permissions nommées, rôles, deux emplacements Superadmin, MFA obligatoire et tests d'isolation.
3. **Clôturer TASK-019** : contrat serveur des trois choix de compte, persistance, OTP Mali, récupération sans e-mail, compatibilité anciens comptes, recette navigateur.
4. **Contrôle analytique et conformité** : consentement, données collectées, exactitude des indicateurs, rapprochement avec l'ordonnance et validation juridique.
5. **Continuité et sauvegardes** : preuve de sauvegarde chiffrée, restauration en base jetable, inventaire des migrations et procédure de retour arrière.
6. **Recette fonctionnelle globale** : annonces, profils, messagerie, modération, Owner Center, paiements, notifications et appareils.
7. Présenter les résultats et obtenir la validation de la Phase 1 (conception Superadmin) avant tout changement structurel non déjà autorisé.

## 12. Décision et garde-fous

Conformément à l'article 25 de l'ordonnance, cette actualisation reste dans le périmètre de la **Phase 0 — audit**. Elle n'autorise aucune migration réelle, modification de données, modification Render/Neon, activation commerciale, fusion de PR ou déploiement. Les corrections de code et changements structurels seront présentés avec fichiers, risques, tests, sauvegarde et retour arrière, puis exécutés après validation du périmètre correspondant.
