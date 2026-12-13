# Relais IKA SÔ — 13/12/2026 — ouverture TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Base vérifiée : commit `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc` ; comparaison avec `main` identique au moment de l'ouverture.
- Dernier commit observé avant la tâche : `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- PR ouvertes au contrôle : aucune.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre son périmètre. L'ancien contenu de CURRENT_TASK/LIVE a été remplacé sur la branche dédiée de TASK-050.
- Nouvelle tâche : TASK-050 — publicité V1, soumission et modération.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Niveau A : développement réversible, tests et PR brouillon ; aucune fusion.
- Aucun code applicatif, schéma SQL, migration, configuration, donnée ou environnement de production modifié à cette étape.

## État de TASK-050

La tâche dédiée et le verrou CURRENT_TASK ont été créés sur la branche de travail. Références :
- `AI_CONTROL/03_TASKS/TASK-050_PUBLICITE_SOUMISSION_MODERATION.md`
- `AI_CONTROL/03_TASKS/CURRENT_TASK.md`

La spécification source du 12/12/2026 (décisions 1 à 40) définit trois dispositifs distincts : publicités sponsorisées, annuaire de professionnels vérifiés, partenaires boostés. Le premier lot traite uniquement la soumission et la modération des campagnes publicitaires commerciales.

La spécification définit le flux : création/soumission → modération → refus/correction ou approbation → tarif présenté → paiement confirmé → programmation → activation → suivi/clôture. TASK-016 décrit un ancien flux qui peut diverger sur l'ordre modération/paiement et sur l'éligibilité des comptes ; appliquer le cahier des charges actuel pour le nouveau lot sans casser les campagnes historiques.

La question 41 sur la prolongation des campagnes reste non décidée et n'est pas bloquante.

## Prochaine action exacte

Inspecter le parcours existant dans les routes, services, modèles SQL, upload, contrôles d'accès, interface client et outils de modération. Cartographier les contrats API et les possibilités de réutilisation ; privilégier un premier lot sans migration. Si une modification du schéma est indispensable, suspendre et demander une autorisation de niveau C.

## Garde-fous

Aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration, aucun paiement/remboursement réel, aucun message réel et aucune activation commerciale. Fonctions commerciales désactivées par défaut.