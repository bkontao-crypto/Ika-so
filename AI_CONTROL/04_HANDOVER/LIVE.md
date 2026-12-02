# Carte de relais — IKA SÔ

- Statut : TASK-023 / corrections P0 — EN COURS, PR #134 en brouillon.
- Option C Agence : statut professionnel uniquement après approbation de la dernière demande et acceptation du justificatif le plus récent, contrôlées côté serveur.
- Corrections P0 : cloisonnement Premium/Badge Étoile, permissions financières non délégables, protection slots Superadmin, MFA fail-closed, restauration protégée, migration 117 préparée mais non exécutée.
- P0-05 : double validation appliquée aux abonnements, avantages, imports, contacts, profils publics, statistiques, centre Premium et annuaire. La suspension de l'ancienne preuve lors d'un nouveau dépôt RCCM est une mesure conservatoire en attente d'arbitrage propriétaire avant fusion.
- Mon profil affiche maintenant le vrai état Agence (déclarée, pièces attendues, demande en cours, refusée, vérifiée) et ne présente plus le titre « Agence vérifiée » à un compte non vérifié.
- Routes de modération comptes alignées sur le module moderation ; tests HTTP couvrent USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
- Branche : fix/p0-security-2026-12-02 ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Dernier commit code : 3b21fca2743f761d9e9b28c3fdc00c83c10b4798. Le service worker a été restampé après le changement de account.js : ika-so-46503ffc6d. Une nouvelle CI doit confirmer stamp-sw:check et npm test sur le head courant.
- Restent ouverts : matrice HTTP exhaustive des 215 routes staff ; revue des Superadmin historiques ; contrôle opérationnel MFA_ENCRYPTION_KEY sans lecture de secret ; APDP P0-07 ; restauration réelle sur instance jetable ; recette navigateur/Android.
- Garde-fous : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Neon, Render ou production. L'utilisateur conserve la fusion et le déploiement.

## Complément P0-05 / P0-19 — 02/12/2026
- Option C étendue aux accès indirects : import CSV/XLSX, type AGENCY des demandes Premium, centre de contrôle, certification, profils et badges publics, fiches annonces, annuaire/SEO et règles de contact utilisent la dernière demande AGENCE + RCCM accepté.
- Le dépôt d'un nouveau RCCM retire l'ancien marqueur de vérification ; seul le justificatif le plus récent peut le rétablir. La lecture des RCCM AGENCE exige le module agencies, la revue générale et le droit trust.agency_badge au niveau service.
- Tests HTTP ciblés ajoutés pour les documents privés, la blacklist et le module utilisateurs ; la matrice exhaustive des 215 routes staff reste ouverte.
- Les workflows CI du head contenant les derniers tests sont en cours ; vérifier leurs résultats avant de considérer ces lots validés. PR #134 reste brouillon, sans merge ni déploiement.
