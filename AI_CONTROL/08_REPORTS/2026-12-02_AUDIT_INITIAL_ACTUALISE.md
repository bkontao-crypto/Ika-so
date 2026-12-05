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
| P0-05 | Élevée | Le rôle Agence déclaré pouvait ouvrir directement la catégorie AGENCY et les abonnements ; les droits professionnels dépendaient du seul libellé display_role. | Décision propriétaire du 02/12/2026 : Option C. Le compte reste « En attente de vérification » ; AGENCY exige demande AGENCE approuvée + RCCM accepté. Correctifs sur la branche P0 : garde du service d’approbation (trust.agency_badge + agency_verified_at), calcul de catégorie, garde import CSV/XLSX, mesure conservatoire de suspension au dépôt d’un nouveau RCCM (arbitrage propriétaire distinct en attente) et contrôle du justificatif le plus récent. Tests unitaires, service et HTTP ciblés ajoutés ; CI du head à confirmer. La matrice complète des routes professionnelles et la recette navigateur restent ouvertes. |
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
| P0-19 | Critique — élévation de privilèges du personnel | `requireOwnerGate` laisse passer MODERATOR pour tous les modules après `requireStaff(MODERATOR)`. Les routes Premium (`/staff/premium-requests/*`, `/staff/premium-refunds/*`) utilisent cette garde, mais les méthodes staff de `premium-requests.js` ne contrôlent aucun rôle ni permission ; elles peuvent notamment approuver une demande et accorder manuellement du temps Premium. Le hub `/staff/requests-hub`, accessible dès MODERATOR, utilise la même fonction `allowed` pour `agencies` et `payments` : il expose alors les demandes annonceur (nom/e-mail/type/statut) et Premium (nom, mois, payé/non payé, étapes). Les routes badge Étoile utilisent aussi `requireOwnerGate(trust)` ; `star-badge.js` ne protège pas en interne les méthodes de liste, étapes, décision, révocation et purge, tandis que `saveSettings` et `viewDocument` exigent seulement `requireStaff` (MODERATOR minimum). Un MODERATOR peut donc consulter des demandes sensibles, atteindre les décisions Premium, le suivi des remboursements, les réglages et décisions de badge ainsi que les pièces. Les tests métier injectent des faux comptes sans contrôle de rôle ; aucun test HTTP de refus MODERATOR n'a été identifié. | Exclure MODERATOR des routes concernées et ajouter une permission interne par méthode ; clarifier si ADMIN délégué peut décider Premium/badges (la permission `premium.decide` est actuellement SUPER_ONLY) ; ajouter des tests HTTP et services positifs/négatifs par rôle |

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

- `ownerDelegations.gate(userId, module)` commence par `accounts.requireStaff(userId, "MODERATOR")`, puis retourne `true` pour tout rôle différent de ADMIN. Un MODERATOR passe donc la garde `requireOwnerGate` quel que soit le module demandé ; le commentaire suppose que les services vérifient ensuite les permissions. La route `/staff/requests-hub` autorise explicitement MODERATOR et `requestsHub.summary` utilise `allowed` pour filtrer les sections `agencies` et `payments` : à cause de cette garde, le hub expose au modérateur les noms/e-mails/types/statuts des demandes annonceur et les noms, durées, paiements et étapes des demandes Premium.
- Les routes `/staff/premium-requests`, `/staff/premium-requests/:id/steps/*`, `/staff/premium-refunds/:id/steps/*` et `/staff/premium-requests/:id/decision` utilisent toutes `requireOwnerGate(req, "payments")`. Les méthodes correspondantes dans `server/services/premium-requests.js` ne font appel ni à `requireStaff`, ni à `requirePermission`, ni à une garde Owner. La méthode `decide` peut approuver une demande et, dans le cas manuel non payé, prolonger `ika_profiles.premium_until` ; elle peut aussi rejeter et ouvrir un suivi de remboursement. Les étapes de remboursement peuvent clôturer ce suivi et notifier l'annonceur.
- Les routes `/staff/star-badge-settings`, `/staff/star-badge-requests/*`, `/staff/star-badge-sweep` et l'accès aux documents utilisent `requireOwnerGate(req, "trust")`. Dans `star-badge.js`, `listForStaff`, `completeStep`, `undoStep`, `decide`, `revoke` et `sweep` n'appliquent pas de permission interne. `saveSettings` et `viewDocument` n'exigent que `requireStaff` sans seuil explicite, donc MODERATOR minimum. Un MODERATOR peut donc lire les dossiers, modifier les réglages du badge, approuver/révoquer un badge, déclencher la purge et lire les pièces.
- Le commentaire de route du badge indique pourtant « superadmin, ou administrateur auquel le module Confiance a été délégué ». La matrice `docs/etape-1/MATRICE_DROITS.md` réserve les décisions Premium/badges à ADMIN sur délégation ou SUPERADMIN, pas au MODERATOR.
- Les tests métier `premium-etapes.test.js`, `premium-certification.test.js`, `premium-remboursement.test.js`, `star-badge.test.js` et `star-badge-pg.test.js` injectent un faux `requireStaff` qui renvoie toujours un profil vide ; ils vérifient les règles métier et l'audit, mais pas les rôles réels ni les refus HTTP. Aucun test HTTP de refus MODERATOR sur ces routes n'a été trouvé dans la revue.
- `requestsHub.notifyStaff` s'appuie également sur `allowed` pour sélectionner les destinataires : les notifications de modules agences/paiements peuvent être envoyées aux MODERATOR alors qu'elles devraient être limitées aux personnes habilitées.
- Qualification : risque d'élévation de privilèges et de divulgation d'informations internes côté personnel, à traiter en priorité critique. L'analyse démontre le chemin d'autorisation dans le code ; elle ne prouve pas qu'un modérateur a déjà utilisé ces routes en production. Aucune donnée ni aucun journal de production n'ont été consultés.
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


## 13. Complément après décision propriétaire — Option A « Sécurité stricte » (02/12/2026)

### 13.1 Règle métier désormais validée
Le propriétaire valide Option A : un ADMIN consulte et traite uniquement les dossiers relevant des modules et permissions qui lui sont explicitement délégués ; les décisions Premium et les opérations financières sensibles restent réservées au SUPERADMIN. Aucun droit supplémentaire n'est implicite. Les contrôles doivent être côté serveur et testés. Cette décision est enregistrée dans `AI_CONTROL/09_DECISIONS/APPROVALS.md`. Elle autorise la poursuite de l'audit et la documentation, pas les corrections applicatives.

### 13.2 Confrontation du code à la règle
- `server/services/owner-delegations.js` : `gate(userId, module)` appelle `accounts.requireStaff(userId, "MODERATOR")`, puis retourne `true` pour tout rôle différent de ADMIN. Un MODERATOR passe donc la garde quel que soit le module (dont `payments`, `agencies` et `trust`). Seul ADMIN est limité à la liste des modules déléguables et à une délégation enregistrée.
- `GET /staff/requests-hub` exige explicitement le seuil MODERATOR. `requestsHub.summary` s'appuie sur `ownerDelegations.gate` pour les sections agences et paiements ; le comportement observé expose donc au MODERATOR les noms/e-mails/types/statuts des demandes annonceur et des détails de dossiers Premium (durée, paiement, étapes). `notifyStaff` réutilise la même fonction pour sélectionner les destinataires : les notifications des modules agences/paiements peuvent aussi parvenir aux MODERATOR.
- Les routes Premium (liste, étapes, suivi de remboursement et décision) utilisent `requireOwnerGate("payments")`. Les méthodes staff correspondantes de `server/services/premium-requests.js` — `listForStaff`, `completeStep`, `undoStep`, `completeRefundStep`, `undoRefundStep`, `decide` — ne vérifient ni rôle staff, ni permission nommée, ni délégation Owner. Le service peut donc lire les dossiers, valider les étapes, approuver/refuser, accorder manuellement du Premium et clôturer un suivi de remboursement. Le chemin d'accès est démontré statiquement ; aucune utilisation réelle n'est démontrée.
- Conséquence au regard de la nouvelle décision : un ADMIN doté du module `payments` pourrait aussi effectuer la décision Premium, alors que le propriétaire la réserve désormais au SUPERADMIN. Le MODERATOR peut franchir la garde de route et atteindre ces opérations sans délégation, faute de garde service. C'est un écart critique par rapport à la politique validée.
- Pour le Badge Étoile, `star-badge.js` : `listForStaff`, `completeStep`, `undoStep`, `decide`, `revoke` et `sweep` n'appliquent pas de contrôle de rôle/permission dans le service ; `viewDocument` ne fait qu'un `requireStaff` au seuil par défaut. Avec la garde Owner permissive, un MODERATOR peut atteindre les fonctions de traitement et les pièces. La décision Option A réserve explicitement les décisions Premium et opérations financières sensibles au SUPERADMIN ; elle ne tranche pas à elle seule le niveau final des décisions Badge Étoile. La règle métier existante (ADMIN délégué ou SUPERADMIN, jamais MODERATOR) doit être conservée ou confirmée avant correction.
- `starBadge.saveSettings` exige seulement `requireStaff` au seuil par défaut ; le niveau de rôle requis pour modifier les paramètres du Badge Étoile reste à confirmer à partir de la matrice métier et du périmètre canonique des réglages.

### 13.3 Couverture de tests observée
- `test/premium-etapes.test.js`, `test/premium-certification.test.js`, `test/premium-remboursement.test.js`, `test/star-badge.test.js` et `test/star-badge-pg.test.js` utilisent des dépendances de test qui ne vérifient pas les rôles réels (notamment `requireStaff` simulé par un retour générique, ou `accounts: {}`). Ces tests couvrent des règles métier, pas les refus d'accès par rôle.
- `test/interdictions-http.test.js` couvre des interdictions générales pour USER et ADMIN (promotion Superadmin, auto-octroi de permission, réglage MFA, lecture des slots et accès à l'API permissions). Il n'exerce pas les routes Premium/Badge Étoile avec MODERATOR ou ADMIN délégué.
- Aucun test HTTP ciblé démontrant le refus d'un MODERATOR sur Premium/Badge Étoile ou le refus d'une décision Premium par ADMIN délégué n'a été identifié dans les fichiers examinés.
- Les 846 tests réussis cités plus haut proviennent du workflow CI de la base auditée. Aucun nouveau test n'a été exécuté dans cette étape d'audit.

### 13.4 Contrôles à terminer avant toute correction
1. Définir la matrice cible pour chaque opération Premium : lecture, consultation des pièces, validation d'étapes, décision APPROVE/REJECT, attribution manuelle, suivi et clôture de remboursement ; la décision Premium doit rester SUPERADMIN-only selon Option A.
2. Définir séparément la matrice Badge Étoile : lecture, pièces, étapes, décision, révocation, balayage et réglages ; le MODERATOR ne doit pas hériter de droits via la garde générique.
3. Vérifier les routes de demandes annonceur et les notifications par module ; limiter le MODERATOR à son périmètre de modération réellement autorisé.
4. Compléter les tests HTTP positifs et négatifs pour USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation, SUPERADMIN, compte restreint/banni et MFA.
5. Continuer la revue individuelle des 138 routes déléguées. La matrice route→service n'est pas encore une validation exhaustive.

**Statut : audit Phase 0 ouvert. Aucun code, SQL, migration, paramètre ou donnée n'a été modifié. Aucun test dynamique, SMS, paiement, accès production, opération Render/Neon, fusion ou déploiement n'a été effectué par cette étape.**


### 13.5 Délégation des permissions financières et couverture de la garde générique
- `server/lib/permissions.js` classe `premium.decide` dans `SUPER_ONLY`, mais ce code ne figure pas dans `NON_DELEGABLE`. La fonction `can()` autorise donc une permission accordée individuellement à un ADMIN ou MODERATOR si le code n'est pas non délégable ; `assertCanGrant` applique cette même règle. Le contrôle de permission seul ne suffirait donc pas à garantir la décision Premium exclusivement SUPERADMIN.
- `payments.manage` figure dans `ADMIN_ONLY`. Les permissions `economie.paiements`, `economie.remboursements`, `economie.retraits`, `economie.commissions`, `economie.tarifs`, etc. sont présentes dans `ECONOMY_PERMISSIONS`, mais la plupart ne figurent pas dans `NON_DELEGABLE` et peuvent donc être accordées individuellement. Le commentaire du fichier les décrit comme « SUPERADMIN seul ; délégables individuellement, sauf economie.modules », ce qui est contradictoire en apparence et ne satisfait pas automatiquement la nouvelle règle Option A.
- La décision propriétaire réserve les opérations financières sensibles au SUPERADMIN, mais l'inventaire métier exact des codes et actions concernés doit être établi avant correction : ne pas présumer que toute lecture économique ou toute opération financière a le même niveau de sensibilité. Les opérations de retrait, remboursement, paiement, commission, tarification et configuration doivent être mappées individuellement aux permissions existantes, puis la liste non délégable doit être cohérente avec la décision.
- `ownerDelegations.gate` et `ownerDelegations.canAccess` ne sont pas équivalents : `canAccess` limite MODERATOR au module `moderation`, tandis que `gate` retourne `true` pour tout module dès lors que le rôle n'est pas ADMIN. Le test `test/owner-delegations-moderator.test.js` vérifie `canAccess`, mais ne teste pas `gate`. Il ne protège donc pas le chemin utilisé par `requireOwnerGate` et `requestsHub.allowed`.
- Écart fonctionnel distinct : plusieurs modules de `DELEGABLE_MODULES` sont présentés comme délégables, mais les services Owner Center/stats associés exigent `owner.stats`, permission SUPERADMIN-only et non délégable, ou `requireStaff(SUPERADMIN)`. Une délégation UI peut donc afficher un module qui renverra ensuite 403. Les tests existants confirment les contrôles SUPERADMIN des services, mais aucun test ne valide un ADMIN délégué pour chaque module affiché.

**Suite requise :** dresser une table « action sensible → route → service → permission → niveau cible → caractère délégable → test » pour Premium, paiements, remboursements, retraits, commissions, tarification et modules Owner. Cette cartographie doit précéder toute correction et toute modification de la matrice de permissions.


### 13.6 Opérations économiques et permissions réellement requises
- `payments.adminOffers`, `payments.reconcile` et `payments.markRefunded` exigent `payments.manage`. Cette permission figure dans `ADMIN_ONLY` (donc attribuée par défaut à ADMIN) et n'est pas dans `NON_DELEGABLE`. Les routes offres/rapprochement/remboursement utilisent en plus `requireOwnerGate("payments")` : un ADMIN auquel le module payments est délégué peut donc actuellement consulter les offres, rapprocher les paiements et marquer un remboursement.
- `payments.setOffer` exige `offres.tarifs`, classée `SUPER_ONLY` mais absente de `NON_DELEGABLE` ; elle peut donc être accordée individuellement à un ADMIN ou MODERATOR par le mécanisme de permissions.
- Les commandes commerciales : `orders.adminList` et `adminDetail` exigent `economie.paiements`, tandis que `orders.rejectRefund` exige `economie.remboursements`. La résiliation d'un abonnement agence exige également `economie.remboursements`. Ces permissions figurent dans `ECONOMY_PERMISSIONS` et sont accordables individuellement sauf si elles sont ajoutées à la liste non délégable ; le code actuel ne les rend pas non délégables.
- Le pilotage global de la monétisation (`economie.modules`) est déjà non délégable ; la gestion des produits (`economie.produits`) et des tarifs (`economie.tarifs`) peut être accordée individuellement. La modification d'un produit contrôle séparément le droit de tarif lorsqu'un prix change.
- Distinction à conserver dans la future matrice : `orders.rejectRefund` refuse une demande de remboursement (il ne déclenche pas lui-même un transfert d'argent), tandis que `payments.markRefunded` consigne qu'un remboursement fournisseur a été effectué ; `payments.reconcile` expose les totaux, paiements remboursables et rapprochements. La décision Option A ne doit pas être traduite en une interdiction indistincte sans distinguer consultation, préparation, décision, exécution et rapprochement.

**Point de décision à préparer après clôture de l'audit :** fixer, parmi lecture des paiements, rapprochement, paramétrage des tarifs, annulation d'abonnement, rejet d'une demande de remboursement, confirmation d'un remboursement et retrait de fonds, les actions qui doivent être exclusivement SUPERADMIN. Aucun droit n'est modifié pendant l'audit.


### 13.7 Contrôle complémentaire MFA, slots Superadmin et restauration
- MFA : `server/index.js` ne quitte pas le processus si `MFA_ENCRYPTION_KEY` est absente ; il crée le service MFA avec `key: null` et écrit seulement un log informatif `mfa_non_configuree`. `server/app.js` branche ensuite `mfa.service.staffGate` dans `accounts.setStaffGate`. Dans `server/services/mfa.js`, `staffGate(profile)` retourne immédiatement si `!key`, avant de lire `mfa_required`. Le scénario `mfa_required=true` + clé absente reste donc fail-open dans le code examiné.
- Le test PostgreSQL `test/superadmin-mfa-db.test.js` couvre l'obligation MFA avec une clé de test présente, la période de grâce des ADMIN/MODERATOR, et la désactivation interdite. Il ne couvre pas la disparition/absence de la clé alors que `mfa_required=true`.
- Slots Superadmin : `moderation.setStaffRole` sérialise les changements et protège le dernier compte SUPERADMIN actif, mais son comptage porte sur `staff_role='SUPERADMIN'`, pas sur le dernier titulaire d'un emplacement. Le code conserve explicitement un surplus historique sans emplacement (`superadmin_slot = null`). Le test existant vérifie les emplacements et le refus d'un troisième titulaire ; il ne teste pas le compte sans slot comme acteur d'une route Superadmin ni la rétrogradation successive des deux titulaires en présence d'un surplus.
- Restauration : `scripts/restore-check.sh` exige une URL administrative, une identité age et une chaîne de confirmation ; il crée une base temporaire sur le serveur indiqué, restaure, vérifie qu'au moins une table existe, puis tente de supprimer la base temporaire à la sortie. Le script ne vérifie pas techniquement l'identité du serveur ou du cluster comme environnement jetable avant `CREATE DATABASE`, et son contrôle final ne compare pas les volumes métier (comptes, annonces, justificatifs, médias). Il ne faut pas l'exécuter pendant l'audit ni avec une URL non vérifiée.
- Aucun script de sauvegarde/restauration n'a été exécuté ; aucune connexion à une base réelle, aucun contrôle Render/Neon, aucun test MFA supplémentaire et aucune donnée de production n'ont été consultés.


### 13.8 Routes staff protégées par rôle, mais sans délégation de module
- `GET /staff/alerts`, `POST /staff/alerts/:id/suspend` et `GET /staff/boost-plans` n'appellent pas `requireOwnerGate` ni `requireOwnerModule`. Le service `alerts.js` exige seulement `accounts.requireStaff(actorId, "ADMIN")` pour `listAll`, `suspend` et `plans`. Tout ADMIN y a donc accès par rang, sans délégation explicite d'un module. La modification des formules `savePlan` reste SUPERADMIN-only.
- `GET /staff/moderation-audit` et `GET /staff/moderation-audit.pdf` exigent seulement `requireStaff(ADMIN)` dans la route ; `moderationAudit.list` ne fait pas de garde interne. Le code ne demande pas la permission nommée `audit.read` et ne vérifie pas une délégation de module avant de renvoyer le journal.
- `GET /staff/rules` exige seulement `requireStaff(ADMIN)` pour lire les conditions officielles et l'état de préparation WhatsApp ; l'écriture `saveOfficial` est bien SUPERADMIN-only dans le service. La séparation lecture/écriture est donc différente.
- Les routes `/staff/partners*`, les formulaires de la page d'accueil et la personnalisation du site utilisent `contenu.gerer` dans leurs services. Cette permission figure dans `ADMIN_ONLY` et est donc présente par défaut pour chaque ADMIN ; ces routes n'appliquent pas en plus une délégation de module Owner.
- Ces protections ne sont pas nécessairement des failles si le propriétaire souhaite conserver un socle de droits ADMIN par rôle. Elles ne correspondent toutefois pas à une règle « chaque module doit être explicitement délégué » si cette règle est appliquée à l'ensemble du personnel. La décision Option A doit donc être traduite en une matrice claire distinguant : permissions de base du rôle ADMIN, délégations Owner par module et permissions individuelles accordées par le SUPERADMIN.
- `test/staff-routes-guard.test.js` vérifie que les routes staff refusent les visiteurs non connectés et qu'une garde de rôle existe dans la route ou le service. Il ne vérifie pas que l'ADMIN possède une délégation Owner, qu'une permission est individuellement accordée, ni que le rôle est autorisé pour chaque opération sensible.

**À clarifier avant correction :** le socle actuel `ROLE_PERMISSIONS.ADMIN` (notamment `contenu.gerer`, `payments.manage`, `analytics.read`, `audit.read`) reste-t-il accordé automatiquement à tout ADMIN, ou chaque permission doit-elle être accordée explicitement par le SUPERADMIN en plus du rôle ? Aucun changement de droits n'est appliqué pendant l'audit.


### 13.9 Contrôle des candidatures annonceur, justificatifs et modération de confiance
- Les routes `/staff/advertiser-applications`, `/:id/decide` et `/:id/documents/:documentId` passent par `requireOwnerGate("agencies")`. La garde Owner actuelle accepte MODERATOR ; le service `advertiser-applications.js` vérifie ensuite `moderation.review`, permission attribuée au MODERATOR. En conséquence, un MODERATOR peut lister les candidatures, ouvrir leurs documents et décider ACCEPT/REFUSE/NEED_INFO. C'est un droit effectif du modèle actuel, pas une élévation démontrée. Il faut le confronter à la matrice métier : les fonctions de modération peuvent inclure la vérification de dossiers annonceur, mais l'accès aux pièces professionnelles doit être explicitement confirmé.
- Pour les justificatifs immobiliers, `trust.proofQueue`, `proofHistory` et `viewProof` utilisent `requireStaff(staffId)` sans code de permission spécifique ; le niveau par défaut est MODERATOR. `decideProof` exige en plus `trust.proof_review`, attribuée au MODERATOR ; la décision de badge d'agence exige `trust.agency_badge`, attribuée à ADMIN. Le modèle sépare donc les décisions de vérification foncière (MODERATOR possible) et le badge agence (ADMIN), mais l'ouverture des pièces est protégée seulement par le rang de personnel. Ce périmètre de consultation doit être documenté comme donnée sensible et testé contre les rôles.
- `/staff/trust` ne contient pas de garde de route explicite ; toutefois chaque service appelé applique sa propre garde (`requireStaff` ou `requirePermission`). La route n'est donc pas une absence totale de contrôle ; elle dépend de la cohérence de chaque méthode appelée.
- `trust.closeAlert` et `trust.dismissCommentReports` appliquent `requireStaff` au niveau service ; `engagement.dismissUserReports` et `advertiserProfiles.setImagesHidden` exigent `moderation.review`. Les appels sont faits avec une session authentifiée et les contrôles service sont présents.
- `discover.dismissAccountReports` ne comporte pas de garde interne, mais le seul appel identifié est après `moderation.setAccountStatus` dans la route `POST /staff/accounts/:id/status`, dont la route impose `requireOwnerModule(users)` et le service exige `moderation.restrict`. Aucun endpoint autonome vers cette méthode n'a été identifié. À surveiller si elle est réutilisée.
- `advertiserCenter.grantPremium` est correctement protégé par `requireStaff(SUPERADMIN)`, indépendamment de la route ; il ne présente pas le même défaut de garde que `premium-requests.js`.

**Tests à ajouter/compléter :** matrice HTTP par rôle pour candidatures et documents agence, justificatifs fonciers, badge agence, fermeture d'alertes, masquage de profil, clôture de signalements et octroi manuel Premium. Vérifier que l'accès aux pièces est refusé aux rôles non habilités et que chaque décision est journalisée. Les tests dynamiques ne sont pas exécutés pendant cette revue.


### 13.10 Vérification ciblée de la couverture des tests par rôle
- test/advertiser-applications.test.js utilise volontairement un profil MODERATOR autorisé par requirePermission et couvre la décision d'une candidature, la demande d'informations et l'ouverture d'un document ; le compte USER est refusé. Cela confirme que l'accès MODERATOR aux candidatures et pièces annonceur est intentionnel dans les tests existants, et non un accès accidentel démontré. Le point reste à conserver explicitement dans la matrice de rôle.
- test/permissions-service.test.js vérifie la parité requirePermission / requireStaff pour les niveaux testés, le rôle MODERATOR pour trust.proof_review, le rôle ADMIN pour trust.agency_badge, ainsi que les refus sur les permissions non délégables. Ces tests valident la matrice du service, mais ne testent pas la chaîne HTTP complète ni la garde Owner.
- test/staff-routes-guard.test.js teste toutes les routes /staff/* contre une absence de session (401) et réalise une vérification statique de présence d'une garde de rôle dans la route ou le service. Il ne crée pas les profils MODERATOR/ADMIN/SUPERADMIN et ne prouve donc pas les refus ou autorisations propres à chaque route.
- Aucun test HTTP complet par rôle n'a été identifié pour les routes Premium/Badge Étoile, les délégations Owner, le hub des demandes, les paiements et les accès aux fichiers justificatifs. Les tests service simulant requireStaff ou requirePermission ne remplacent pas cette preuve intégrée.
- CI : au moment d'un premier contrôle, le head de la PR #133 ne présentait pas de workflow. Après la mise à jour finale du head (`420100f1`), le workflow GitHub Actions `tests` n°2278 a démarré et était EN COURS au dernier contrôle ; résultat non encore disponible. Le résultat CI vert de 846 tests cité au §1 concerne le commit de base audité et ne doit pas être présenté comme un résultat sur la tête actuelle de PR #133. Aucun test n'a été lancé manuellement pendant cette étape.

**Conclusion de couverture :** les tests unitaires de permissions et candidatures sont utiles et cohérents avec les rôles prévus, mais la couverture de bout en bout route → garde Owner → service → permission → réponse HTTP demeure insuffisante pour clore l'audit d'accès staff.


### 13.11 Cartographie approfondie des opérations du programme économique
- Le service referral.js confirme les droits suivants : adminOverview et saveSettings exigent economie.partenaires ; saveRate exige economie.tarifs ; decidePartner exige economie.partenaires ; decideCommission et decideDispute exigent economie.commissions. Les routes staff correspondantes passent seulement l'identifiant connecté ; le contrôle effectif est donc celui du service.
- decideCommission modifie le statut d'une commission (VALIDATED/BLOCKED/CANCELLED/PENDING), enregistre l'acteur et synchronise le journal financier dans la même transaction via journal.sync. Il s'agit d'une action à effet financier et non d'une simple consultation. Or economie.commissions est individuellement délégable selon NON_DELEGABLE actuel. Un ADMIN ou MODERATOR à qui ce code est accordé peut donc décider des commissions et déclencher la synchronisation du solde.
- decideDispute peut réattribuer un prospect, annuler une attribution antérieure, bloquer des commissions en attente et réouvrir une commission à l'étude. Il exige le même code economie.commissions et peut donc produire des effets sur les commissions.
- decidePartner permet d'approuver, refuser, suspendre ou rétablir un apporteur ; cette opération est commerciale et de confiance, pas un transfert de fonds direct. Elle exige economie.partenaires, code délégable.
- saveRate modifie le barème de rémunération des apporteurs ; il exige economie.tarifs, code délégable, avec confirmation explicite lors de l'activation d'un taux. Cette action change les conditions économiques futures.
- adminOverview et saveSettings exigent economie.partenaires. adminOverview expose les apporteurs, barèmes, commissions et contestations ; saveSettings modifie la durée d'attribution et le règlement du programme.
- Le journal referral exige economie.commissions pour son état et son activation. Les méthodes orders.adminList/adminDetail exigent economie.paiements (lecture des commandes, montants et paiements), rejectRefund exige economie.remboursements. agencySubscriptions.cancel exige aussi economie.remboursements ; adminPlans/updatePlan exigent economie.produits.
- Les méthodes payments.adminOffers, reconcile et markRefunded exigent payments.manage. Ce code est attribué par défaut au rôle ADMIN, indépendamment d'une délégation Owner de module ; les routes /staff/offers, /staff/payments/reconcile et /staff/payments/:id/refund ajoutent requireOwnerGate(payments), mais le service ne vérifie pas séparément que le rôle est SUPERADMIN. Avec un ADMIN qui a la délégation Owner payments, la permission de rôle payments.manage suffit pour rapprocher les paiements et marquer un remboursement.
- setOffer exige offres.tarifs, permission SUPER_ONLY dans ROLE_PERMISSIONS mais absente de NON_DELEGABLE ; elle peut donc être accordée individuellement à un ADMIN ou MODERATOR. Cela contredit le principe « décisions et opérations financières sensibles exclusivement SUPERADMIN » si le paramétrage des tarifs est compris dans ce périmètre.

**Écart concret avec Option A :** la politique validée réserve les opérations financières sensibles au SUPERADMIN, mais le modèle courant laisse certaines actions à effet financier ouvertes à ADMIN par rôle (payments.manage) ou à ADMIN/MODERATOR par délégation individuelle (economie.commissions, economie.remboursements, offres.tarifs). Avant correction, il faut distinguer explicitement : consultation des dossiers, modification de catalogue, paramétrage de tarifs, décision de commission, rejet de remboursement, rapprochement et confirmation d'un remboursement fournisseur. Aucune permission n'a été modifiée.


### 13.12 Revue ciblée du Monetization Manager et des opérations de sauvegarde
- Le service `server/services/monetization.js` confirme une séparation importante : `overview`, `setGlobal`, `setModule`, `setCategory`, `setCountry` et `simulate` exigent `economie.modules`. Ce code figure dans `NON_DELEGABLE` ; ces commandes de pilotage global de la monétisation restent donc réservées au SUPERADMIN, conformément à la politique Option A.
- Le catalogue commercial utilise un périmètre différent : `products`, `saveProduct` et `setProductActive` exigent `economie.produits`, qui figure dans `ECONOMY_PERMISSIONS` mais pas dans `NON_DELEGABLE`. Cette permission peut donc être accordée individuellement à un ADMIN ou MODERATOR. Dans `saveProduct`, toute création ou modification du prix, du taux, du mode tarifaire ou de la devise exige en plus `economie.tarifs`, elle aussi individuellement délégable. Un personnel non-SUPERADMIN disposant des deux droits peut donc modifier des paramètres de prix ; avec `economie.produits` seul, il peut consulter/modifier les autres éléments du catalogue et activer/désactiver un produit.
- Cette distinction évite de qualifier à tort tout le Monetization Manager de vulnérable : les interrupteurs globaux sont correctement SUPERADMIN-only, mais la gestion du catalogue et les tarifs restent délégables. Il faut décider si la création/activation de produits et les modifications de prix entrent dans les « opérations financières sensibles » couvertes par Option A ; en attendant, aucun droit n'est changé.
- Les méthodes `stats.autoBackupNow`, `listBackups` et `verifyBackup` exigent `owner.stats`, permission SUPER_ONLY et NON_DELEGABLE. Les routes correspondantes ont `requireUser` au niveau HTTP, mais le service constitue une garde effective SUPERADMIN. `verifyBackup` vérifie l'intégrité d'une archive déjà produite (présence, empreinte et lisibilité) ; cela ne vaut pas restauration réelle. Aucun script de sauvegarde/restauration n'a été exécuté pendant cet audit.
- Le test PostgreSQL `test/agency-subscriptions-service-pg.test.js` utilise le compte bootstrap SUPERADMIN pour les réglages de monétisation, la gestion des plans et l'activation de campagnes ; il teste aussi qu'un ADMIN ne peut pas réactiver une campagne modérée. Il ne couvre pas l'octroi individuel de `economie.produits`/`economie.tarifs` ni les refus HTTP sur les routes du catalogue.

**Conclusion complémentaire :** les contrôles de sauvegarde et les interrupteurs de monétisation globale respectent le périmètre SUPERADMIN ; le catalogue commercial et la tarification constituent une frontière de délégation à préciser au regard d'Option A. La revue reste statique et ne remplace pas des tests HTTP par rôle.


### 13.13 Vérification complémentaire : sanctions, délégations Owner et octrois individuels
- **Sanctions de comptes — garde métier présente, accès route trop restrictif pour MODERATOR :** `moderation.setAccountStatus` exige `moderation.restrict`, interdit l'auto-sanction, exige un motif pour les statuts défavorables, limite une durée explicite à 10 ans, et applique `assertCanSanction`. La règle interdit de sanctionner un rang égal ou supérieur ; un MODERATOR ne peut pas bannir (BANNED réservé au rang ADMIN ou supérieur). Cependant la route `POST /staff/accounts/:id/status` exige aussi le module Owner `users`, que `ownerDelegations.canAccess` ne donne pas au MODERATOR. Le rôle autorisé par la matrice est donc bloqué avant d'atteindre le contrôle métier : refus indu, pas élévation de privilège. Aucun test ciblé de bout en bout sur ce parcours n'a été retrouvé dans la recherche de tests.
- **Owner Center — délégation affichée mais service strict :** `owner-center.js` définit une garde interne `requireStaff(SUPERADMIN)`. Les lectures, traces et exports reposent sur cette garde ; `exportConnections` réutilise `connections`, et les exports de flux protègent l'appel par la même garde. Les consultations et exports sensibles sont journalisés. Un ADMIN auquel un module Owner est délégué peut donc voir le module dans le menu, mais les méthodes du service concernées répondent 403. C'est une incohérence entre catalogue/UI de délégation et exécution, non une preuve d'accès indu. Le choix à retenir est soit d'implémenter un sous-ensemble lecture seule réellement délégable, soit de retirer ces modules de la délégation et de l'indiquer clairement.
- **Octrois individuels :** `permission-grants.js` réserve list/grant/revoke à `permissions.grant`, contrôle la cible (ADMIN/MODERATOR), interdit l'auto-octroi et les permissions non délégables, impose un motif, permet une échéance de 1 à 365 jours ou une attribution sans échéance, et journalise octroi/retrait dans une transaction. Les droits hérités du rôle ne sont pas retirés par un octroi individuel. `test/permission-grants.test.js` couvre notamment l'expiration et le renouvellement d'une attribution. La liste `NON_DELEGABLE` actuelle ne protège cependant que cinq codes ; elle ne suffit donc pas à garantir Option A pour toutes les permissions à effet financier déjà identifiées en §13.11–13.12.
- **Slots SUPERADMIN :** le service empêche la création d'un troisième titulaire lors d'une nouvelle promotion et protège le dernier compte SUPERADMIN actif. Mais les gardes générales vérifient le rôle/statut, pas la présence d'un slot ; un compte historique SUPERADMIN avec `superadmin_slot = NULL` peut encore exercer les droits. Le test `superadmin-mfa-db.test.js` confirme qu'un surplus historique sans emplacement peut exister ; le scénario d'accès privilégié de ce surplus n'est pas couvert par un test négatif.
- **Limite de preuve :** cette revue est statique. Aucun test HTTP dynamique, aucune base de production et aucune opération de restauration n'ont été exécutés dans cette étape.

**Priorités confirmées :** (1) sécuriser la correspondance entre les deux slots et les comptes réellement autorisés SUPERADMIN ; (2) rendre cohérentes les délégations Owner, les routes et les services ; (3) appliquer Option A à chaque permission financière, y compris les octrois individuels ; (4) ajouter des tests HTTP positifs et négatifs par rôle sur les parcours de sanction, d'export, de paiement et de délégation.


### 13.14 Journal de sécurité Owner : garde effective et délai de désactivation
- Les routes HTTP `GET/PUT /staff/owner/security-log` n'appliquent que `requireUser` dans le routeur, mais les méthodes `ownerCenter.securityLogStatus` et `setSecurityLog` appellent toutes deux la garde interne SUPERADMIN. Aucun accès ADMIN/MODERATOR n'est donc démontré par ces routes malgré l'absence de garde explicite au routeur.
- `setSecurityLog` écrit le réglage et l'événement d'audit dans une transaction, puis invalide le cache local. `recordSecurity` ne journalise que REGISTER, LOGIN, LOGIN_FAILED et LOGOUT ; il n'enregistre pas d'adresse IP, d'e-mail ou d'agent utilisateur brut. Le réglage est mis en cache jusqu'à 60 secondes par instance : l'arrêt du journal peut donc avoir un délai résiduel maximal d'environ une minute sur les autres instances/lectures déjà mises en cache.
- La lecture du statut présente l'option comme activée si aucun réglage explicite `false` n'existe. Les erreurs d'écriture du journal sont traitées en meilleur effort et consignées en avertissement, sans interrompre le parcours d'authentification. Ce choix de disponibilité doit être documenté comme limite de preuve : un journal de sécurité ne constitue pas une piste exhaustive garantie.
- Conclusion : contrôle administratif de configuration réservé au SUPERADMIN et changement journalisé ; le comportement asynchrone/cache et le caractère « meilleur effort » doivent être pris en compte dans les procédures d'incident et la définition de la couverture attendue. Aucun test dynamique n'a été lancé dans cette revue.


### 13.15 Revue ciblée : commandes, tarifs d'agence, remboursements et pièces privées
- **Formules d'abonnement agence — prix modifiable avec le droit catalogue :** `server/services/agency-subscriptions.js::updatePlan` vérifie uniquement `economie.produits`, puis met à jour dans la même opération les avantages, le prix mensuel (`monthlyAmount`) et l'état actif du plan ainsi que le produit commercial lié. Or `server/lib/permissions.js` place `economie.produits` et `economie.tarifs` dans `ECONOMY_PERMISSIONS`, mais ne les inclut pas dans `NON_DELEGABLE`. Un ADMIN/MODERATOR auquel `economie.produits` a été accordé peut donc modifier le prix d'un plan d'agence sans posséder `economie.tarifs`. C'est un écart direct avec l'intention Option A si la tarification est considérée comme opération financière sensible. Aucun droit n'a été changé.
- **Commandes et remboursements commerciaux :** les routes `GET /staff/economy/orders` et `GET /staff/economy/orders/:id` n'appliquent pas `requireOwnerGate`, mais les méthodes `orders.adminList/adminDetail` exigent `economie.paiements`. Elles exposent les noms des clients, commandes, montants, moyens/prestataires, dates de paiement et historique. `POST /staff/economy/orders/:id/reject-refund` exige `economie.remboursements` et permet de refuser une demande de remboursement. Ces deux permissions économiques ne sont pas dans `NON_DELEGABLE` et peuvent être attribuées individuellement. À qualifier dans la matrice : consultation financière/confidentialité et décision de remboursement doivent être séparées ; sous Option A, la décision financière sensible doit être SUPERADMIN-only.
- **Paiement direct / rapprochement :** `GET /staff/payments/reconcile` et `POST /staff/payments/:id/refund` combinent `requireOwnerGate("payments")` et le contrôle service `payments.manage`. Cette permission est ADMIN_ONLY, mais n'est pas dans `NON_DELEGABLE` ; la délégation du module payments peut donc ouvrir le rapprochement et le marquage d'un remboursement à un ADMIN. La route `POST /staff/offers/:id` utilise `offres.tarifs`, classée SUPER_ONLY mais absente de `NON_DELEGABLE`, ce qui permet aussi un octroi individuel à un rôle inférieur. Ces écarts recoupent §13.11 et doivent être résolus dans une matrice action-par-action, sans supposer que la garde Owner suffit.
- **Pièces privées :** la route de lecture des pièces annonceur applique `requireOwnerGate("agencies")`, puis `viewDocument` exige `moderation.review` et journalise `VIEW_APPLICATION_DOCUMENT`. Comme le filtre Owner `gate` autorise le niveau MODERATOR, ce rôle peut lire les pièces lorsque le contrôle métier `moderation.review` est satisfait ; ce comportement est cohérent avec les tests/constats §13.9, mais doit être confirmé comme politique de confidentialité. Les justificatifs fonciers suivent `requireOwnerGate("trust")` puis `requireStaff` et un droit de décision par type de pièce ; l'ouverture est journalisée par `VIEW_PROOF`.
- **Exports Owner :** les routes CSV/PDF de rapports appellent les services `stats.listingsReportCsv`, `listingsReportPdf` et `ownerExportCsv`, qui exigent `owner.stats`. Cette permission est SUPER_ONLY et NON_DELEGABLE ; aucun accès indu n'est démontré par ces exports dans le code statiquement inspecté. La garde service est donc effective malgré l'absence de garde explicite sur ces routes.
- **Tests et limites :** les recherches ciblées n'ont pas identifié de tests HTTP par rôle couvrant `updatePlan` avec octroi individuel de `economie.produits`, la lecture des commandes par ADMIN/MODERATOR, ou les refus/accords de remboursement via le parcours route→service. Aucun test dynamique n'a été lancé. Les conclusions sont statiques et doivent être confirmées par tests HTTP dédiés avant toute correction.

**Actions de diagnostic à inscrire avant Phase 1 :** (1) décider si `economie.produits` doit être scindé de la tarification pour `updatePlan` ; (2) séparer consultation des commandes et décision de remboursement ; (3) verrouiller les permissions financières sensibles conformément à Option A, y compris les octrois individuels et les modules Owner ; (4) confirmer explicitement le périmètre MODERATOR pour les pièces annonceur et foncières ; (5) ajouter tests HTTP négatifs/positifs pour chaque rôle et chaque route. Aucun changement applicatif ou SQL n'a été effectué.

### 13.16 Consolidation finale de l'inventaire et contre-vérification des routes sensibles

#### Inventaire rapproché
- Le routeur principal contient **215 déclarations staff** : **138 routes** à contrôle délégué au service et **77 routes** avec garde explicite dans le bloc de route. Les deux matrices de `docs/etape-0/` couvrent ensemble cet inventaire. Le rapprochement automatique retrouve 214 chemins littéraux et une route de connexion d'activité construite dynamiquement avec un segment de format.
- Cette cartographie concerne `server/routes/index.js` uniquement ; elle ne prouve pas l'absence d'autres routeurs. Aucune comparaison avec le déploiement Render n'a été faite.

#### Services délégués : contrôles confirmés
- Géolocalisation staff : `requireStaff` et contrôles de compte/publication ; gestion des pays/quartiers : garde interne SUPERADMIN.
- Personnalisation du site, pied de page, page d'accueil, formulaires et partenaires : permission `contenu.gerer` côté service. Alertes sauvegardées : ADMIN ; modification des plans de boost : SUPERADMIN.
- Délégations et octrois de permissions : SUPERADMIN / `permissions.grant`, contrôles de cibles et journalisation. La liste `NON_DELEGABLE` reste insuffisante pour la politique financière Option A.
- Owner Activity : garde interne SUPERADMIN. Exports PDF/CSV des annonces : méthode commune `listingsReportRows` protégée par `owner.stats`. Les opérations Owner de statistiques, sauvegardes, paramètres, diffusions, newsletters, incidents, réclamations et campagnes vérifient `owner.stats`; les vues analytiques annonceurs utilisent `analytics.read`.
- Avis, commentaires, images de profils et signalements : `moderation.review`. Les opérations de confiance ont des contrôles de rang ou de permission selon l'action.
- Ces contrôles confirment plusieurs protections côté service, mais ne remplacent pas des tests HTTP positifs/négatifs sur toutes les routes.

#### Risques critiques confirmés dans les routes explicites
- **Premium :** `ownerDelegations.gate` autorise un MODERATOR à passer `requireOwnerGate("payments")`. Les méthodes staff de `premium-requests.js` (liste, étapes, remboursements, décision) n'ont pas de garde interne de rôle/permission. Le MODERATOR qui passe cette garde peut consulter et traiter les dossiers, décider APPROVE/REJECT et accorder manuellement une durée Premium selon les règles du service. C'est incompatible avec la décision Premium réservée au SUPERADMIN.
- **Badge Étoile :** `listForStaff`, `completeStep`, `undoStep`, `decide`, `revoke` et `sweep` n'ont pas de garde interne ; `saveSettings` et `viewDocument` demandent seulement `requireStaff` au seuil MODERATOR. La route `requireOwnerGate("trust")` laisse passer MODERATOR. Ce rôle peut donc consulter des dossiers/pièces, modifier les réglages, approuver/révoquer et lancer le balayage qui peut purger les pièces échues. Risque critique toujours non corrigé.
- **Hub des demandes :** `requestsHub.summary` utilise `ownerDelegations.gate` pour les sections agencies/payments ; MODERATOR peut donc recevoir des données nominatives des demandes annonceur et Premium. Le même filtre peut inclure les modérateurs dans les notifications de ces modules.
- **Paiements :** `payments.reconcile` et `markRefunded` exigent `payments.manage`, droit ADMIN_ONLY mais absent de `NON_DELEGABLE`. Un octroi individuel à MODERATOR est donc techniquement possible. `offres.tarifs` est classé SUPER_ONLY mais reste également accordable individuellement.
- **Paramètres Superadmin :** les routes staff GET/PUT contrôlent explicitement SUPERADMIN ; la route publique n'expose qu'une vue filtrée `publicView`.
- Les constats §13.5–13.15 restent valables : surplus SUPERADMIN sans slot possible, MFA fail-open si clé absente, permissions financières délégables, modification du prix d'un plan agence avec `economie.produits`, incohérences de modules Owner et refus du MODERATOR sur certaines routes de restriction.

#### Tests et niveau de preuve
- Le workflow GitHub Actions **tests n°2306** sur le head `b9d42a4f86c2c60b032630d300a85732fd59c588` a réussi : `npm ci`, `npm run stamp-sw:check`, `npm test` ; **848 tests réussis, 0 échec, 0 ignoré**.
- Ce résultat valide le pipeline automatique sur ce commit, mais ne prouve pas que chaque route staff a un test HTTP par rôle. Les tests HTTP Premium, badge, hub, paiements, pièces, délégations et comptes SUPERADMIN sans slot restent à ajouter/exécuter.
- Aucun test manuel navigateur, aucun test sur Render, aucun accès Neon/production, aucune restauration réelle, aucune migration exécutée dans cette phase.

#### Conclusion de Phase 0
- **Diagnostic statique consolidé :** inventaire de 215 routes rapproché ; principales gardes de services revues ; risques critiques identifiés et priorisés ; CI réussie sur le head indiqué.
- **Phase 0 non validée comme recette de sécurité complète :** les écarts critiques subsistent dans le code et les tests HTTP par rôle ne couvrent pas l'ensemble des routes. Audit de production et restauration réelle hors périmètre autorisé.
- **Aucune correction applicative, SQL, migration, donnée, configuration Render/Neon, fusion ou mise en production n'a été effectuée.** PR #133 demeure un brouillon non fusionné.

#### Plan de remédiation proposé après autorisation distincte
1. **P0 —** Fermer les voies MODERATOR vers Premium, badge Étoile et sections sensibles du hub par des gardes serveur cohérentes route + service ; séparer traitement, décision finale et accès aux pièces.
2. **P0 —** Appliquer Option A aux permissions financières : rendre non délégables les droits sensibles, empêcher les octrois individuels contradictoires et scinder catalogue, tarifs, remboursements et rapprochement.
3. **P0 —** Verrouiller les deux emplacements SUPERADMIN : exiger un slot valide pour les privilèges et prévoir une régularisation contrôlée des comptes historiques sans slot, sans rétrogradation automatique.
4. **P1 —** Corriger les incohérences de délégation Owner et de restriction des comptes ; aligner menu, libellés de rôle et réponses serveur.
5. **P1 —** Ajouter des tests HTTP automatisés pour USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation, SUPERADMIN, comptes restreints/bannis et MFA absent/actif ; vérifier lecture et écriture séparément.
6. **P1 —** Exécuter les tests d'intégration PostgreSQL, migrations et restauration sur une base jetable identifiée techniquement ; documenter sauvegarde et rollback.
7. **P2 —** Après sécurité validée, reprendre les lots UX/fonctionnels de l'ordonnance, un module à la fois.

Aucun point ci-dessus n'autorise implicitement l'exécution des corrections.

## §13.19 — Sécurisation du contrôle de restauration (P0-08)

Date : 2026-12-02. Modifications sur la branche P0 uniquement.

- `scripts/restore-check.sh` exige désormais `RESTORE_TEST_EXPECTED_HOST`, `RESTORE_TEST_EXPECTED_DB` et un `RESTORE_TEST_EXPECTED_MARKER` unique. Il compare d'abord l'hôte et le nom de base présents dans l'URL, puis lit le commentaire PostgreSQL de la base d'administration et refuse si le marqueur attendu ne correspond pas. Ces contrôles interviennent avant la création de la base temporaire.
- L'opérateur doit poser manuellement un commentaire `IKA_SO_RESTORE_TEST:<jeton-aléatoire>` sur la base d'administration de l'instance jetable. Ce marqueur doit être absent de la production ; l'hôte attendu et le marqueur doivent être vérifiés indépendamment.
- Après restauration, le script vérifie la présence de tables et affiche les volumes des tables essentielles `ika_users`, `ika_profiles`, `ika_listings`, `ika_proofs` et `stored_files`. Il ne compare pas ces valeurs à une base de production et ne prouve pas l'identité des données sources ; il fournit une preuve de complétude structurelle et des volumes restaurés.
- Nouveau test `test/restore-check-script.test.js` : syntaxe Bash, refus d'un hôte différent avant connexion, refus d'un marqueur incorrect avant CREATE DATABASE, et parcours de restauration simulé avec affichage des volumes. Les commandes PostgreSQL, age, pg_restore et sha256sum sont simulées ; aucune base réelle n'est créée et aucune archive réelle n'est restaurée. Le head PR documentaire ultérieur n'a pas fait l'objet d'un workflow supplémentaire ; les commits postérieurs au commit CI #2470 ne modifient que les documents de suivi.
- Nouveau test PostgreSQL dans `test/permissions-db.test.js` : application de la migration 117, contrôle des droits non délégables, rollback exact (y compris maintien de `economie.modules` non délégable) et réapplication. Le workflow utilise la base jetable de CI.
- Workflow GitHub Actions `tests` #2470 sur commit `bee4940f227f4e20278e1764f1ac03324a28f0d7` : `npm ci` réussi, `npm run stamp-sw:check` réussi, `npm test` = 861 pass, 0 fail, 0 skipped. Les nouveaux tests de migration et de restauration sont réussis.
- Reste à faire hors CI : créer/identifier une instance PostgreSQL réellement jetable, y poser le marqueur, exécuter `scripts/backup.sh` puis `scripts/restore-check.sh` avec une sauvegarde réelle, et vérifier les volumes avec le propriétaire. Aucun accès Render/Neon ni aucune restauration réelle n'a été effectué.

## §13.18 — Matrice HTTP ciblée Premium / Badge / hub

Date : 2026-12-02. Ajout de `test/p0-security-http.test.js`.

- Les appels HTTP `GET /staff/premium-requests` et `GET /staff/star-badge-requests` sont testés avec le véritable `ownerDelegations.gate` et des rôles USER, MODERATOR, ADMIN sans délégation, ADMIN délégué (payments + trust) et SUPERADMIN.
- Les refus sont vérifiés pour USER, MODERATOR et ADMIN sans délégation ; les accès sont vérifiés pour ADMIN délégué et SUPERADMIN. Les services de revue ont en plus leurs tests unitaires de garde interne ADMIN/SUPERADMIN.
- Le vrai service `requests-hub` est testé pour confirmer que les demandes Agence et Premium n'apparaissent qu'aux comptes ayant la délégation correspondante ou au SUPERADMIN ; le MODERATOR n'obtient que les sections permises par le module moderation.
- Les notifications de demandes Premium sont vérifiées : seuls ADMIN explicitement délégué au module payments et SUPERADMIN sont destinataires, pas MODERATOR ni ADMIN non délégué.
- Workflow GitHub Actions `tests` #2448, commit `b753ce4e3e0e1d216f736ad89e1bee7b7bd94682` : `npm ci` réussi, `npm run stamp-sw:check` réussi, `npm test` = 856 pass, 0 fail, 0 skipped. Les trois nouveaux tests HTTP sont visibles comme réussis dans les logs (tests 516–518).
- Portée limitée : cette matrice couvre les routes critiques Premium/Badge/hub et les notifications associées ; elle ne remplace pas la matrice complète route→service→permission pour les 215 routes staff, ni les tests HTTP dédiés aux paiements, remboursements, accès aux pièces, sanctions et états de compte restreints/bannis.

## §13.17 — Exécution initiale des corrections P0 autorisées

Date : 2026-12-02. Autorisation du propriétaire : « autorise les corrections P0 d’IKA SÔ sur une branche dédiée, sans fusion ni déploiement. »

### Corrections engagées sur la branche dédiée
- `ownerDelegations.gate` laisse désormais passer SUPERADMIN, ADMIN seulement si le module est explicitement délégué, et MODERATOR uniquement pour le module `moderation`. Le hub des demandes utilise ce même filtre pour les sections nominatives et les notifications.
- Le service Premium exige ADMIN minimum pour la file et les étapes de revue (la route exige en plus la délégation payments). Les décisions finales, le suivi des remboursements et l'historique nominatif du compte exigent SUPERADMIN.
- Badge Étoile : la revue et l'ouverture de pièces exigent le rang ADMIN ainsi que `trust.agency_badge` ; réglages, décision finale, révocation et balayage/purge exigent SUPERADMIN.
- Les gardes communes `requireStaff` et `requirePermission` refusent désormais un compte SUPERADMIN sans slot PRINCIPAL/SECONDARY valide. `moderation.setStaffRole` revérifie le slot de l'acteur sous verrou, protège le dernier titulaire actif et refuse d'attribuer les privilèges si aucun slot n'est libre. Un test PostgreSQL couvre le compte historique sans slot, le refus d'accès et l'impossibilité pour ce compte de rétrograder un titulaire.
- MFA P0-06 : `staffGate` consulte maintenant le réglage même si la clé est absente. Si l'obligation est OFF, l'accès reste normal ; si elle est ON, SUPERADMIN est bloqué immédiatement sans clé, ADMIN/MODERATOR conservent uniquement leur délai de grâce de 14 jours, puis sont bloqués. Si la date d'activation est absente, aucun délai implicite n'est accordé. Le test PostgreSQL couvre clé absente avec obligation OFF/ON, accès SUPERADMIN et expiration de la grâce.
- Les droits `payments.manage`, `premium.decide`, `offres.tarifs` et tous les codes `economie.*` sont non délégables dans la matrice applicative. `payments.manage` est retirée des droits du rôle ADMIN.
- Migration additive `117_security_p0_lock_financial_permissions.sql` et script de rollback créés. Aucun script SQL n'a été exécuté sur une base.

### Tests ajoutés ou adaptés
- Tests de service Premium/Badge pour les seuils de rôle.
- Tests du gate Owner par rôle et module.
- Tests unitaires de la matrice de permissions et tests PostgreSQL pour la concordance code/base et le refus des octrois sensibles.
- Workflow CI #2424 réussi sur le commit code/tests `2db9adf29cb2068adc3fbec9f922e5518815776e` : `npm ci` et `npm run stamp-sw:check` réussis ; `npm test` : 853 réussis, 0 échec, 0 ignoré. Les tests PostgreSQL de ce workflow utilisent la base jetable de CI. Les commits postérieurs à ce head sont documentaires uniquement ; aucune recette manuelle navigateur/Android n'a été exécutée.

### Limites et travaux restants
- Vérifier le pipeline CI et corriger tout échec.
- Exécuter les tests PostgreSQL uniquement sur base jetable identifiée ; aucune base réelle.
- Ajouter/compléter la matrice HTTP route→OwnerGate→service pour USER, MODERATOR, ADMIN sans délégation, ADMIN délégué, SUPERADMIN, ainsi que les états restreint/banni.
- Contrôler les octrois individuels historiques et établir une procédure de régularisation manuelle des comptes SUPERADMIN sans slot ; leur accès privilégié est désormais refusé automatiquement, sans rétrogradation ni suppression automatique.
- P0-05 : décision propriétaire confirmée le 02/12/2026 — Option C. Le compte Agence reste en attente jusqu'à l'approbation de la demande AGENCE et l'acceptation du RCCM. Correctifs ajoutés aux catégories, abonnements, import CSV/XLSX, demandes Premium, badges et annuaires publics, profils, règles de contact et certification Premium. Les tests ciblés sont ajoutés ; la CI du dernier head reste à confirmer.
- P0-07 reste en attente de validation juridique/APDP sur la collecte d'événements et le consentement ; aucune modification de collecte n'a été faite dans ce lot.
- P0-08 reste en attente : renforcer la protection du script de restauration et réaliser une restauration uniquement sur une cible jetable vérifiée ; aucun script de restauration n'a été exécuté.
- P0-06 : le code fail-closed est testé ; la présence et la rotation réelles de `MFA_ENCRYPTION_KEY` sur l'hébergeur n'ont pas été vérifiées.
- P0-19 : la matrice HTTP complète route→OwnerGate→service reste à exécuter pour USER, MODERATOR, ADMIN sans délégation, ADMIN délégué, SUPERADMIN et comptes sanctionnés.
- P0 reste EN COURS, non validé. PR #134 est en brouillon, non fusionnée. Aucun déploiement ni accès production.

## Complément P0-19 — couverture HTTP ciblée
- Couverture route-level ajoutée : accès aux documents Star Badge et demandes Agence, blacklist et annuaire utilisateurs. Vérification des délégations trust/agencies/users pour USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation et SUPERADMIN.
- Le service de lecture des pièces AGENCE exige aussi trust.agency_badge au niveau métier, en plus de moderation.review et du module agencies ; un test vérifie le refus d'un MODERATOR.
- Les tests HTTP P0 existants couvrent paiements/remboursements, Premium, Requests Hub, notifications et Star Badge.
- La matrice exhaustive des 215 routes staff reste à exécuter ; cette couverture ciblée ne vaut pas validation exhaustive.
- Contrôle de cohérence : le nom légal déclaré par le candidat est obligatoire et doit correspondre au nom de l'agence associé au RCCM accepté ; un nom différent empêche l'approbation.


## 14. Contrôle de suivi — justificatifs, Badge Étoile et accès sensibles (05/12/2026)

**Base de comparaison :** code actuellement présent sur `main`, consulté le 05/12/2026. Cette annexe actualise les constats des sections 5, 13.9 et 13.10 sans effacer les observations historiques du 02/12. Aucun accès à la base de production, aucune purge, migration ou modification de données réelles n'a été effectué.

### 14.1 Conservation des justificatifs — P0-18 toujours ouvert

État du code :
- `server/lib/retention.js` fixe par défaut 90 jours après décision pour les fichiers de `ika_proofs`. La décision et les métadonnées restent conservées ; seuls les fichiers et l'ancienne copie binaire sont effacés.
- Les pièces jointes des demandes annonceur sont conservées un an après décision. Le titulaire peut renouveler cette durée d'un an ; l'échéance est portée par `documents_expire_at`.
- `scripts/retention.mjs` fonctionne en simulation par défaut. L'effacement exige explicitement `--apply --confirm=PURGER`, après vérification de la sauvegarde. La purge est transactionnelle et inscrit `RETENTION_PURGE` dans `ika_audit`. Aucune commande n'a été exécutée dans cet audit.
- Les pièces du Badge Étoile relèvent d'un mécanisme distinct dans `server/services/star-badge.js`. `retentionDays=0` est la valeur par défaut et signifie qu'aucune purge automatique n'est déclenchée par `sweep`. Lorsque la valeur est supérieure à zéro, `sweep` efface les pièces des dossiers décidés dont le délai est dépassé, puis renseigne `documents_purged_at`. Cette opération est manuelle et protégée SUPERADMIN ; elle n'est pas incluse dans la commande générale `scripts/retention.mjs`.

**Conclusion :** les mécanismes techniques de simulation, confirmation et journalisation existent, mais le calendrier de conservation du Badge Étoile reste indéfini en pratique (0 = conservation jusqu'à suppression manuelle). Les durées par défaut du projet sont explicitement signalées comme devant être validées par un juriste malien. Ne pas remplacer arbitrairement 0 par 90 ou 365 jours sans validation métier/juridique.

**Action restante :** faire approuver un calendrier par catégorie de justificatif, puis décider si les pièces du Badge Étoile suivent une durée finie après décision, une durée renouvelable par le titulaire, ou une conservation jusqu'à demande de suppression. Après cette décision seulement : régler `retentionDays`, documenter le responsable de purge, puis ajouter une recette de simulation et une preuve de purge sur base de test.

### 14.2 Badge Étoile — règles actuelles vérifiées

Le Badge Étoile est distinct du Premium et atteste uniquement que l'identité du titulaire a été vérifiée ; il ne certifie ni la qualité juridique d'un bien ni la réussite d'une transaction.

Valeurs par défaut constatées dans `server/lib/star-badge-policy.js` :
- Activation : désactivée.
- Téléphone confirmé : obligatoire.
- Paiement : non exigé ; prix : 0 FCFA.
- Durée : 12 mois ; délai d'étude annoncé : 5 jours.
- Étapes requises : 1 Étude, 2 Vérification, 3 Confirmation.
- Particulier/autre : carte d'identité, photo récente et certificat de résidence obligatoires ; selfie facultatif.
- Agence : carte d'identité, photo récente, RCCM et justificatif de siège obligatoires ; selfie facultatif.

La politique est normalisée côté serveur. L'approbation exige les étapes configurées et, si le paiement est activé ultérieurement, un paiement constaté. Le remplacement d'une pièce de brouillon supprime l'ancien fichier dans la même transaction ; l'envoi exige les pièces obligatoires et l'acceptation des conditions.

### 14.3 Accès Badge Étoile et pièces de confiance — correction présente, couverture à compléter

État actuel vérifié dans `server/services/star-badge.js`, `server/services/trust.js` et `server/routes/index.js` :
- ADMIN minimum + permission `trust.agency_badge` : lecture de la file, traitement des étapes et consultation tracée des pièces du Badge Étoile.
- SUPERADMIN uniquement : lecture/écriture des réglages, décision finale, retrait du badge et exécution de `sweep`.
- Justificatifs immobiliers : `trust.proof_review` est exigée pour la file, l'historique et l'ouverture ; une pièce de type AGENCE exige en plus `trust.agency_badge`. La décision contrôle la permission correspondant au type de pièce.
- Les routes Badge Étoile sont aussi soumises à la délégation Owner du module trust ; la garde du service constitue une seconde barrière. Les routes Premium utilisent le module payments et le service distingue la revue ADMIN des opérations finales SUPERADMIN.
- Les accès aux pièces sont journalisés (`VIEW_PROOF`, `STAR_DOCUMENT_VIEW` ou `VIEW_APPLICATION_DOCUMENT` selon le parcours).

Le constat historique P0-19 du 02/12 ne doit donc pas être recopié comme état actuel sans nuance : les gardes internes Badge Étoile et Premium visibles sur `main` imposent désormais les seuils ci-dessus. La matrice HTTP complète par rôle reste toutefois à démontrer ; les tests de service ne prouvent pas à eux seuls toute la chaîne session → route → délégation Owner → service → permission → réponse HTTP.

### 14.4 Contrôle d'accès restant — limites et non-régressions

- Maintenir l'Option A déjà retenue : ADMIN limité aux modules effectivement délégués ; décisions Premium et remboursements sensibles réservés au SUPERADMIN. Aucun droit n'est élargi dans cette annexe.
- Compléter les tests HTTP positifs/négatifs par rôle pour les routes de confiance, candidatures annonceur, Premium, remboursements et accès aux fichiers.
- Reprendre la matrice des 215 routes staff et vérifier les routes qui délèguent l'autorisation au service ; ne pas considérer `requireUser` seul comme une permission administrative.
- Vérifier les frontières des permissions financières relevées en §13.11–13.12, notamment les décisions de commissions, remboursements, rapprochements et tarifs ; ne pas modifier ces droits sans matrice métier et tests.
- Le risque historique des comptes SUPERADMIN sans emplacement (`superadmin_slot = NULL`) reste distinct et doit être vérifié sur une base de test avant toute régularisation. Aucune donnée de production n'a été lue.

### 14.5 Test de non-régression ajouté

Le fichier `test/star-badge.test.js` reçoit un scénario explicite de séparation des rôles : ADMIN autorisé à consulter la file mais refusé pour les réglages, la décision finale, le retrait et la purge ; MODERATOR refusé pour la file Badge Étoile. Le test est ajouté sur une branche dédiée. Son résultat doit être confirmé par la CI du commit/PR ; aucun résultat de test n'est déclaré avant cette exécution.

### 14.6 Garde-fous d'exécution

- Branche dédiée : `audit/task-026-proof-retention-badge-access-2026-12-05`.
- Aucune fusion dans `main`, aucun déploiement Render, aucune migration et aucune purge réelle.
- Aucune durée de conservation nouvelle n'est appliquée sans validation juridique/métier.


### 14.7 Décision du propriétaire — conservation des justificatifs Badge Étoile (05/12/2026)

**Décision explicite enregistrée :** conserver le réglage actuel jusqu'à validation juridique.

- La valeur par défaut dans le code reste `retentionDays = 0` : aucune purge automatique des pièces Badge Étoile par `sweep` lorsque cette politique est celle chargée. La valeur éventuellement surchargée dans les réglages persistés de production n'a pas été lue ni vérifiée ; aucune affirmation n'est faite sur cette configuration runtime.
- Ne pas modifier cette valeur, ne pas lancer de purge manuelle et ne pas programmer de suppression automatique avant validation juridique et métier documentée.
- Cette décision ne signifie pas une conservation illimitée définitivement approuvée : elle constitue une mesure conservatoire temporaire, dans l'attente d'un calendrier légalement validé.
- Le paramètre demeure modifiable par SUPERADMIN dans l'application ; la présente décision doit être respectée lors de toute modification de politique, de configuration ou de procédure d'exploitation.
- Les règles de sauvegarde, d'accès restreint et de journalisation des consultations restent applicables. Une demande légale de suppression ou une obligation de conservation contradictoire devra être instruite au cas par cas, sans purge automatique improvisée.

**Critère de sortie P0-18 :** obtenir un avis juridique local écrit précisant les durées et événements déclencheurs par type de justificatif, les obligations de conservation éventuelles, les droits d'accès et de suppression, puis faire approuver la politique finale. Après validation seulement : mettre à jour la politique, les textes de confidentialité et la procédure opératoire ; exécuter une simulation sur base de test, vérifier sauvegarde/restauration et journalisation, puis produire la preuve de recette. Aucun changement de `retentionDays` n'est autorisé avant cette étape.

**Statut de la décision :** ENREGISTRÉE ET APPLIQUÉE AU SUIVI ; code inchangé volontairement, valeur par défaut 0 conservée. La valeur runtime éventuellement enregistrée en production reste à vérifier par une lecture autorisée, sans modification. P0-18 reste OUVERT jusqu'à validation juridique et recette.
