# Rapport de consolidation — plan directeur IKA SÔ (12/12/2026)

- Tâche : TASK-049.
- Dépôt : `bkontao-crypto/Ika-so`.
- HEAD de référence : `8544db02feecdad188d2370f2195457c8c4f8fb9`.
- Branche documentaire : `docs/task-049-plan-directeur-reconciliation-2026-12-12`.
- Décisions du propriétaire : programme complet progressif ; préproduction ; livraison GitHub.
- Statut : réconciliation des sources et priorités effectuée ; PR #256 ouverte en brouillon ; CI déclenchée, résultat en attente.

## 1. Référentiel métier

L'ordonnance consolidée v1.0 du 03/11/2026 est le référentiel fonctionnel principal. Elle demande de réutiliser l'existant, de préserver les données et les identifiants, de ne pas considérer une interface comme preuve de fonctionnement, de sécuriser les accès côté serveur et de ne pas entreprendre de changement structurel avant diagnostic, plan de sauvegarde/rollback et autorisation.

Les exigences principales couvrent :
- l'espace public immobilier et les formulaires adaptés aux terrains, maisons, appartements et locations ;
- les comptes, identités, statuts, deux emplacements Superadmin, rôles et permissions ;
- les profils, abonnements, délégations et demandes de changement de statut ;
- la messagerie membre et administrative ;
- la modération, les signalements, avertissements et sanctions ;
- le centre de commandement Superadmin, les métriques réelles, les journaux, les alertes, la vie privée et les exports ;
- l'architecture analytique, les tests d'acceptation et la documentation de chaque livraison.

Le cahier économique du 28/11 ajoute douze sources de revenus, mais impose que toutes les fonctionnalités de monétisation restent désactivées par défaut. Les prix, paiements, remboursements et commissions ne doivent jamais être inventés ou activés implicitement.

La note juridique Mali existante indique que les commissions sur transactions, séquestres et acomptes nécessitent un avis professionnel préalable. TASK-015 conserve donc les commissions à l'état PENDING et sans montant tant que l'avis écrit et la décision du propriétaire ne sont pas obtenus.

## 2. État GitHub vérifié

| Élément | Résultat |
|---|---|
| Dépôt | `bkontao-crypto/Ika-so` |
| Branche par défaut | `main` |
| HEAD | `8544db02feecdad188d2370f2195457c8c4f8fb9` |
| PR #255 / TASK-048 | Fusionnée le 12/12/2026 |
| PR #254 / TASK-047 | Fusionnée le 12/12/2026 |
| PR #232 | Fusionnée le 10/12/2026 ; ne plus la traiter comme ouverte |
| PR ouvertes | Aucune lors de l'inventaire |
| CI #48924883192 | Succès sur le HEAD ; jobs tests, Docker et Service Worker réussis |

La fiche `CURRENT_TASK.md` et le relais `LIVE.md` étaient encore positionnés sur TASK-048 et indiquaient PR #255 en brouillon / CI en attente. Cette information était devenue obsolète après fusion. TASK-048 doit être marquée fusionnée, mais sa recette visuelle sur appareil réel reste distincte si elle n'a pas été effectuée.

## 3. Résultats d'audit du 12/12 communiqués par le propriétaire

Le rapport transmis indique :
- 126/126 migrations exécutées sur PostgreSQL isolé ;
- 144 tables ;
- 527 routes ;
- 395 appels API frontend sans appel orphelin ;
- 1 156/1 156 tests ;
- zéro vulnérabilité critique/haute et aucune anomalie critique/haute ; 3 anomalies moyennes et 4 faibles.

Ces chiffres sont des résultats du rapport fourni par le propriétaire. Ils ne sont pas présentés comme une nouvelle exécution faite par TASK-049. La CI GitHub du HEAD de référence est, elle, vérifiée indépendamment et réussie.

### Anomalies techniques A-01 à A-07 à conserver au suivi

- A-01 — numéros 125–131 absents : ne pas renuméroter les migrations existantes ; expliquer le saut.
- A-02 — `ika_role_permissions` créée mais non utilisée par le chemin courant ; la source des permissions est `server/lib/permissions.js`. Documenter le statut ; aucune suppression sans preuve et migration autorisée.
- A-03 — `ika_visit_sessions` et `stored_files` non repérées statiquement ; `stored_files` peut être utilisée dynamiquement par `server/lib/file-storage.js`. Vérifier les références SQL/dynamiques avant toute décision ; aucune suppression.
- A-04 — `/quartiers`, `/agences`, `/guides`, `/mentions-legales` sont des routes SEO rendues par le serveur, pas nécessairement des fichiers statiques. Ne pas les déclarer manquantes sur la seule base de l'arborescence.
- A-05 — routes mutantes sans garde littérale sur la déclaration : certains contrôles sont dans les handlers/services. Vérifier la chaîne complète route → service avant de classer comme faille.
- A-06 — documents Markdown et captures à la racine : réorganiser seulement après inventaire, en préservant l'historique ; utiliser les répertoires de suivi existants.
- A-07 — README des migrations absent : documenter la convention, les transactions, les numéros uniques et l'interdiction de renumérotation.

### Anomalies produit à reproduire avant correction

Le rapport du propriétaire signale notamment : mentions légales 404, téléchargement APK incohérent, annonces maison/villa classées Terrain, superficies de 13 m² et 15 m², carte manquante sur une fiche, export personnel HTTP 429, pied de page Quartiers incomplet, filtre Terrains non synchronisé avec le titre/URL et risque lié à `displayRole` dans le parcours OTP. Il signale aussi des contrôles staff, de confidentialité documentaire et de restauration à compléter.

Chaque constat doit être reproduit sur un jeu de test ou une préproduction isolée avant correction. Ne pas modifier les données de production pour « réparer » une classification.

## 4. Priorités sans doublons

1. **Sécurité et intégrité** — révoquer le jeton GitHub précédemment exposé en clair et le remplacer par un jeton finement limité ; finir TASK-025 et les suites TASK-027/028 : matrice HTTP exhaustive, permissions effectives, pièces privées, exports, sanctions, MFA, journaux et isolation inter-comptes.
2. **Sauvegardes et restauration** — prouver une restauration sur PostgreSQL jetable distincte de la production, avec contrôle des volumes et de l'intégrité. Ne pas confondre existence d'un script ou d'un dump avec restauration réussie.
3. **Socle économique** — certifier commande → paiement → vérification serveur → activation → journal financier → répartition → remboursement, y compris idempotence, double webhook, échec réseau et reprise. Les tests de TASK-031/032 sont simulés ; ils ne prouvent pas une intégration réseau fournisseur.
4. **Transactions immobilières** — terminer la recette TASK-015 et ses contrôles de droits/justificatifs ; garder les commissions bloquées par le verrou juridique.
5. **Abonnements et sponsoring** — terminer la recette TASK-016, y compris expiration, grâce, suspension, renouvellement, emplacements et rotation. Ne pas activer les ventes ni appliquer la migration 113 à une base réelle sans autorisation.
6. **Notifications externes** — compléter la supervision et le rapprochement des états incertains de l'outbox TASK-030 ; les notifications sont « au moins une fois », donc un doublon reste possible après acceptation fournisseur et avant marquage SENT.
7. **Anomalies publiques** — reproduire puis corriger les défauts listés dans le rapport du 12/12, un lot ciblé par domaine.
8. **Responsive, accessibilité, Android** — réaliser les essais sur appareils/viewports réels ; les tests statiques et CI ne certifient pas les vues 360/390/768 px ni la compilation Android.
9. **Consolidation technique/documentaire** — confirmer les usages dynamiques des tables, garder les routes SEO, clarifier les gardes déléguées et compléter la documentation des migrations sans détruire l'historique.

## 5. Ce qui ne doit pas être refait

- Ne pas refaire l'audit Phase 0 déjà consolidé dans TASK-034 et le rapport du 06/12.
- Ne pas recréer un deuxième backlog, journal de suivi, registre d'autorisations ou tableau d'anomalies.
- Ne pas refaire les lots TASK-036 à TASK-044 déjà fusionnés ; reprendre seulement les recettes explicitement non réalisées.
- Ne pas supprimer les alias, catalogues hérités ou tables ressemblant à des doublons sans cartographie des consommateurs.
- Ne pas confondre succès CI, recette visuelle, test fournisseur réel, migration sur base réelle et déploiement.

## 6. Garde-fous d'exécution

- Développer sur branche dédiée depuis le HEAD vérifié.
- Préproduction avec base isolée et données synthétiques.
- Niveau C pour migration, modification de données, dépendances, workflow, Docker, secret ou système réel.
- Aucun paiement, SMS, e-mail ou message réel sans accord distinct.
- Aucune opération Render, Neon, production, fusion ou suppression sans autorisation explicite.
- Conserver les fonctions commerciales désactivées par défaut.
- Chaque livraison indique les changements réels, les tests exécutés, les preuves, les limites et les points restants.

## 7. Limites de cette consolidation

Aucun code applicatif, API, permission, SQL, migration, donnée, secret, configuration Render/Neon, paiement ou production n'a été modifié. Aucun test local n'a été lancé ici. La preuve de test disponible pour le HEAD de référence est la CI GitHub #48924883192, réussie. Les chiffres 1 156/1 156 sont repris du rapport propriétaire, pas d'une exécution locale ou d'une nouvelle CI observée par cette tâche.

## 8. Prochaine étape

Commencer par le périmètre autorisé encore ouvert de TASK-025 (matrice staff, contrôles par rôle, pièces privées, exports et restauration jetable), sans toucher à la production. Les lots économiques et les migrations restent soumis à leurs autorisations spécifiques.


## 9. Livraison GitHub
- PR documentaire : [#256](https://github.com/bkontao-crypto/Ika-so/pull/256), ouverte en brouillon vers `main`.
- HEAD initial de PR : `a9207f813dc8bbd1dfc1fcc96d3c225fe582dfc0`.
- CI push et pull_request déclenchées ; conclusions à vérifier avant toute demande de fusion.
- La fusion reste réservée au propriétaire.


## 10. Réconciliation supplémentaire de TASK-025

- La fiche TASK-025 et ses rapports de décembre indiquent encore 216 endpoints runtime / 215 déclarations statiques et 119 gardes explicites / 105 contrôles délégués.
- Le test actuel `test/staff-routes-guard.test.js` sur `main` affirme 226 routes runtime, 225 blocs statiques, 123 gardes explicites et 102 blocs protégés au niveau service. Une lecture du routeur confirme 225 déclarations statiques `/staff/*`. Les matrices datées du 02/12 et les compteurs de TASK-025 sont donc périmés ; ils doivent être régénérés à partir du HEAD actuel, sans présenter le contrôle statique comme une recette HTTP exhaustive.
- L'ancienne branche `audit/task-025-services-batch-5-reprise-2026-12-05` est divergente par rapport à `main` : 3 commits en avance et 887 en retard. Elle ne doit pas être reprise ou fusionnée telle quelle. Préserver ses trois changements après revue, puis créer une branche neuve depuis le main à jour.
- EXEC-001 est encore marqué ACTIVE dans `APPROVALS.md` pour les corrections réversibles, tests et documentation sur branches dédiées. Les exclusions restent : pas de fusion par l'agent, pas de déploiement, pas d'exécution de migration sur base réelle, pas d'accès/changement Render/Neon/production, pas de secret, pas de paiement/SMS réel, pas de restauration en production.

## 11. CI de la PR documentaire
- PR #256 : https://github.com/bkontao-crypto/Ika-so/pull/256 (brouillon, non fusionnée).
- Run #48960846657 : succès sur le HEAD `cad821cdc0b6c90817b6d5a046b22b26650bf639` ; jobs `test`, `docker` et `service-worker` réussis.
- Les mises à jour de synchronisation du présent commit sont documentaires uniquement ; la CI du HEAD final doit être contrôlée avant fusion.
