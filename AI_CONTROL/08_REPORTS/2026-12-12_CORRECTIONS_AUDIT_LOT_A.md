# Corrections issues de l'audit — lot A (12/12/2026)

- Dépôt : `bkontao-crypto/Ika-so`
- Base : `main`, commit `23dc5b4d`
- Branche : `fix/audit-corrections`
- Nature : corrections ciblées de constats confirmés dans les rapports d'audit du dépôt
  (`2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md`, `TASK-049_PLAN_DIRECTEUR_RECONCILIATION_2026-12-12.md`).
- Aucune migration, aucune donnée, aucune permission, aucune production modifiée.

## Constats corrigés

| ID | Constat | Correction | Fichiers |
|---|---|---|---|
| DATA-01 | Une maison ou une villa pouvait être classée « Terrain » | Le formulaire de publication ne présélectionne plus « Terrain » (choix explicite obligatoire) ; l'import CSV/Excel reconnaît les synonymes `Villa`, `Commerce`, `Boutique` et les ramène à la bonne catégorie au lieu de retomber sur un défaut | `public/js/components/listing-form.js`, `server/lib/csv.js` |
| PUB-01 | Lien « Mentions légales » affiché alors que la route répond 404 quand le texte n'est pas publié | `GET /platform-settings` expose `hasMentions` ; la page de connexion n'affiche le lien que si le texte est publié, comme le pied de page serveur | `server/services/stats.js`, `public/js/pages/login.js` |
| D.26 | Liens morts `#/profil-legacy` dans `compte-unifie.js` | Liens ramenés vers la route réelle `#/profil?tab=parametres` | `public/js/pages/compte-unifie.js` |
| OTP / displayRole | Le parcours OTP permettait de s'auto-attribuer le rôle « Agence immobilière » | Le rôle Agence n'est plus attribuable par `POST /me/otp` : il exige une demande approuvée et un justificatif accepté (`isAgencyVerified`) | `server/services/accounts.js` |
| Filtre Terrains | Le titre de la liste ne suivait pas le filtre de catégorie ni l'URL | Le titre et l'adresse `#/annonces?…` sont synchronisés avec les filtres actifs | `public/js/pages/home.js` |
| C.22 | Constante `KINDS` devenue inutilisée dans `home.js` | Constante morte supprimée (les valeurs viennent de `home-sections.js` et de `homepage-defaults.js`) | `public/js/pages/home.js` |

## Constats déjà conformes sur le HEAD (vérifiés, aucune modification)

- A.4 / A.5 : le registre des activations pointe déjà vers `#/payment-settings` et `#/star-settings`
  (`server/lib/capabilities.js`, `server/services/activations.js`).
- A.1 : le logo n'a plus qu'un seul éditeur (`/staff/site-header/logo`).
- A.01 : le saut 125→131 est expliqué dans `migrations/README.md` ; A-07 : ce README existe.
- A-03 : `stored_files` et `ika_visit_sessions` sont bien référencées (`server/lib/file-storage.js`, `server/services/rights.js`).
- D.27 : aucune occurrence de `#/aide` dans le code ; les centres d'aide renvoient vers `/guides`, route existante.

## Constats non traités (hors périmètre de ce lot)

- A.8 / A.9 / D.25 : unification du consentement analytique et retrait de la page orpheline `compte-unifie.js`
  (décision de parcours à valider, suppression de code non demandée).
- B.11 à B.17 : unification des files de demandes et de signalements (lot fonctionnel lourd).
- B.18 / B.19 : réconciliation des catalogues commerciaux (nécessite une cartographie des prix).
- DATA-02 (surfaces 13 m² / 15 m²), PUB-02 (en-têtes APK), PUB-03 (carte absente) : à reproduire sur données réelles.
- A-06 : réorganisation des documents à la racine (inventaire préalable requis).

## Vérifications exécutées

- `node --check` : OK sur les 7 fichiers modifiés.
- `node --test test/rules.test.js` : 18/18 réussis.
- `node --test test/lib-pures.test.js` : 43/43 réussis.
- Aucun test PostgreSQL exécuté (pas de base isolée dans cette session).
