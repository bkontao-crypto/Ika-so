# Niveaux d'accord et autonomie des agents

Créé par TASK-006 (accord de l'utilisateur du 2026-11-29). Le niveau se décide tâche par tâche. Sans mention, le niveau est **A**.

| Niveau | Mots de l'utilisateur | L'agent peut | Reste à l'utilisateur |
|---|---|---|---|
| A | `CORRIGER`, `CONTINUER` | Créer la branche, coder, tester, pousser, ouvrir la PR, suivre le contrôle `test`, documenter | Fusionner et supprimer la branche |
| B | `CORRIGER+FUSIONNER` | Tout le niveau A, puis fusionner la PR après contrôle `test` réussi, supprimer la branche de la tâche, mettre à jour le suivi | Rien d'autre, tant que les conditions ci-dessous tiennent |
| C | Imposé par le contenu de la tâche | Tout le niveau A | Fusionner par son clic personnel, et donner une autorisation distincte pour la partie sensible |

L'agent consigne le niveau dans `CURRENT_TASK.md` et `APPROVALS.md`. Un niveau ne vaut que pour la tâche nommée. Le niveau B n'est accordé à aucune tâche par ce document.

## Niveau C obligatoire
Le niveau C s'impose, même si l'utilisateur a dit `CORRIGER+FUSIONNER`, quand la tâche :
- crée ou modifie une migration (même additive) ;
- touche la production, Neon ou Render ;
- modifie `.github/workflows/`, le `Dockerfile`, un fichier `.env*` ou un secret ;
- ajoute ou change des dépendances (`package.json`, `package-lock.json`) ;
- supprime des données ou des fichiers du dépôt ;
- change les règles d'`AI_CONTROL` ou les droits des agents.
L'agent prépare alors la PR, annonce le niveau C et attend le clic de l'utilisateur.

## Conditions du niveau B (toutes obligatoires)
1. L'utilisateur a écrit `CORRIGER+FUSIONNER` pour cette tâche ; l'agent l'a consigné.
2. La tâche ne relève d'aucun cas du niveau C.
3. Le contrôle `test` est réussi sur le dernier commit de la PR. L'agent vérifie le SHA de tête et le passe à l'outil de fusion (`expectedHeadSha`). Échec ou contrôle en cours : pas de fusion.
4. Le diff reste dans le périmètre autorisé et a été relu.
5. La branche est à jour avec la branche principale et aucun autre agent n'est actif (PR ouvertes, commits récents).
6. Mode de fusion : commit de fusion (retour arrière par `git revert -m 1`).

## Après la fusion (niveau B)
- Supprimer uniquement la branche de la tâche fusionnée. Jamais la branche principale ni la branche d'un autre agent. Si l'outil de l'agent ne sait pas supprimer une branche, il le dit et la laisse.
- Mettre à jour `LIVE.md`, `CURRENT_TASK.md` (aucune tache), `TASK_BACKLOG.md` (`FUSIONNÉE`).
- `VÉRIFIÉE` seulement après contrôle du résultat réel, déploiement compris. Un agent ne l'affirme pas sans preuve.

## Déploiement Render
Le 2026-11-29, l'utilisateur a annoncé qu'il désactive le déploiement automatique et déploie lui-même. Réglage non vérifié par un agent. Tant que l'utilisateur n'a pas confirmé « Auto-Deploy : Off », considérer qu'une fusion sur la branche principale peut mettre en ligne `server/` ou `public/` et le rappeler une fois avant la première fusion de ce type au niveau B. Le déploiement reste une action de l'utilisateur.

## Retrait et échec
L'utilisateur peut retirer le niveau B à tout moment. Après une fusion qui casse le contrôle `test` sur la branche principale ou la production, la tâche repasse au niveau A et l'agent s'arrête pour prévenir l'utilisateur.

## Réglages GitHub recommandés au propriétaire (les agents ne peuvent pas les poser)
- Activer « Automatically delete head branches » : GitHub supprime la branche fusionnée sans dépendre de l'outil de l'agent.
- Exiger une PR et le contrôle `test` avant fusion sur la branche principale ; interdire le force-push.
- Limiter l'application GitHub de chaque agent aux seuls dépôts nécessaires.
- Pour un agent qui exige un jeton : jeton à granularité fine limité à ce dépôt, avec expiration courte. Il agit sous l'identité du propriétaire (il ne distingue pas l'agent de lui) et le droit d'écriture nécessaire aux PR permet aussi de fusionner. Il limite l'accès, pas la fusion.
