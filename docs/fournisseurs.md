# Fournisseurs tiers — code prêt, tout est ÉTEINT par défaut

Le code de chaque fournisseur est écrit et testé **avec un faux réseau**. **Aucun n'a jamais été lancé contre le vrai service** : les adaptateurs sont écrits d'après la documentation publique de chaque fournisseur, qui peut avoir changé. Le premier essai réel (bac à sable) est donc obligatoire avant toute mise en service. Tant que les variables ci-dessous sont vides, rien ne part vers l'extérieur.

Contrôle avant tout changement : `npm run check-env` (bloquant / attention, n'affiche aucun secret).

## 1. SMS (codes de vérification des numéros) — ⛔ fournisseur à choisir
| Choix | Variables |
|---|---|
| Twilio | `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` |
| Infobip | `SMS_PROVIDER=infobip`, `INFOBIP_BASE_URL` (https), `INFOBIP_API_KEY`, `INFOBIP_FROM` |

Sans SMS : personne ne peut vérifier son numéro, donc personne ne peut publier. Premier essai : votre propre numéro, puis vérifier le code reçu.

### Mise en place d'Infobip (compte d'essai)
1. Portail Infobip › Guide › SMS : repérer **l'URL de base de l'API** (de la forme `xxxx.api.infobip.com`, le `https://` est ajouté tout seul si vous l'omettez) et créer/copier la **clé API** (Gérer les clés API).
2. Sur Render › Environment, créer **sans jamais les écrire dans un fichier du projet ni dans une conversation** : `SMS_PROVIDER=infobip`, `INFOBIP_BASE_URL`, `INFOBIP_API_KEY`, `INFOBIP_FROM`.
3. `INFOBIP_FROM` : l'expéditeur. En essai, utiliser l'expéditeur de test indiqué par le portail ; pour un nom propre (ex. `IkaSo`) au Mali, vérifier dans le portail s'il doit être enregistré auprès des opérateurs.
4. Compte d'essai : **10 SMS gratuits**, et en général seulement vers le numéro enregistré sur le compte Infobip. Tester avec ce numéro (format international, +223…).
5. `npm run check-env` doit ne plus signaler `SMS_INCONNU` ni `INFOBIP_HTTPS`, puis redéployer. Au démarrage, le journal ne doit plus afficher `sms_non_configure`.
6. Essai : sur le site, ajouter votre numéro dans Mon profil, recevoir le code, le saisir. Aucune clé ne doit apparaître dans le journal.
7. Avant le lancement public : ajouter des fonds au compte (l'essai dure 60 jours et limite l'envoi).

## 2. Paiement mobile money — ⛔ agrégateur et tarifs à choisir
| Choix | Variables |
|---|---|
| CinetPay | `PAYMENT_PROVIDER=cinetpay`, `CINETPAY_API_KEY`, `CINETPAY_SITE_ID` |
| PayDunya | `PAYMENT_PROVIDER=paydunya`, `PAYDUNYA_PAYOUT_MASTER_KEY`, `PAYDUNYA_PAYOUT_PRIVATE_KEY`, `PAYDUNYA_PAYOUT_TOKEN`, `PAYDUNYA_MODE=test` (puis `live`) |

Option : `PAYMENT_CHANNELS` (défaut `MOBILE_MONEY`). `PUBLIC_URL` doit être en **https** (adresse de notification et de retour).
Sécurité : une notification reçue n'est **jamais crue telle quelle** ; le serveur interroge le fournisseur pour confirmer l'état et le montant. Notification rejouée = sans effet. Montant différent = rien n'est activé.
Étapes du premier essai : 1) bac à sable, 2) Administration › offres : fixer un prix et activer (les offres sont créées inactives à 0), 3) acheter une mise à la une avec un petit montant, 4) vérifier la facture et le rapprochement, 5) seulement ensuite le mode réel.
`PAYMENT_PROVIDER=fake` est refusé en production.

## 3. E-mail (alertes facultatives) — ⛔ fournisseur à choisir
`EMAIL_PROVIDER=brevo` + `BREVO_API_KEY`, ou `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` ; dans les deux cas `EMAIL_FROM` (adresse d'expédition vérifiée chez le fournisseur) et `EMAIL_FROM_NAME`.

## 4. Suivi d'erreurs — facultatif
`ERROR_WEBHOOK_URL=https://…` reçoit chaque erreur serveur en JSON.

## Règles d'alertes (décidées pour vous, valables dès l'activation)
- **Chaque personne choisit** (Mon profil › alertes) : rien n'est envoyé sans son accord ; la date du consentement est gardée ; un canal non disponible ne peut pas être activé.
- **Jamais le texte d'un message privé** par e-mail ou SMS : seulement « vous avez un nouveau message », avec le moyen de se désinscrire.
- **E-mail** : 1 par heure au plus, par personne et par type. **SMS** : 5 par jour au plus, seulement pour les messages et les visites, seulement vers un numéro vérifié par SMS.
- Un échec du fournisseur ne bloque jamais l'envoi d'un message dans l'application.

## Conservation des données
`node scripts/retention.mjs` (simulation, ne supprime rien) puis `node scripts/retention.mjs --apply --confirm=PURGER` après sauvegarde. Purge quotidienne automatique : coupée par défaut, activée par `RETENTION_AUTO=PURGER` (les annonces restent exclues). Durées : `server/lib/retention.js`.

## Pas encore codé (volontairement)
Web Push · messages vocaux et photos dans la messagerie · temps réel par connexion permanente.

## Architecture des adaptateurs (paiement · SMS · WhatsApp)

Chaque fournisseur est un **adaptateur isolé** derrière un contrat stable. Ajouter un fournisseur
ne touche jamais le reste du code.

| Fichier | Rôle |
|---|---|
| `server/lib/http-client.js` | Client HTTP commun : délai maximal **toujours** posé, reprises sur GET/429/5xx uniquement, erreurs typées `ProviderError` |
| `server/lib/provider-validation.js` | Validations partagées : numéro international, longueur de message, montant FCFA |
| `server/lib/sms.js` | Twilio, Infobip |
| `server/services/whatsapp.js` | Meta Cloud API (texte, modèle, signature, webhook) |
| `server/payments/providers.js` | Registre `PAYMENT_PROVIDERS` + `selectProvider` + `describePaymentProviders` |
| `server/payments/cinetpay.js`, `paydunya.js` | Agrégateurs mobile money |

### Garanties

- **Aucune requête ne peut pendre** : délai maximal systématique (10 s SMS, 15 s WhatsApp/paiement).
- **Aucun envoi n'est rejoué** : seules les lectures (GET) et les statuts 429/5xx sont reprises.
  Rejouer un POST SMS ou un paiement le facturerait deux fois.
- **Validation avant réseau** : un numéro mal formé ou un message vide est refusé sans consommer
  de crédit ni appeler le fournisseur.
- **Messages lisibles** : une panne réseau, un délai dépassé ou une réponse non JSON deviennent
  « Le service externe ne répond pas… » / « … momentanément injoignable… ». Le détail technique
  reste dans `error.cause`, jamais dans le texte montré au visiteur, et **jamais une clé**.
- **Dégradation propre** : un échec WhatsApp n'empêche pas la notification dans l'application.

### Diagnostic sans secret

`GET /api/health` renvoie un bloc `providers` indiquant, pour chaque canal, s'il est configuré et
quelles variables manquent — **sans jamais exposer une valeur** :

```json
{ "sms": { "provider": "twilio", "configured": false },
  "whatsapp": { "configured": false, "template": false },
  "payments": { "provider": "cinetpay", "active": false,
                "providers": [{ "provider": "cinetpay", "configured": false,
                                "missing": ["cinetpay.apiKey", "cinetpay.siteId"] }] } }
```

### Tester sans identifiant

`node --test test/provider-adapters.test.js` — 26 tests, **aucun accès réseau réel** : un faux
`fetch` injecté vérifie l'URL, les en-têtes, le corps, les délais, les reprises et les messages
d'erreur. Les adaptateurs fonctionnent donc dès que les variables officielles sont posées.


## Déboursements PayDunya (retraits sortants)

L'API PUSH de déboursement est distincte des paiements entrants. Pour IKA SÔ, le périmètre autorisé est Orange Money Mali (`orange-money-mali`) en XOF ; Wave et Moov restent en exécution manuelle.

Variables dédiées : `PAYDUNYA_PAYOUT_MODE` (doit être explicitement `live` pour configurer le point d'accès de production), `PAYDUNYA_PAYOUT_API_BASE_URL` (facultatif, hôte et chemin PayDunya strictement validés), les trois clés PayDunya existantes et `PUBLIC_URL` en HTTPS pour le callback. `PAYDUNYA_PAYOUT_MODE` ne modifie pas `PAYDUNYA_MODE` des paiements entrants.

La documentation publique consultée ne décrit pas clairement de sandbox v2 pour l'API PUSH. L'endpoint reste donc absent en mode test ; les tests automatisés utilisent un client réseau simulé. Aucun déboursement réel n'est autorisé par cette configuration seule : les interrupteurs Superadmin `payouts` et `payout_provider` restent fermés par défaut.
