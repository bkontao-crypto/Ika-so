# Tâche courante — TASK-053 : prolongation manuelle des campagnes publicitaires

- Date : 19/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de base vérifié `2ee07a282ee36f74da2c4b8d5a2ea759b3ba098a`.
- Branche de travail : `feat/task-053-manual-campaign-renewal-2026-12-19`.
- Autorisation : option A de la question 41 validée par le propriétaire ; niveau A. PR vers la branche de test autorisée ; fusion réservée au propriétaire.
- Objectif : permettre à un annonceur de prolonger manuellement une campagne après expiration, par nouvelle commande et nouveau paiement.
- Diagnostic : TASK-052 ne permettait que l'achat initial d'une campagne DRAFT sans commande antérieure. Le service refusait une campagne déjà commandée ; l'activateur exigeait le même état ; l'espace annonceur ne proposait aucune nouvelle commande après échéance.
- Modifications : le service calcule `can_renew` après expiration et autorise une nouvelle commande uniquement si la dernière modération est approuvée ; l'activateur autorise l'achat initial ou une période échue et recontrôle l'échéance dans l'UPDATE d'activation ; l'espace annonceur expose une action manuelle de nouvelle durée.
- Tests ajoutés : PostgreSQL — refus avant échéance, refus si l'approbation n'est plus valide, nouvelle commande et activation d'une période payée ; contrat UI — présence de l'action de renouvellement.
- Documentation : décision Q41 ajoutée à `CAHIER_DES_CHARGES.md`, registre `APPROVALS.md`, fiche TASK-053, backlog ; TASK-052 renvoie vers TASK-053.
- Migrations/dépendances : aucune. Produits de sponsoring inchangés ; aucun paiement réel.
- Tests locaux : non exécutés (accès réseau GitHub indisponible depuis l'environnement d'exécution). CI requise sur le dernier HEAD de la PR.
- PR #332 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` ; le HEAD évolue avec les derniers commits de test.
- CI GitHub lancée sur la branche ; les résultats doivent être relus sur le dernier HEAD de la PR avant toute clôture.
- Exclusions : aucune modification de `main`, aucune fusion par l'agent, aucun déploiement, aucune opération Neon/Render/production.
- Prochaine action : relire le diff complet et vérifier les contrats/tests, puis ouvrir une PR vers `Nouvelle/Conception_de_sponsoring` et contrôler tous les jobs CI.
