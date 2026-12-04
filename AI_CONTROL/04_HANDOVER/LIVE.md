# Carte de relais — IKA SÔ

## Mission active — TASK-025 (04/12/2026)
- PR #147 fusionnée par le propriétaire : garde DNS/IP/port anti-production et isolation des identifiants PostgreSQL.
- PR #148 brouillon, CI #3282/#3283 réussies : réservation newsletter libérée si la lecture des abonnés échoue.
- PR #149 brouillon, CI #3286/#3287 réussies : réservations e-mail/SMS libérées après échec fournisseur ; limites conservées après succès.
- PR #150 brouillon, branche fix/task-025-pin-restore-endpoint-2026-12-04 : prévention du DNS rebinding via PGHOSTADDR épinglé sur l'adresse vérifiée ; isolation de PGHOSTADDR hérité dans backup.sh et les outils non connectés.
- CI PR #150 : premières exécutions ont signalé des défauts de fixtures/tests, corrigés ; exécution du HEAD actuel en cours.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Fusion réservée au propriétaire.
- Suite : confirmer la CI #150, puis poursuivre la revue des services staff restants et la couverture HTTP par rôle.
