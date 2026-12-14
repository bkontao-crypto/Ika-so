

## Correction de statut après fusion UI — 13/12/2026

Cette section actualise et remplace les mentions antérieures indiquant que la PR #268 était encore ouverte en brouillon.

- PR #268 a été fusionnée dans `Nouvelle/Conception_de_sponsoring` le 13/12/2026 ; son état GitHub est fermé/fusionné. Son URL est https://github.com/bkontao-crypto/Ika-so/pull/268.
- La tête de la branche de test vérifiée après les mises à jour de suivi est `97b638c50bc4a6ece168565774f68e4e0661e71f`.
- Run post-fusion #49134371760 : terminé avec succès ; jobs `test`, `docker` et `service-worker` réussis. La description de PR #268 rapporte 1179/1179 tests réussis, 0 échec.
- Comparaison au moment du contrôle : la branche de test est 83 commits en avance sur `main`, sans retard ; `main` reste au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- La PR #266 de promotion vers `main` reste ouverte, intacte et non fusionnée.
- La recette visuelle réelle desktop/mobile et clair/sombre n'est pas réalisée. Aucun environnement/URL de préproduction n'est consigné ; la validation CI ne vaut pas validation visuelle.
- Les limites fonctionnelles restent celles listées ci-dessus : pas de téléversement direct, pas de formulaire d'audience, pas de moteur complet vidéo/carrousel/téléphone/WhatsApp, pas de tarification/paiement/activation/diffusion commerciale. Q41 reste indécidée.
- Aucun déploiement, aucune opération Neon/Render/production et aucune fusion vers `main` n'ont été effectués dans cette étape.


## Correctif UX — téléversement direct et formulaire simplifié — 13/12/2026

- Autorisation niveau A consignée dans AI_CONTROL/09_DECISIONS/APPROVALS.md à la suite de la demande du propriétaire de pouvoir choisir une image plutôt que saisir un chemin, et de simplifier le formulaire.
- Branche de travail dédiée : fix/task-050-upload-image-formulaire-simple-2026-12-13 ; base de branche de test : 250e4b79525de3551a716bbea92acd582382a089.
- Formulaire principal : nom, objectif, image, texte publicitaire et destination. Les réglages secondaires sont repliés dans « Options avancées ».
- Téléversement JPEG/PNG/WebP, 2 Mo maximum ; le serveur valide le contenu binaire avec le mécanisme de stockage PostgreSQL existant. Aucune migration ni aucun fournisseur de stockage nouveau.
- Le média reste privé au propriétaire et au personnel avant activation ; il est publiquement lisible uniquement lorsque la campagne SPONSORED est effectivement ACTIVE.
- Le remplacement du visuel est disponible lors d'une correction/resoumission ; le visuel précédent est conservé si aucun nouveau fichier n'est choisi.
- Tests ajoutés : stockage d'une image PNG à la soumission, rejet d'un contenu dont le format réel ne correspond pas au MIME, assertions UI du sélecteur et du formulaire replié.
- CI et revue finale du diff : en attente de la PR ; aucun test n'est déclaré réussi avant le résultat GitHub Actions.
- Exclusions maintenues : aucune migration, aucun tarif/paiement/activation commerciale, aucune opération Render/Neon/production, aucun déploiement, aucune fusion vers main.
