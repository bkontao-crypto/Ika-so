# Relais IKA SÔ — 13/12/2026 — TASK-050, cadrage technique

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Base vérifiée : commit `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`, identique à `main` au moment de l'ouverture.
- PR ouvertes au contrôle initial : aucune.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre son périmètre.
- Tâche courante : TASK-050 — publicité V1, soumission et modération.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Niveau A pour audit ciblé, code réversible, tests et PR brouillon ; aucune fusion.
- Aucun code applicatif, schéma SQL, migration, configuration, donnée ou environnement de production modifié.

## Résultat de l'étape

La tâche TASK-050 et son verrou CURRENT_TASK ont été créés sur la branche temporaire dédiée. Le parcours existant a été inspecté dans :
- `server/services/agency-subscriptions.js`
- `server/routes/index.js`
- `public/js/pages/formules.js`
- `server/services/stats.js`
- `server/services/monetization.js`
- `server/lib/monetization-policy.js`
- `server/services/moderation.js`

Constats :
1. Le service de campagne et la page client sont réservés aux catégories AGENCY/ADVERTISER ; la page client commande et paie immédiatement après création.
2. Le formulaire actuel est limité à une annonce publiée liée ; le service accepte aussi visuel + lien interne/HTTPS, mais le parcours client ne l'expose pas.
3. Les états de campagne gérés par le service sont DRAFT, ACTIVE, PAUSED et ENDED ; la période payée démarre lors du passage à ACTIVE après paiement.
4. Aucune file de modération publicitaire dédiée ni endpoint de soumission/recours n'a été identifié dans le parcours inspecté. La modération existante couvre notamment les annonces immobilières.
5. Le Monetization Manager contrôle globalement le module, les catégories du compte, les catégories du produit, le pays, l'activité du produit et les conditions.

## Blocage de niveau C

Le cahier publicitaire du 12/12/2026 exige soumission → modération → tarif présenté → paiement confirmé → programmation/activation. Le workflow TASK-016 existant fait payer avant approbation de diffusion. Pour ne pas facturer une campagne avant sa modération et tracer les décisions, le modèle persistant doit distinguer les états de soumission/revue et conserver l'historique de modération. L'ouverture aux différents types de comptes implique aussi de revoir proprement les règles de catégories du produit et du module.

Le service actuel ne possède pas ces états de cycle de revue. Une mise en œuvre fiable requiert une migration additive et des tests PostgreSQL isolés. Cela relève du niveau C et attend une autorisation explicite du propriétaire. Aucun code applicatif ni migration n'a été écrit.

## Prochaine action exacte

Après autorisation de niveau C : concevoir puis ajouter une migration additive de cycle de revue publicitaire et de traçabilité, sans exécution en production ; écrire les tests PostgreSQL isolés et les contrats de service/API. Ensuite seulement, implémenter la file Superadmin/modération et le formulaire client complet.

## Garde-fous

Aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration exécutée en production, aucun paiement/remboursement réel, aucun message réel, aucune activation commerciale. Fonctions commerciales désactivées par défaut. La question 41 reste non décidée et hors blocage.
