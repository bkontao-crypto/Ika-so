# Tâche courante — TASK-053 : prolongation manuelle des campagnes publicitaires

- Date : 19/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de base vérifié `2ee07a282ee36f74da2c4b8d5a2ea759b3ba098a`.
- Branche de travail : `feat/task-053-manual-campaign-renewal-2026-12-19`.
- Autorisation : option A de la question 41 validée par le propriétaire ; niveau A. Fusion de la PR #332 explicitement autorisée par le propriétaire et exécutée.
- Objectif : permettre à un annonceur de prolonger manuellement une campagne après expiration, par nouvelle commande et nouveau paiement.
- Diagnostic : TASK-052 ne permettait que l'achat initial d'une campagne DRAFT sans commande antérieure. Le service refusait une campagne déjà commandée ; l'activateur exigeait le même état ; l'espace annonceur ne proposait aucune nouvelle commande après échéance.
- Modifications : le service calcule `can_renew` après expiration et autorise une nouvelle commande uniquement si la dernière modération est approuvée ; l'activateur autorise l'achat initial ou une période échue et recontrôle l'échéance dans l'UPDATE d'activation ; l'espace annonceur expose une action manuelle de nouvelle durée.
- Tests ajoutés : PostgreSQL — refus avant échéance, refus si l'approbation n'est plus valide, nouvelle commande et activation d'une période payée ; contrat UI — présence de l'action de renouvellement.
- Documentation : décision Q41 ajoutée à `CAHIER_DES_CHARGES.md`, registre `APPROVALS.md`, fiche TASK-053, backlog ; TASK-052 renvoie vers TASK-053.
- Migrations/dépendances : aucune. Produits de sponsoring inchangés ; aucun paiement réel.
- Tests locaux : non exécutés (accès réseau GitHub indisponible depuis l'environnement d'exécution). CI GitHub sur le HEAD final `7535191cd92e7efba05de3303e40ef3c835f0a54` : test PostgreSQL/unitaires, Docker et Service Worker tous réussis.
- PR #332 fusionnée par squash dans `Nouvelle/Conception_de_sponsoring` après réussite des trois jobs CI. Commit de fusion : `9586942b430dee7c699836ba4cdbc09899d5dc22`.
- Exclusions respectées : aucune modification de `main`, aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel.
- Prochaine action : contrôle fonctionnel intégré sur la branche de test avant toute proposition de livraison vers `main`.
