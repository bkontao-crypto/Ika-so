# IKA SÔ — TASK-029 : messagerie privée, webhooks et notifications ciblées

Date : 05 décembre 2026  
Base de travail : `main` au commit `cc2a01affaecba162f11f6444099732314e730bc`.  
Branche : `audit/task-029-messaging-webhooks-notifications-rebased-2026-12-05`.  
Périmètre : audit et corrections ciblées des conversations membres, de la boîte centralisée, des webhooks Meta/paiement et des notifications personnelles/externes.

## 1. Référentiel métier utilisé

L'ordonnance consolidée version 1.0, sections 7, 9, 16, 20 et 22, demande notamment :
- messagerie privée avec contrôle d'accès, pièces jointes, états, confidentialité, blocage et signalement ;
- séparation des conversations entre membres et des conversations administratives ;
- signalements des messages et comportements abusifs ;
- audit des opérations sensibles, respect de la vie privée et accès inter-comptes refusé ;
- validation serveur, tests de permissions et cohérence de bout en bout.

La livraison WhatsApp du 25/11 confirme que la conservation et l'export des messages de tiers restent à décider. Aucune politique de conservation n'est modifiée dans ce lot.

## 2. Messagerie privée — état constaté

### Protections présentes
- `threadFor(userId, threadId)` limite le fil au propriétaire ou au visiteur ; un fil central est exclu de l'accès personnel du propriétaire.
- Blocage bilatéral contrôlé côté serveur avant l'envoi ; limitation à 30 messages par heure et par compte.
- Signalement d'une personne depuis le fil, avec un extrait limité aux dix derniers messages ; la file de modération exige `moderation.review`.
- La boîte centralisée exige un compte au moins ADMIN et une appartenance à la liste des destinataires désignés, vérifiée à chaque appel.
- Un fil central reste invisible au propriétaire réel ; le visiteur voit le nom IKA SÔ ; les réponses conservent l'identité réelle de l'agent dans l'historique.
- Les routes de la boîte centralisée et de la boîte WhatsApp appliquent déjà `Cache-Control: no-store`.

### Écarts corrigés
1. **Réponses personnelles mises en cache :** les API des notifications, compteurs, conversations, détail des messages, visites, recherches, préférences et portefeuille n'imposaient pas toutes `no-store`. Ajout de l'en-tête aux lectures privées, ainsi qu'à l'historique des alertes personnelles.
2. **Écritures non atomiques :** création de fil, insertion de message et mise à jour du dernier message étaient trois écritures séparées. Elles sont maintenant regroupées dans une transaction ; une erreur de mise à jour annule le fil et le message.
3. **Boîte centralisée :** premier message et réponses sont transactionnels. Les erreurs de notification après commit ne font plus échouer l'envoi déjà enregistré.
4. **Course de routage :** si un fil personnel apparaît entre le contrôle préalable et l'UPSERT central, le service refuse désormais le routage (409) au lieu d'écrire dans un fil non central.
5. **Lien e-mail de la boîte centrale :** les liens internes commençant par `/owner#...` étaient remplacés par la page d'accueil. Les chemins internes relatifs à la racine sont désormais conservés sur le domaine public configuré.

### Limites fonctionnelles restantes par rapport à l'ordonnance
La messagerie applicative examinée stocke principalement du texte (1000 caractères par message, 200 messages dans le détail du fil). Les pièces jointes image/vidéo/document, messages vocaux, réactions, réponses ciblées, transfert, recherche, archivage, groupes et présence/saisie ne sont pas établis par ce lot comme fonctionnalités complètes. Les statuts de lecture reposent sur les horodatages du fil ; il n'existe pas ici de preuve d'un accusé individuel distribué/lu par message. À planifier comme lots fonctionnels séparés, sans reconstruire les composants existants.

## 3. Webhooks — état et correction

### WhatsApp / Meta
- Vérification GET du challenge par jeton ; POST signé par HMAC-SHA256 sur le corps brut.
- Les identifiants Meta servent à éviter les doublons ; les statuts sortants avancent sans reculer (sent → delivered → read ; failed reste terminal selon la hiérarchie du service).
- **Défaut P1 corrigé :** le middleware de capture interceptait une erreur d'enregistrement en base, la journalisait puis poursuivait vers le handler qui répondait 200. Meta pouvait donc considérer le message livré alors que l'historique n'était pas conservé.
- Désormais, une erreur de persistance retourne 503 sans poursuivre le handler ; Meta peut relivrer. Les insertions sont idempotentes et les mises à jour de statut monotones, ce qui rend la relivraison tolérable.

### Paiements
- CinetPay : la notification n'est qu'un indice ; le serveur interroge `/payment/check` avec ses identifiants avant de décider du statut et du montant.
- PayDunya : contrôle du hash SHA-512 puis confirmation de la facture par l'API du fournisseur.
- `payments.webhook` enregistre l'événement et traite le paiement dans une transaction ; un événement déjà traité est dédupliqué et une erreur annule aussi son enregistrement afin de permettre une nouvelle tentative.
- Le callback de déboursement PayDunya vérifie le hash et le service vérifie le statut auprès du fournisseur.
- Aucun appel réel aux fournisseurs n'a été exécuté dans ce lot.

## 4. Notifications ciblées

### Protections et règles confirmées
- Les notifications internes sont rattachées à `user_id`; lecture et marquage comme lu sont filtrés par l'identifiant du compte connecté.
- Les alertes de recherche ciblent les comptes dont les recherches correspondent ; le mode quotidien utilise une file transactionnelle, un verrou advisory et une notification groupée.
- Les notifications e-mail/SMS/WhatsApp hors site nécessitent le fournisseur configuré et le consentement individuel ; SMS exige un numéro confirmé et un canal SMS.
- Aucun fournisseur Web Push n'est branché dans le démarrage serveur audité : les canaux externes injectés sont e-mail, SMS et WhatsApp. Le push reste à concevoir/autoriser séparément.
- Le texte d'un message privé et les numéros ne sont pas transmis dans les e-mails/SMS : le message externe reste générique. Les erreurs fournisseur sont journalisées sans données personnelles.
- **Règle WhatsApp rétablie :** le code permettait aussi l'envoi pour `AGENCY_SUBSCRIPTION`, alors que la décision propriétaire enregistrée dans `Important/SUIVI.md` (21/11 et 05/12) limite WhatsApp à la décision finale Premium. L'autorisation est maintenant strictement `PREMIUM` et le template agence n'est plus sélectionné par le canal notifier. Le test couvre explicitement le refus `AGENCY_SUBSCRIPTION`.
- Le portefeuille prépayé réserve les coûts et ne débite qu'après confirmation de l'envoi.

### Défauts corrigés
- Les liens d'e-mail de la boîte centralisée vers `/owner#/contacts-centralises` sont maintenant résolus vers l'URL publique du site, au lieu de renvoyer à la racine.

### Limites de fiabilité à suivre
- La diffusion des canaux externes est déclenchée en mémoire après l'insertion de la notification interne ; aucun outbox durable ni mécanisme général de reprise automatique n'est démontré dans le code audité. Une interruption du processus peut perdre l'envoi externe alors que la notification interne existe.
- Les quotas horaires/journaliers de notifier sont conservés dans des Maps du processus ; ils ne constituent pas à eux seuls un quota global partagé entre plusieurs instances ou redémarrages. Le portefeuille limite le coût disponible, mais ne remplace pas un compteur de fréquence durable.
- Une file outbox et des quotas atomiques multi-instance sont des améliorations à étudier dans un lot ultérieur. Toute nouvelle migration nécessitera l'autorisation niveau C ; aucune migration n'est créée ici.

## 5. Fichiers modifiés sur la branche
- `server/app.js` : retour 503 si l'enregistrement du webhook Meta échoue.
- `server/routes/index.js` : `no-store` sur les lectures personnelles sensibles.
- `server/services/engagement.js` : transaction pour création/écriture d'un message ; notification best-effort après commit.
- `server/services/contact-central-desk.js` : transaction pour les messages de la boîte centrale, protection contre la course de routage, notification best-effort.
- `server/lib/notifier.js` : résolution des liens internes à la racine du site.
- Tests : `test/messaging-atomic.test.js`, `test/contact-central-desk.test.js`, `test/notifier-retry.test.js`, `test/p0-security-http.test.js`, `test/whatsapp-inbox-db.test.js`.

## 6. Décisions métier conservées
- Pièces d'identité des demandes annonceur : restriction actuelle maintenue par décision explicite du propriétaire le 05/12/2026 ; MODERATOR refusé, ADMIN/SUPERADMIN habilités via `agencies` et permissions de service ; les pièces d'agence exigent également `trust.agency_badge`.
- Justificatifs et durée de conservation Badge Étoile : inchangés, aucune purge.
- Conservation des messages WhatsApp : non définie dans la livraison du 25/11 ; aucun changement avant cadrage légal.
- Aucune donnée privée ni aucun message réel n'a été modifié.

## 7. Validation et limites
- CI PR #188 sur le HEAD précédent `9b2655f693f195c18d0ec72405ebf600223101d3` : `npm ci`, `stamp-sw:check` et `npm test` 1005/1005 réussis, 0 échec, 0 ignoré. Une correction supplémentaire a ensuite rétabli la règle WhatsApp Premium uniquement ; la CI du HEAD contenant cette dernière correction doit être relue avant validation finale.
- Les tests ajoutés couvrent les transactions de messagerie avec base simulée, les refus de routage, les en-têtes HTTP, les liens e-mail et le refus d'acquittement Meta après panne de persistance.
- Les tests PostgreSQL de la boîte WhatsApp et des paiements existent dans le dépôt ; leur exécution dépend des jobs CI.
- Aucune base Render/Neon/production consultée ; aucun secret lu ; aucun appel réel Meta, CinetPay ou PayDunya ; aucune migration ni modification de dépendance.

## 8. Garde-fous
Aucun changement de `main`, aucune fusion, aucun déploiement Render, aucune migration réelle, aucune action sur les données de production. La PR #186 TASK-028 a été fusionnée par le propriétaire dans main au commit `cc2a01affaecba162f11f6444099732314e730bc` ; la branche TASK-029 a été recréée depuis ce main actualisé.
