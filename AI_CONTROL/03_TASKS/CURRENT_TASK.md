# Tâche courante — TASK-050 : publicité V1, soumission et modération

- Date : 13/12/2026.
- Base : `Nouvelle/Conception_de_sponsoring` au commit `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- Autorisation : CONTINUER — niveau A pour audit ciblé, développement réversible, tests et PR brouillon.
- Niveau C : toute migration, modification de production/configuration, dépendance ou règle AI_CONTROL est exclue et exige une autorisation distincte.
- Branche : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR cible : `Nouvelle/Conception_de_sponsoring` exclusivement.
- Statut : EN COURS — inspection ciblée terminée ; conception de l'étape de transition/modération bloquée par besoin de migration additive (niveau C).
- Référence : `AI_CONTROL/03_TASKS/TASK-050_PUBLICITE_SOUMISSION_MODERATION.md`.

## Périmètre actif

Premier parcours de publicité commerciale : soumission par les types de comptes autorisés selon contrôles applicables, création des contenus, modération avant tarification/paiement, refus/correction/nouvelle soumission/recours. L'annuaire professionnel et les partenaires boostés sont distincts et hors de ce premier lot.

La spécification du 12/12/2026 (décisions 1 à 40) prévaut sur le workflow historique TASK-016 lorsqu'ils divergent. La question 41 reste hors blocage.

## Résultats de l'inspection ciblée

- `server/services/agency-subscriptions.js` : `myCampaigns`, `createCampaign` et `createSponsorshipOrder` n'acceptent que les catégories AGENCY/ADVERTISER.
- `server/routes/index.js` : endpoints client GET/POST `/me/campaigns` et POST `/me/campaigns/:id/sponsorship-order` ; pas d'endpoint dédié de soumission/modération des campagnes dans le parcours inspecté.
- `public/js/pages/formules.js` : crée la campagne puis la commande et lance immédiatement le paiement ; formulaire limité à une annonce publiée liée, sans format visuel+lien, vidéo, carrousel ni destination/téléphone/WhatsApp.
- `server/services/stats.js` : états gérés par le service `DRAFT, ACTIVE, PAUSED, ENDED` ; l'approbation actuelle d'une campagne payée démarre la période de diffusion. L'aperçu marketing ne constitue pas une file de modération.
- `server/services/monetization.js` et `server/lib/monetization-policy.js` : l'éligibilité commerciale est contrôlée à la fois par catégories de compte, règles du module et catégories du produit ; ouvrir la soumission à tous les types ne se résume donc pas à retirer un contrôle dans le service.
- `server/services/moderation.js` concerne la file des annonces immobilières et des signalements ; aucune file de revue publicitaire dédiée n'a été identifiée dans les routes consultées.

## Blocage et prochaine action

Le flux actuel n'a pas d'état persistant distinct « soumis/en revue/approuvé/refusé » pour les campagnes. Le service ne connaît que DRAFT/ACTIVE/PAUSED/ENDED. Respecter le workflow du cahier du 12/12 (modération avant tarif et paiement) exige donc une évolution additive du modèle d'état et de sa traçabilité, ainsi que des contrôles commerciaux alignés.

Cette évolution touche le schéma SQL et relève du niveau C selon `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md`. Aucun fichier applicatif ni SQL n'a été modifié. En attente de l'autorisation explicite de préparer une migration additive sur la branche de test, avec tests PostgreSQL isolés uniquement.

## Exclusions

Aucun travail sur main, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration exécutée, aucun paiement/remboursement réel, aucun message réel, aucune activation commerciale. Fonctions commerciales désactivées par défaut. Ne pas inventer tarifs, taxes ou prestataire.
