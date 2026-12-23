# Tâche courante — état réel post-fusion

- Contrôle : 22/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence actuelle : `main`.
- HEAD observé : `677a9f0917b356e0c54d26c1636e247629cca083`.
## Mise à jour — 23/12/2026 — Owner Center : bandeaux d'analyse et « Clients & prospects »
- Demande du propriétaire. Branche `ui/owner-center-statistiques-2026-12-23` (depuis `main` après fusion de la PR #358), PR vers `main`, non fusionnée.
- Bandeau commun sur 48 écrans (7/30/90 j/1 an, comparaison, courbe, répartition) ; nouvel écran Superadmin « Clients & prospects » (prospects notés, parcours, demande/offre, budgets, activité, fidélité). Lecture seule, aucune migration, aucun e-mail ni téléphone renvoyé.
- Routes `GET /staff/owner/insights/:screen` (droits de l'écran) et `GET /staff/owner/audience` (Superadmin) ; matrice des droits : 33 délégables, 15 réservés.
- Tests locaux : 1321/1322 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 53 écrans : aucune erreur serveur ni de script, aucun débordement de page. Données de démonstration seulement.
- Reste : recette du propriétaire ; performance non mesurée sur gros volume ; déploiement non vérifié.

## Mise à jour — 23/12/2026 — Centre des activations : interface et lien GitHub
- Demande du propriétaire. Branche `ui/centre-activations-coherent-2026-12-23`, PR #358, fusionnée le 23/12/2026.
- Écran refait : compteurs-filtres (leur somme = total), recherche, cartes par famille, onglets, « Tout vérifier ». Lien GitHub retiré (seul lien vers le dépôt trouvé dans `public/` et `server/`) ; test ajouté. Corrigés : texte « null » dans la fiche et l'assistant, lien « Pixels marketing » vers le mauvais onglet. Aucune migration ; règles d'activation inchangées.
- Services externes fonctionnels (Mapbox, paiements, Google, pixels sous consentement, e-mail/SMS) conservés.
- Tests locaux (PostgreSQL 16 jetable) : 1320/1321 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, clair et sombre : aucune erreur, aucune requête externe.
- Reste : recette visuelle du propriétaire ; déploiement non vérifié.

## État réel du dépôt — 22/12/2026

- Branche de référence vérifiée : `main`.
- HEAD observé : `677a9f0917b356e0c54d26c1636e247629cca083` (fusion de la PR #354).
- PR #266 : GitHub la signale fermée et fusionnée vers `main` ; elle a intégré la branche de sponsoring (121 fichiers), dont les migrations 135, 137, 138 et 139.
- PR #353 : GitHub la signale fermée et fusionnée ; son périmètre est documentaire (11 fichiers Markdown). CI #6345 et #6346 réussies.
- PR #354 : publicité dans la fiche d'annonce, fusionnée dans `main` ; CI #6351 réussie sur `test`, `docker` et `service-worker`.
- PR #350 : fermée sans fusion ; remplacée par la réconciliation documentaire ultérieure.
- Dernière migration observée dans le dépôt : 139. L'état d'application sur Neon n'est pas vérifié ; aucune exécution réelle n'est attestée.
- Aucun déploiement Render/production, aucune recette authentifiée complète, aucun paiement réel et aucune certification de production ne sont attestés par ces fusions/CI.
- Les fusions observées sur GitHub sont consignées comme des faits d'état ; cette mise à jour documentaire ne constitue pas une autorisation de nouvelles fusions ou d'opérations de production.

- Garde-fous : avant toute nouvelle migration, inspecter la migration 139, l'ordre/numérotation, les migrations concurrentes et l'état Neon si accessible. Ne jamais déduire l'application Neon de la seule présence du fichier.
- Prochaine étape : reprendre le backlog fonctionnel après lecture des autorisations et du relais ; ne pas multiplier les tests sans objectif fonctionnel. Aucun développement, migration, déploiement ou paiement réel n'est autorisé par cette simple mise à jour.
