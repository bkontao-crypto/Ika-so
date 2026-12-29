# Audit des comptes et des Superadmins (29/12/2026) — lecture du code, pas de la production

## Conforme dans le code
- Deux emplacements Superadmin au plus : index unique (093), déclencheur (139) et contrôle serveur.
- Le dernier titulaire actif ne peut pas être rétrogradé ; personne ne change son propre rôle ; changements journalisés.
- Un lien de réinitialisation n'est possible que pour un rang strictement inférieur.

## Écarts avec l'ordonnance
- « Exactement deux » : le code garantit au plus deux et au moins un, pas deux.
- Double authentification : obligatoire seulement si le réglage `mfa_required` est activé (désactivé à l'installation) ; exige `MFA_ENCRYPTION_KEY`.
- Connexion Facebook et X : absente (Google seulement).
- Inscription par numéro de téléphone seul : absente (@identifiant ou e-mail, puis vérification du téléphone).

## Corrigé
- En production, `BOOTSTRAP_ADMIN=true` sans adresse donnait le rôle au premier inscrit. L'adresse est désormais obligatoire.
- Reste vrai : l'e-mail n'étant pas vérifié à l'inscription, retirer `BOOTSTRAP_ADMIN` dès le premier Superadmin créé.

## À vérifier sur la base réelle (lecture seule)
    select superadmin_slot, account_status, count(*) from ika_profiles where staff_role = 'SUPERADMIN' group by 1, 2;
    select value from ika_settings where key = 'mfa_required';
