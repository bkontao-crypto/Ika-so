# Rapport intermédiaire — TASK-032 callback PayDunya

Date : 06 décembre 2026.

- Branche dédiée créée depuis le commit de `main` `c4415981fd50b4ff789a29b21246b0b3834baae8`.
- Fichier de test modifié : `test/payouts-pg.test.js`.
- Commit actuel : `c42057f35538a4d2493a4221bc43c47eea94f6f2`.
- Scénarios HTTP ajoutés : signature invalide, token inconnu, statut serveur pending, indisponibilité fournisseur.
- Infrastructure : Express réel, requêtes HTTP locales, PostgreSQL jetable, réseau fournisseur simulé.
- Exécution locale : non effectuée ; ne pas confondre code ajouté et test exécuté.
- CI : en attente de création de PR.
- Production : aucune intervention ; aucun secret réel ni appel PayDunya réel.
- Retraits : toujours désactivés.
- Suite : contrôler le CI sur le HEAD exact, corriger seulement les échecs démontrés, puis mettre à jour ce rapport et les documents de suivi.
