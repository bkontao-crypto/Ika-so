# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Base : `Nouvelle/Conception_de_sponsoring` au commit `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`, identique à `main) à la reprise.
- Autorisation : CONTINUER — niveau A pour audit ciblé, développement réversible, tests et PR brouillon.
- Niveau C : toute migration, modification de production/configuration, dépendance ou règle AI_CONTROL est exclue et exige une autorisation distincte.
- Branche : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Statut : EN COURS — cadrage opérationnel créé ; inspection ciblée du parcours à réaliser.
- Référence : `AI_CONTROL/03_TASKS/TASK-050_PUBLICITE_SOUMISSION_MODERATION.md`.

## Périmètre actif

Premier parcours de publicité commerciale : soumission par les types de comptes autorisés selon contrôles applicables, création des contenus, modération avant tarification/paiement, refus/correction/nouvelle soumission/recours. L'annuaire professionnel et les partenaires boostés sont distincts et hors de ce premier lot.

La spécification du 12/12/2026 (décisions 1 à 40) prévaut sur le workflow historique TASK-016 lorsqu'ils divergent. La question 41 reste hors blocage.

## Exclusions

Aucun travail sur main, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration, aucun paiement ou remboursement réel, aucun message réel, aucune activation commerciale. Ne pas inventer tarifs, taxes ou prestataire. Fonctions commerciales désactivées par défaut.

## Prochaine action exacte

Inspecter les routes, services, tables, contrôles d'accès, upload, interface client et modération existants ; tracer le contrat API et identifier les changements réalisables sans migration. Arrêter et demander une autorisation distincte si le schéma doit changer.
