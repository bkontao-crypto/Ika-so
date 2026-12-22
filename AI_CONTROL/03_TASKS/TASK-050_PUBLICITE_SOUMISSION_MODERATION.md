## État consolidé — 22/12/2026

- TASK-050 intégrée par les PR #268, #269, #270 et #344 ; CI ciblage #6256 réussie.
- Ciblage territoire, catégorie et contexte de navigation ; plafond de 3 impressions par campagne et visiteur sur 24 h ; aucun profilage sensible.
- Recette authentifiée exhaustive et validation fonctionnelle du propriétaire non confirmées.
- Migration 138 présente dans le dépôt ; application sur Neon non vérifiée. Aucune opération de base dans cette réconciliation.

## État consolidé — 22/12/2026

- TASK-050 intégrée par les PR #268, #269, #270 et #344 ; CI ciblage #6256 réussie.
- Ciblage territoire, catégorie et contexte de navigation ; plafond de 3 impressions par campagne et visiteur sur 24 h ; aucun profilage sensible.
- Recette authentifiée exhaustive et validation fonctionnelle du propriétaire non confirmées.
- Migration 138 présente dans le dépôt ; application sur Neon non vérifiée. Aucune opération de base dans cette réconciliation.



## Correction de statut après fusion UI — 13/12/2026

Cette section actualise et remplace les mentions antérieures indiquant que la PR #268 était encore ouverte en brouillon.

- PR #268 a été fusionnée dans `Nouvelle/Conception_de_sponsoring` le 13/12/2026 ; son état GitHub est fermé/fusionné. Son URL est https://github.com/bkontao-crypto/Ika-so/pull/268.
- La tête de la branche de test vérifiée après les mises à jour de suivi est `97b638c50bc4a6ece168565774f68e4e0661e71f`.
- Run post-fusion #49134371760 : terminé avec succès ; jobs `test`, `docker` et `service-worker` réussis. La description de PR #268 rapporte 1179/1179 tests réussis, 0 échec.
- Comparaison au moment du contrôle : la branche de test est 83 commits en avance sur `main`, sans retard ; `main` reste au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- La PR #266 de promotion vers `main` reste ouverte, intacte et non fusionnée.
- La recette visuelle réelle desktop/mobile et clair/sombre n'est pas réalisée. Aucun environnement/URL de préproduction n'est consigné ; la validation CI ne vaut pas validation visuelle.
- Les limites fonctionnelles restantes sont : pas de formulaire/moteur de ciblage d'audience, pas de moteur complet vidéo/carrousel/téléphone/WhatsApp, pas de tarification/paiement/activation/diffusion commerciale. Le téléversement direct a été livré ensuite par la PR #269. Q41 reste indécidée.
- Aucun déploiement, aucune opération Neon/Render/production et aucune fusion vers `main` n'ont été effectués dans cette étape.


## Correctif UX — téléversement direct et formulaire simplifié — 13/12/2026

- Autorisation niveau A consignée dans AI_CONTROL/09_DECISIONS/APPROVALS.md à la suite de la demande du propriétaire de pouvoir choisir une image plutôt que saisir un chemin, et de simplifier le formulaire.
- Branche de travail dédiée : fix/task-050-upload-image-formulaire-simple-2026-12-13 ; base de branche de test : 250e4b79525de3551a716bbea92acd582382a089.
- Formulaire principal : nom, objectif, image, texte publicitaire et destination. Les réglages secondaires sont repliés dans « Options avancées ».
- Téléversement JPEG/PNG/WebP, 2 Mo maximum ; le serveur valide le contenu binaire avec le mécanisme de stockage PostgreSQL existant. Aucune migration ni aucun fournisseur de stockage nouveau.
- Le média reste privé au propriétaire et au personnel avant activation ; il est publiquement lisible uniquement lorsque la campagne SPONSORED est effectivement ACTIVE.
- Le remplacement du visuel est disponible lors d'une correction/resoumission ; le visuel précédent est conservé si aucun nouveau fichier n'est choisi.
- Tests ajoutés : stockage d'une image PNG à la soumission, rejet d'un contenu dont le format réel ne correspond pas au MIME, assertions UI du sélecteur et du formulaire replié.
- PR #269 fusionnée par le propriétaire dans `Nouvelle/Conception_de_sponsoring` le 13/12/2026 ; commits de merge `5d1992c5331484a70273d85fb1126706ef68c5a7`. Runs #49156858488 et #49163760064 vérifiés : jobs `test`, `docker` et `service-worker` réussis sur les deux runs.
- Exclusions maintenues : aucune migration, aucun tarif/paiement/activation commerciale, aucune opération Render/Neon/production, aucun déploiement, aucune fusion vers main.


## Addendum de réconciliation — 15/12/2026

### PR et CI vérifiées sur la branche de test
- PR #268 — interfaces annonceur et modération : fusionnée le 13/12/2026, commit de merge `766dc69bb0613c9fd4bfedaa382b37c8968d1edb`. Run #49134371760 : jobs `test`, `docker` et `service-worker` réussis ; la description de PR rapporte 1 179 tests réussis, 0 échec.
- PR #269 — formulaire simplifié et téléversement direct : fusionnée le 13/12/2026, commit de merge `5d1992c5331484a70273d85fb1126706ef68c5a7`. Runs #49156858488 et #49163760064 : les trois jobs `test`, `docker` et `service-worker` sont terminés avec succès sur les deux runs.
- PR #270 — destinations des notifications de modération : fusionnée le 13/12/2026, commit de merge `042bf775dd995ca8c43ac714a9b38aa544c721f8`. Runs #49165472551 et #49169308193 : les trois jobs `test`, `docker` et `service-worker` sont terminés avec succès sur les deux runs.
- PR #271 relève de TASK-051 (intégration des campagnes aux emplacements publics et accès agence), pas du périmètre TASK-050. Elle a été fusionnée le 13/12/2026, commit `e62f0083a2e3ef42ad5be608c47e7da075d3c83d` ; run #49170505679 annoncé dans la PR : 1 187 tests réussis, Docker et empreinte Service Worker réussis. Sa recette réelle desktop/mobile reste à faire.
- PR #276 (TASK-025) a été fusionnée par le propriétaire le 15/12/2026, commit `5096c3eb324a3ac9b775206bd6b899a25a888a27`. Run #49439615804 vérifié : jobs `test`, `docker` et `service-worker` réussis.
- La PR #266 vers `main` est toujours ouverte ; elle n'a pas été modifiée. La branche de test est actuellement au commit `5096c3eb324a3ac9b775206bd6b899a25a888a27`.

### Correction des informations périmées
- La mention antérieure « pas de téléversement direct » est obsolète : le sélecteur de fichier et le stockage avec validation serveur ont été livrés par PR #269.
- Les anciennes mentions « CI en attente » des PR #268 à #270 sont remplacées par les résultats vérifiés ci-dessus.
- La CI verte atteste les jobs automatisés, pas une recette visuelle ou fonctionnelle réelle en préproduction.

### Reste réellement à faire
1. Exécuter la recette authentifiée desktop/mobile en préproduction pour le parcours annonceur et la file de modération ; ne pas la déclarer faite sans environnement et comptes de test accessibles.
2. Traiter séparément le formulaire et le moteur de ciblage d'audience.
3. Intégrer, dans des tâches et autorisations distinctes, les moteurs vidéo/carrousel/téléphone/WhatsApp, ainsi que tarification, paiement, activation et diffusion commerciale.
4. Conserver Q41 (prolongation de campagne) comme décision métier indécidée ; aucune règle ne doit être supposée.

Aucune opération Render/Neon/production, aucun déploiement, aucun paiement réel et aucune fusion vers `main` n'ont été effectués dans cette réconciliation.


### TASK-050 — moteur de ciblage publicitaire
- Date : 21/12/2026. Formulation du propriétaire : « applique ces cinq règles pour développer le moteur de ciblage publicitaire de TASK-050 ».
- Niveau : C, car le plafonnement de fréquence nécessite la migration additive 138 ; fusion réservée au propriétaire.
- Règles validées : territoire pays/ville/commune/quartier ; catégorie ; audience limitée au contexte de navigation et aux catégories consultées ; limitation de fréquence ; équité entre annonceurs sans priorité budgétaire.
- Périmètre : champs territoriaux complémentaires, validation stricte de l'audience, sélection serveur tenant compte des contextes et catégories, cookie visiteur aléatoire HTTP-only avec stockage du seul hash SHA-256, plafond initial de trois impressions par campagne et par visiteur sur 24 heures, un quota de campagnes par annonceur selon le nombre d'annonceurs éligibles : priorité à une diffusion par annonceur avant toute répétition et rotation selon les impressions/dernière diffusion.
- Fichiers : `server/services/stats.js`, `server/routes/index.js`, `server/services/campaign-moderation.js`, `public/js/pages/campaigns.js`, `public/js/components/sponsored-placement.js`, `test/campaign-placement-ui.test.js`, migration 138 et son rollback, suivis de tâche.
- Exclusions : aucune donnée sensible, aucun profilage personnel, aucune tarification/budget/paiement supplémentaire, aucune modification de `main`, aucune fusion sans clic du propriétaire, aucun déploiement, aucune migration réelle ni opération Render/Neon/production.
- Branche de travail : `feat/task-050-audience-targeting-engine-2026-12-21`, issue de `Nouvelle/Conception_de_sponsoring`.
- État : développement en cours ; tests et CI à vérifier sur le HEAD final.
