# TASK-049 — Réconciliation du plan directeur IKA SÔ et des suivis existants

- Date : 12/12/2026.
- Base : `main` au commit `8544db02feecdad188d2370f2195457c8c4f8fb9`.
- Autorisation : accord explicite du propriétaire le 12/12/2026 : programme `complete_progressif`, environnement `preproduction`, livraison `github`.
- Niveau : A — audit documentaire, réconciliation des états, priorisation et suivi sur branche dédiée. Aucune fusion par l'agent.
- Branche : `docs/task-049-plan-directeur-reconciliation-2026-12-12`.
- Statut : EN COURS — réconciliation documentaire préparée ; CI de la PR à vérifier.
- Référence métier : `IKA_SO_Ordonnances_Consolidees_Version_1.pdf` (03/11/2026), cahier économique du 28/11/2026 et note juridique Mali existante.

## Objectif

Reprendre l'état réel du dépôt et les suivis déjà disponibles, consolider les priorités sans créer de registre concurrent, puis définir une séquence d'exécution vérifiable jusqu'à la livraison finale.

## Sources examinées

- Ordonnances consolidées v1.0, notamment §§2–25 : préservation de l'existant, comptes et statuts, hiérarchie administrative, messagerie, modération, Superadmin, analytique, sécurité, phasage et critères d'acceptation.
- Directive impériale de l'agent IA.
- Dépôt : `AGENTS.md`, `AI_CONTROL/00_START_HERE.md`, `LIVE.md`, `CURRENT_TASK.md`, `TASK_BACKLOG.md`, `APPROVALS.md`, niveaux A/B/C, règles GitHub et protection des données.
- `Dossier_Suivi/00_INDEX.md`, `ETAT_REPRISE_AGENT.md`, `Important/SUIVI.md`, `SUIVI_EXECUTION.md`, feuilles de route et rapports Phase 0.
- Fiches TASK-015, TASK-016, TASK-025, TASK-027 à TASK-032 et TASK-034 à TASK-048.
- Cahier d'ordonnance économique, `docs/suivi/AUDIT_SYSTEME_ECONOMIQUE.md` et note juridique Mali.

## État de référence vérifié

- `main` : 8544db02feecdad188d2370f2195457c8c4f8fb9.
- PR #255 / TASK-048 : fusionnée le 12/12/2026 ; commit de fusion identique au HEAD ci-dessus.
- PR #254 / TASK-047 : fusionnée le 12/12/2026.
- Aucune PR ouverte n'était visible lors de l'inventaire.
- CI `main` run #48924883192 : succès sur le HEAD 8544db02feecdad188d2370f2195457c8c4f8fb9, jobs tests, Docker et Service Worker tous réussis.
- L'audit technique communiqué par le propriétaire le 12/12 rapporte : 126/126 migrations appliquées sur PostgreSQL isolé, 144 tables, 527 routes, 395 appels API frontend sans orphelin, 1 156/1 156 tests et aucune anomalie critique/haute. Ces chiffres sont repris comme résultats de son rapport ; ils n'ont pas été réexécutés dans cette tâche.
- Le dépôt contient les migrations 001–124, 132 et 133. Les écarts de numérotation 125–131 sont documentés ; ne pas renuméroter.

## Priorités consolidées

| Ordre | Domaine | Source canonique / tâches | Travail restant et critère de sortie |
|---|---|---|---|
| P0 | Sécurité des accès staff et données privées | TASK-025, TASK-027, TASK-028 ; rapports staff du 03–06/12 | Terminer la matrice route → délégation Owner → permission métier → garde service → SQL → audit ; tests HTTP positifs/négatifs par rôle ; vérifier accès aux pièces, exports, sanctions, MFA et isolation. |
| P0 | Sauvegarde et restauration | TASK-025 ; procédures dans `Important/README.md` | Démontrer une restauration complète sur une instance PostgreSQL jetable distincte de la production, contrôler volumes et intégrité, documenter preuve et limites. |
| P1 | Parcours économique complet | TASK-008, 011, 012, 014, 015, 016, 030, 031, 032 | Certifier en environnement isolé commande → paiement simulé/fournisseur sandbox → confirmation serveur → activation → journal → répartition → remboursement ; idempotence, échecs et reprises. Garder les interrupteurs commerciaux coupés. |
| P1 | Transactions immobilières | TASK-015 ; note juridique Mali | Terminer la recette de l'étape 4, les droits des parties, l'accès aux justificatifs et l'historique. Aucune commission transactionnelle avant avis juridique écrit et décision explicite du propriétaire. |
| P1 | Abonnements agences et sponsoring | TASK-016 | Recette navigateur/Android, expiration, grâce, suspension, renouvellement, ciblage et rotation ; migration 113 non appliquée sur une base réelle ; aucune activation commerciale sans autorisation. |
| P1 | Notifications externes et paiements | TASK-030 à TASK-032 | Contrôler l'outbox et ses états incertains ; tester les adaptateurs en sandbox contrôlée. Les tests simulés ne prouvent pas le fonctionnement réseau réel de CinetPay/PayDunya. |
| P1 | Anomalies publiques et qualité des annonces | Audit propriétaire du 12/12 | Reproduire avant correction : mentions légales, APK, catégories maison/terrain, surfaces 13/15 m², carte de fiche, export 429, footer Quartiers, filtre Terrains et risque OTP `displayRole`. Corriger seulement après preuve et tests ciblés. |
| P2 | Responsive, accessibilité et Android | TASK-042 à TASK-048 ; audit 12/12 | Recette réelle 360/390/768 px, clavier/lecteur d'écran, espaces authentifiés et compilation Android. Les tests statiques/CI ne remplacent pas ces validations. |
| P2 | Anomalies techniques de l'audit 12/12 | A-01 à A-07 du rapport propriétaire | Documenter les migrations manquantes sans renumérotation ; confirmer l'usage réel de `ika_role_permissions`, `ika_visit_sessions` et `stored_files` ; conserver les routes SEO server-rendered ; distinguer les gardes de service des faux positifs statiques ; réorganiser la documentation sans perte d'historique ; ajouter la convention migrations si absente. |

## Règles d'exécution

- Une tâche et une branche dédiées ; vérifier main, branches, PR et commits avant chaque reprise.
- Le backlog propose, il n'autorise pas : respecter les autorisations spécifiques et les niveaux A/B/C.
- Niveau C obligatoire pour migrations, données, dépendances, workflows, Docker, secrets, Render, Neon ou production.
- Préproduction isolée et données synthétiques ; aucun paiement, SMS, e-mail ou message réel durant les recettes sans autorisation dédiée.
- Aucune fusion par l'agent ; aucune production sans autorisation explicite et distincte.
- Préserver les documents existants ; pas de suppression de table, colonne, fichier ou historique sans preuve d'usage, plan de retour arrière et autorisation.
- Les questions métier bloquantes seront présentées en recommandations numérotées, avec l'option recommandée en premier et une sélection simple par le propriétaire.

## Critères d'acceptation de TASK-049

- [x] Dépôt, branche principale, PR ouvertes et CI récente contrôlés.
- [x] Ordonnances, directive, règles de sécurité, index et fiches prioritaires consultés.
- [x] Sources de vérité existantes identifiées ; aucun nouveau registre concurrent créé.
- [x] TASK-048 réconciliée avec la fusion de PR #255.
- [x] Ordre de priorité consolidé dans le rapport associé.
- [x] Documents de suivi mis à jour sur cette branche.
- [x] PR documentaire #256 ouverte en brouillon ; CI déclenchée, résultat en attente.

## Limites

Aucun code applicatif, SQL, migration, base, secret, fournisseur, Render, Neon ou production n'a été modifié. Les tests locaux ne sont pas exécutés dans cette tâche ; seule la CI du HEAD de référence a été vérifiée.
