# IKA SÔ — TASK-028 : pièces privées, exports, notifications et sanctions

Date : 05 décembre 2026  
Base : branche créée depuis `main` au démarrage du lot (HEAD main alors vérifié : `b5a522fa2fd126a46ed656ab3fda41c654eb0279`).  
Branche : `audit/task-028-docs-exports-notifications-sanctions-2026-12-05`  
Périmètre : routes HTTP, contrôles de service, confidentialité des réponses, diffusion des notifications et logique des sanctions.

## 1. Résumé

Le contre-audit confirme plusieurs protections déjà présentes dans `main` : les pièces ouvertes sont rattachées à un dossier, les lectures de pièces sont journalisées, les exports Owner sensibles passent par les délégations et permissions, les notifications collectives sont réservées à `owner.stats`, et les sanctions sont contrôlées par rôle/cible avec une transaction englobant les effets et l'audit.

Des réponses contenant des données privées ou des exports n'avaient toutefois pas toutes l'en-tête `Cache-Control: no-store`. Le présent lot ajoute cet en-tête aux routes concernées et ajoute des tests HTTP/service.

## 2. Pièces privées

### Protections déjà présentes
- `GET /staff/proofs/:id/file` passe par `requireTrustAccess` puis `trust.viewProof`.
- Le service exige `trust.proof_review`; pour une pièce `AGENCE`, il exige également `trust.agency_badge`.
- Une pièce doit exister ; l'accès est inscrit via `accounts.audit(..., "VIEW_PROOF", ...)`.
- `GET /staff/advertiser-applications/:id/documents/:documentId` exige le module Owner `agencies`, puis `moderation.review` dans le service ; les dossiers de type `AGENCE` exigent aussi `trust.agency_badge`.
- Le service ne renvoie qu'une pièce réellement jointe au dossier et journalise `VIEW_APPLICATION_DOCUMENT`.
- La route de consultation d'une pièce de demande annonceur avait déjà `Cache-Control: no-store`.

### Défaut corrigé
- Le contenu binaire/base64 des justificatifs fonciers pouvait être retourné sans `Cache-Control: no-store`.
- La file `/staff/trust` et la liste `/staff/advertiser-applications` retournaient des données personnelles sans cet en-tête.
- Ajout de `no-store` sur ces trois routes, ainsi que sur le fichier de preuve individuel.

### Limite métier à valider
La route des demandes annonceur exige le module `agencies`, même pour une pièce personnelle non liée à un dossier agence. Cela réserve la consultation à ADMIN/SUPERADMIN habilités sur ce module, tandis que la revue de pièces foncières permet le rôle MODERATOR via `moderation`. Ce choix est plus restrictif pour les pièces d'identité jointes aux demandes annonceur ; il est conservé dans ce lot, sans élargissement de l'accès.

### Décision du propriétaire — accès aux pièces d'identité annonceur (05/12/2026)
Le propriétaire confirme explicitement le maintien de la restriction actuelle : les MODERATOR ne consultent pas les pièces d'identité des demandes annonceur. L'accès reste réservé aux ADMIN/SUPERADMIN habilités via le module Owner `agencies` et les permissions de service requises. Les pièces des dossiers `AGENCE` exigent en plus `trust.agency_badge`. Aucun élargissement d'accès n'est autorisé dans ce lot. Les tests HTTP existants couvrent le refus du MODERATOR et l'accès des comptes habilités.

## 3. Exports

### Contrôles confirmés
- Export des utilisateurs : module `users`, limitation de fréquence, `no-store`.
- Exports de connexions et d'activité : module `activity`, limitation de fréquence, permissions `audit.read`, journalisation des exports et `no-store`.
- Export du journal de modération PDF : permission `audit.read`, `no-store`.
- Export des annonces PDF : module `report.pdf`, `no-store`.

### Défauts corrigés
Les routes suivantes ne fixaient pas explicitement `Cache-Control: no-store` :
- `GET /staff/owner/report.pdf`
- `GET /staff/owner/listings.csv`
- `GET /staff/owner/export.csv`

L'en-tête est maintenant posé avant la génération de la réponse. Les permissions de module et les permissions de service restent inchangées.

## 4. Notifications

- `POST /staff/owner/broadcast` délègue au service `stats.broadcastNotification`, qui exige `owner.stats` (permission réservée au SUPERADMIN et non délégable).
- Le service refuse les cibles inconnues ; les destinataires sont limités aux comptes actifs, au personnel actif ou aux agences actives.
- La sélection, les insertions de notifications et l'audit sont exécutés dans une seule transaction ; plafond de 500 destinataires.
- `POST /staff/owner/newsletters/:id/send` exige également `owner.stats`. L'envoi réel exige un fournisseur e-mail configuré et utilise uniquement les personnes inscrites dans `ika_newsletter_optin`. Sans fournisseur ou sans abonné consentant, la newsletter reste en brouillon.
- Les notifications individuelles sont lues par `engagement.notifications(userId)`, filtrées par `user_id = $1`. Le marquage individuel utilise à la fois l'identifiant de notification et le `user_id` du compte connecté ; le marquage global reste lui aussi limité au compte connecté.
- Tests HTTP ajoutés : USER, MODERATOR et ADMIN refusés ; SUPERADMIN autorisé pour la diffusion collective et l'envoi de newsletter.

Limite : les tests HTTP utilisent des services simulés pour prouver le garde route/service ; ils ne constituent pas un envoi réel auprès d'un fournisseur.

## 5. Sanctions

### Règles confirmées dans `moderation.setAccountStatus`
- Permission `moderation.restrict` exigée.
- Interdiction de se sanctionner soi-même.
- Motif et statut validés.
- Un MODERATOR peut sanctionner un rang inférieur en `RESTRICTED`, mais ne peut pas bannir.
- Un ADMIN peut bannir un rang inférieur ; aucun acteur ne peut sanctionner un rang égal ou supérieur.
- Date de fin future uniquement, dix ans maximum ; sans date, la sanction reste jusqu'à levée manuelle.
- Le bannissement masque les annonces, mémorise leur visibilité initiale, retire la mise en avant et ferme les sessions.
- La levée restaure la visibilité précédemment mémorisée.
- Changement de statut, effets sur annonces/sessions et `accounts.audit(..., tx)` sont dans la même transaction.

### Tests ajoutés
Nouveau fichier `test/moderation-sanctions.test.js` :
- MODERATOR : restriction USER autorisée ; bannissement refusé ; sanction d'un rang égal refusée.
- ADMIN : bannissement USER vérifié avec retrait des annonces, fermeture des sessions et audit dans la même transaction.
- Dates échues ou supérieures à dix ans refusées avant toute transaction.

Le test HTTP existant couvre en complément les gardes de route et les modules Owner.

## 6. Fichiers modifiés sur la branche
- `server/routes/index.js` : en-têtes `no-store` pour les réponses de pièces privées, file de confiance, dossiers annonceur et exports manquants.
- `test/p0-security-http.test.js` : couverture des accès aux pièces, aux exports et aux notifications collectives.
- `test/moderation-sanctions.test.js` : tests du service de sanctions.

## 7. Validation et limites
- La CI #185 est confirmée réussie sur son HEAD documentaire `76991e6e8eb6931c60eeb042bf1557889b1f1a42` (npm ci, stamp-sw:check, npm test).
- CI du nouveau lot TASK-028 : à vérifier sur le HEAD final de la branche avant de déclarer les nouveaux tests réussis.
- Les tests de route utilisent des services simulés ; les tests de sanctions utilisent une transaction simulée. Une recette PostgreSQL intégrée sur base jetable reste utile pour confirmer les effets SQL bout en bout.
- Aucune lecture de la base de production, aucun secret consulté, aucun test d'envoi fournisseur.

## 8. Garde-fous
- Aucun changement de `main`, aucune fusion, aucun déploiement Render.
- Aucune migration réelle ni action sur une base de production.
- Aucun justificatif modifié, aucune purge, aucune modification de la politique de conservation Badge Étoile.
- Les PR #184 et #185 restent indépendantes, ouvertes et non fusionnées.
