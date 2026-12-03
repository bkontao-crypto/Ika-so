# Tâche en cours — TASK-024 / Audit approfondi des routes staff IKA SÔ

- Agent : ChatGPT, session du 3 décembre 2026.
- Statut : CI validée sur le HEAD 0d563e6fd3b5eb721ffcac25f3f753ef12c0241f : 901 tests réussis, 0 échec, 0 ignoré (workflow pull_request #3078, run 47185084636). npm ci et npm run stamp-sw:check réussis.
- Branche : audit/phase-0-staff-routes-2026-12-03 ; PR #140 : https://github.com/bkontao-crypto/Ika-so/pull/140 ; brouillon, non fusionnée.
- Inventaire : 216 endpoints runtime /staff/* (95 GET, 90 POST, 29 PUT, 2 DELETE), issus de 215 déclarations statiques ; classification actuelle : 113 gardes explicites + 102 contrôles au niveau service.
- Correctifs vérifiés par tests : répertoire des comptes réservé à ADMIN avec module users ou SUPERADMIN ; sanctions séparées via moderation et hiérarchie des rangs ; API statistiques GET soumises à la délégation report ; pondérations owner.stats explicitement protégées côté route et service ; modules Owner Center soumis au couple module + permission.
- Option A : permissions administratives sensibles ADMIN sur octroi explicite ; migration 118 additive et rollback préparés, non exécutés.
- MFA/slots : les tests PostgreSQL couvrent le fail-closed si la clé manque alors que la MFA est obligatoire, les deux slots, le refus d'un troisième et la protection du dernier titulaire actif. Configuration réelle Render et comptes Neon non vérifiés.
- Autorisation EXEC-001 : développement/test réversible sur branche autorisé ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret lu.
- À poursuivre : tests HTTP positifs/négatifs exhaustifs des 216 endpoints par rôle et permission ; revue des comptes Superadmin historiques via procédure autorisée ; recette navigateur/Android ; restauration sur PostgreSQL jetable ; validation APDP/juridique.

## Historique — TASK-023 / corrections P0 et statut Agence

- Agent : ChatGPT (session du 2 décembre 2026).
- Statut actualisé au 03/12/2026 : CORRECTIONS P0 FUSIONNÉES — PR #134 fusionnée par le propriétaire dans `main` le 03/12/2026 à 12:22:03 UTC (commit de fusion `c9fbe42fb85378f72c1b478e2a210b2087142fca`). CI post-fusion push #2842 : succès. Recette réelle et clôture métier/QA non acquises.
- Branche de développement fusionnée : `fix/p0-security-2026-12-02` ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134. Branche documentaire de synchronisation : `docs/sync-security-status-2026-12-03`.
- Autorisation : décision explicite du propriétaire du 2 décembre 2026 : Option C pour les comptes Agence, mise à jour du cahier et du suivi, poursuite des corrections déjà autorisées, sans fusion ni déploiement.
- Règle Option C : le rôle affiché « Agence immobilière » ne suffit pas. La catégorie commerciale AGENCY exige une demande Agence approuvée ET un justificatif accepté/enregistré côté serveur. Tant que l'une des conditions manque, le compte reste « Agence — En attente de vérification » et les fonctions professionnelles AGENCY sont refusées.
- Périmètre actif : corrections P0 de sécurité déjà autorisées ; cahier des charges et ordonnance ; suivi et registres ; cohérence des états visibles Agence ; tests associés.
- Corrections présentes dans la PR : garde Owner contre MODERATOR hors moderation ; gardes Premium et Badge Étoile par rôle/permission ; droits financiers sensibles non délégables ; protection des emplacements Superadmin ; MFA fail-closed ; garde-fous du script de restauration ; migration additive 117 préparée.
- Complément UI : public/js/agency-application-state.js, public/js/pages/advertiser-apply.js, test/agency-application-state.test.js. L'écran distingue une demande approuvée sans RCCM accepté, un RCCM accepté sans approbation et le statut « Agence vérifiée » après double validation.
- Niveau d'autonomie : C, car une migration est incluse dans la PR. Migration 117 non exécutée ; aucun déploiement de migration autorisé.
- Exclusions strictes : aucune fusion ; aucun déploiement ; aucune exécution de migration réelle ; aucun accès/changement Neon, Render ou production ; aucune activation commerciale ; aucune opération réelle de sauvegarde/restauration.
- CI : workflow #2471 réussi sur le commit de code/tests bee4940f227f4e20278e1764f1ac03324a28f0d7 (861 tests). Ce résultat ne couvre pas les commits UI/tests ajoutés ensuite. Vérifier le workflow du head courant avant toute conclusion.
- À poursuivre : vérifier la CI du dernier head ; achever la matrice HTTP des 215 routes staff ; confirmer les états d'accès historiques Superadmin ; vérifier la présence opérationnelle de MFA_ENCRYPTION_KEY sans consulter de secrets ; préparer la recette navigateur/Android et la restauration jetable. Les validations APDP/juridiques restent hors de cette tâche.

## Mise à jour P0-05 — extension des gardes Agence (02/12/2026)
- Les formules et abonnements agence sont refusés si la catégorie AGENCY n'est pas calculée côté serveur après double validation.
- L'import professionnel CSV/XLSX vérifie maintenant aussi la catégorie AGENCY ; l'interface ne peut pas contourner ce contrôle. Le test HTTP couvre les routes /me/agency-plans et /me/import.
- Un nouveau dépôt RCCM efface le statut de vérification précédent jusqu'à examen ; seul le justificatif le plus récent peut être accepté pour rétablir la vérification. Tests dédiés de remplacement et d'ordre des pièces ajoutés.
- Les demandes AGENCE ne peuvent être approuvées qu'avec trust.agency_badge et agency_verified_at non nul ; les MODERATOR restent exclus de cette décision.
- CI sur le head avant cette mise à jour documentaire : deux exécutions du workflow tests en cours. Consulter le résultat final avant de déclarer la correction vérifiée.
- Reste : revue des autres usages de display_role, tests HTTP plus larges sur les routes staff, recette navigateur/Android ; aucune fusion, aucun déploiement, aucune base réelle touchée.

## Extension de l'audit Option C — usages indirects du statut Agence
- Les services d'annuaire, de profil public, de fiches annonces, de SEO, de contact centralisé et de statistiques n'affichent plus le badge ou le nom d'agence vérifiée sur la seule présence de agency_verified_at : la demande AGENCE approuvée est également requise.
- Le centre de contrôle Premium et les exceptions de certification utilisent le statut Agence complet ; les demandes Premium ne peuvent plus déclarer accountType=AGENCY sans catégorie AGENCY validée. Le formulaire masque cette option tant que le compte n'est pas validé.
- Le tableau de bord Agence distingue un RCCM accepté d'une demande Agence encore en attente ; le profil/session expose un état de vérification explicite.
- Tests ciblés ajoutés/ajustés pour le répertoire public et le parcours Premium. Le contrôle complet des 215 routes staff et la recette navigateur/Android restent à faire.
- Le cache service worker doit être recalculé après les changements des fichiers publics ; CI du nouveau head à contrôler avant toute déclaration de réussite.


## Complément de correction — statut Agence dérivé (02/12/2026)
- Défaut corrigé dans advertiser-center.access : variables de statut auparavant non définies ; calcul désormais explicite à partir de l'acceptation RCCM et de l'approbation de la dernière demande Agence.
- La certification Premium ne reçoit plus un fait AGENCY_RCCM vrai sur la seule présence du justificatif si la demande Agence n'est pas approuvée.
- Les profils publics et rapports statistiques appliquent la même double validation au badge, au nom commercial et aux indicateurs agencyVerified.
- Helper partagé : server/lib/account-category.js / isAgencyVerified. Tests : test/account-category.test.js et test/advertiser-center.test.js.
- Head 21b846528441c9f052630617edb43556e952b703 : CI #2641 et #2642 ont passé npm ci + stamp-sw:check ; npm test en cours au dernier contrôle. Cache SW recalculé : ika-so-4f09138bea.
- À vérifier après CI : tests complets, matrice 215 routes, recette navigateur/Android et contrôles externes déjà listés ci-dessus.

## Précision P0-05 — priorité du dossier le plus récent
- La dernière demande AGENCE fait foi ; une demande plus récente en attente ou refusée neutralise l'ancienne approbation.
- Les badges, noms commerciaux publics, annuaire/SEO, profils, contact centralisé et accès Premium utilisent maintenant ce statut complet.


## Extension — révocation des avantages Agence et validation Premium
- benefitsFor() vérifie la catégorie AGENCY et retourne {} pour un compte non AGENCY ; la perte de la dernière approbation Agence retire ainsi les avantages historiques sans bloquer les parcours de publication standard qui consultent ce helper.
- Le test PostgreSQL TASK-016 couvre cette révocation. Les tests Premium ont été alignés sur le critère AGENCY doublement validé et sur la condition téléphonique configurable phoneConfirmedForPremium avec exception autorisée.
- CI #2642 sur le head antérieur 21b846 : 5 échecs détectés ; corrections des causes identifiées présentes dans la branche. CI #2657/#2658 sur 2ab52 : npm ci + stamp-sw:check réussis, npm test en cours ; le head 548906927f22d27b00a8201ce77481bd51d9816a doit encore être validé.


## Extension — garde des routes de modération des comptes
- GET /staff/accounts et POST /staff/accounts/:id/status sont alignées sur requireOwnerGate(moderation), conformément aux permissions de service moderation.review et moderation.restrict ; l'ancien module users bloquait le rôle MODERATOR malgré les droits de modération définis.
- Tests HTTP : USER refusé ; MODERATOR autorisé ; ADMIN sans délégation moderation refusé ; ADMIN délégué et SUPERADMIN autorisés.
- Matrices de routes explicites/cartographie actualisées ; total inventorié : 215 routes.
- CI #2683 déclenchée sur le head 141c27bae0f2419c5a70f7de95c15bf9738fc35c, état initial queued. Attendre résultat complet avant validation.


## Extension — affichage du statut Agence dans Mon profil
- public/js/pages/account.js affiche le statut serveur DECLARED / PENDING_DOCUMENTS / PENDING_APPROVAL / REJECTED / VERIFIED. Le titre « Agence vérifiée » n'est plus utilisé pour les comptes non validés.
- L'écran explique que les fonctions professionnelles restent bloquées jusqu'à la double validation et ne propose l'envoi du RCCM que si aucun justificatif accepté n'est enregistré.
- Recette navigateur/Android non faite. Le service worker a été restampé (ika-so-46503ffc6d) car account.js fait partie du shell ; vérifier la CI du dernier commit.

## P0-19 — extension de la couverture HTTP
- Tests ajoutés pour les documents privés Agence et Star Badge, la blacklist et le module utilisateurs ; rôles testés : USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation ciblée et SUPERADMIN.
- Les tests P0 existants couvrent les routes Premium, paiements/remboursements, Requests Hub, notifications et Star Badge.
- La matrice complète des 215 routes staff reste ouverte ; aucune fusion ni aucun déploiement.
- Contrôle de cohérence documentaire ajouté : le nom légal de l'agence est obligatoire dans la demande et doit correspondre au nom validé sur le RCCM ; tests de soumission et d'approbation adaptés.
- Arbitrage métier distinct en attente : la suspension de l'ancienne vérification dès le dépôt d'un nouveau RCCM est une mesure conservatoire présente sur la branche, mais non approuvée séparément ; confirmer ce point avant fusion.

## CI confirmé — dernier head de code (02/12/2026)
- Commit testé : `c528bad3f85f9e4cb749c7992699080eaa56162a`.
- Workflow push #2762 : `npm ci` réussi, `stamp-sw:check` réussi, **885 tests réussis, 0 échec**.
- Workflow pull_request #2763 : mêmes résultats, **885 tests réussis, 0 échec**.
- Ce head correspond à la tête de la PR #134 au dernier contrôle ; PR toujours en brouillon, non fusionnée. Aucun déploiement ni changement de production.


## Synchronisation de statut — 03/12/2026 (contrôle GitHub)
- PR #134 (corrections P0 sécurité / Option C Agence) : **fusionnée** dans `main` le 03/12/2026 à 12:22:03 UTC ; commit de fusion `c9fbe42fb85378f72c1b478e2a210b2087142fca`.
- CI du commit de fusion : workflow `tests`, run push #2842 (`47104967268`) terminé avec conclusion `success`. Le workflow PR #134 sur son HEAD `c6453a56203b6714e616e62472edb3491fac3174` est également terminé avec succès (run #2840 push et #2841 pull_request). Les métadonnées consultées ne fournissent pas le nombre détaillé de tests exécutés : aucun total n'est affirmé ici.
- PR #137 (uniformisation des icônes de récupération de mot de passe) : fusionnée dans `main` le 03/12/2026 à 03:16:57 UTC ; commit de fusion `ac44786c61ed71fee3a85ab8eaae0b39254aec99`.
- Cette synchronisation documentaire ne vaut pas recette navigateur/Android, validation des paramètres Render/MFA, vérification APDP, restauration réelle sur base jetable ni validation juridique du RCCM. La migration 117 reste à vérifier dans l'environnement cible avant toute exécution ; aucune migration réelle ni action Render/Neon n'a été effectuée par cette mise à jour.
- Les mentions antérieures « PR #134 en brouillon / non fusionnée » dans l'historique ci-dessus décrivent l'état au moment de leur rédaction et sont supersédées par la présente mise à jour.


## TASK-024 — Audit approfondi des routes staff (03/12/2026)
- Branche : `audit/phase-0-staff-routes-2026-12-03` ; PR #140 en brouillon.
- Inventaire confirmé : 216 endpoints runtime `/staff/*` (95 GET, 90 POST, 29 PUT, 2 DELETE), générés par 215 déclarations statiques ; 91 déclarations ont une garde explicite et 124 délèguent la permission métier au service (139 endpoints runtime dans cette dernière catégorie à cause de la boucle CSV/PDF).
- Renforcement des tests : cardinalité exacte 216 endpoints runtime et 215 blocs statiques ; toutes les routes sans session doivent retourner 401 sans atteindre un service ; pour les routes dont l'autorisation est dans le service, chaque appel métier identifié avec l'identité de l'acteur doit disposer de sa propre garde (au lieu de la règle précédente « au moins un appel protégé »).
- Correction de moindre privilège : `GET /staff/accounts` expose nom, téléphone, rang et statut ; il exige désormais le module `users` délégué et le rang ADMIN minimum. Les MODERATOR ne lisent plus le répertoire complet. La route distincte de sanction reste dans le module `moderation` et conserve le contrôle du rang cible.
- Tests HTTP et service actualisés ; CI du dernier HEAD en cours au dernier contrôle. Aucun merge, déploiement ou accès production.
- Restent : tests par rôle des 216 endpoints (la couverture actuelle reste ciblée), revue des modules Owner incohérents, MFA/slots historiques et restauration jetable.
- P0-21 : quatre API GET `/staff/stats/*` qui n'appliquaient que `requireUser` sont désormais soumises à `requireOwnerModule(report)` ; les tests couvrent les refus ADMIN sans délégation et l'accès ADMIN délégué/SUPERADMIN. `POST /staff/stats/weights` reste SUPERADMIN-only.
- Module `alerts` séparé de `moderation` : accès aux alertes programmées et plans de boost par délégation explicite ; modification des plans globaux réservée au SUPERADMIN. Test HTTP par rôle ajouté.
- P0-17 corrigé sur branche : `ownerDelegations.accessFor` exige ADMIN ; MODERATOR reçoit 403 sur `/staff/owner/access`, tout en conservant `ownerDelegations.gate` pour les routes de modération hors Owner Center.
- Option A implémentée côté code : `ROLE_PERMISSIONS.ADMIN` n'hérite plus des permissions `ADMIN_GRANTABLE` ; migration additive 118 + rollback préparés pour retirer les lignes de rôle ADMIN. Aucune migration réelle exécutée.
- Option A : `ROLE_PERMISSIONS.ADMIN` ne donne plus les permissions administratives sensibles par défaut ; migration 118 et rollback préparés, non exécutés. Tests DB/service adaptés.
- Audit des routes : 112 déclarations à garde explicite et 103 à contrôle service (215 déclarations statiques / 216 endpoints runtime). PR #140, HEAD `294d8bafb2a1e3d418f20dc005cb3eef3f3caf70`; CI push #2992 en cours, pull_request #2993 en attente.
- Contrôles ajoutés : audit.read pour le journal, module rules pour lecture des conditions officielles, module alerts distinct, requireTrustAccess pour preuves, filtrage des pièces AGENCE par trust.agency_badge.

- Autorisation EXEC-001 active : corrections réversibles et tests autorisés sur branche dédiée ; aucun merge, déploiement, migration réelle ou accès production.
- P0-16 traité sur la branche : Owner Center délégué opérationnel avec `analytics.read` pour lectures, `audit.read` pour journal, `contenu.gerer` pour pipeline/campagnes et `moderation.review` pour réclamations/visites/incidents ; module requis au niveau route. Les réglages globaux restent Superadmin-only.
- Inventaire recalculé après ajout des gardes Owner Center : 112 routes à garde explicite et 103 à contrôle service (215 déclarations / 216 endpoints runtime).
