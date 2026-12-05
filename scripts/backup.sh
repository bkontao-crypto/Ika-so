#!/usr/bin/env bash
# Sauvegarde PostgreSQL chiffrée et copiée hors de Render.
# Exécution depuis un runner de confiance (poste admin / tâche planifiée dédiée), pas dans le service web.
# Variables obligatoires : DATABASE_URL, BACKUP_REMOTE (destination rclone), BACKUP_AGE_RECIPIENT.
# Exemple : BACKUP_REMOTE='r2:ika-so-backups/prod' BACKUP_AGE_RECIPIENT='age1...' DATABASE_URL='postgresql://...' scripts/backup.sh
set -Eeuo pipefail
umask 077

: "${DATABASE_URL:?DATABASE_URL est requis}"
: "${BACKUP_REMOTE:?BACKUP_REMOTE est requis (destination rclone hors du serveur)}"
: "${BACKUP_AGE_RECIPIENT:?BACKUP_AGE_RECIPIENT est requis (clé publique age)}"

# Retire immédiatement l'URL exportée : les outils de préparation n'en ont pas besoin.
database_url="$DATABASE_URL"
export -n database_url
unset DATABASE_URL

for cmd in pg_dump pg_restore age rclone sha256sum python3; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Commande requise absente : $cmd" >&2; exit 127; }
done

stamp="$(date -u +%Y%m%dT%H%M%SZ)"
name="ika-so-${stamp}.dump.age"
tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/ika-so-backup.XXXXXX")"
trap 'rm -rf "$tmpdir"' EXIT
chmod 700 "$tmpdir"
raw="$tmpdir/ika-so-${stamp}.dump"
publish="$tmpdir/publish"
mkdir -m 700 "$publish"
encrypted="$publish/$name"

# Décompose DATABASE_URL dans les variables libpq : le secret ne passe pas dans les arguments de pg_dump.
unset PGHOST PGHOSTADDR PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY PGPASSFILE
# Le secret est transmis uniquement sur stdin au parseur Python.
eval "$(printf '%s' "$database_url" | python3 -c '
import shlex, sys
from urllib.parse import urlsplit, unquote, parse_qs
u = urlsplit(sys.stdin.read())
if u.scheme not in ("postgres", "postgresql") or not u.hostname: raise SystemExit("DATABASE_URL PostgreSQL invalide.")
q = parse_qs(u.query)
v = {"PGHOST":u.hostname,"PGPORT":str(u.port or 5432),"PGUSER":unquote(u.username),"PGPASSWORD":unquote(u.password),"PGDATABASE":unquote(u.path.lstrip("/").split("/",1)[0])}
for key in ("sslmode","sslrootcert","sslcert","sslkey"):
    if q.get(key): v[{"sslmode":"PGSSLMODE","sslrootcert":"PGSSLROOTCERT","sslcert":"PGSSLCERT","sslkey":"PGSSLKEY"}[key]] = q[key][0]
for k, value in v.items(): print("export " + k + "=" + shlex.quote(value))
')"
unset database_url
# pg_dump produit un format custom ; aucun fichier non chiffré ne quitte le répertoire temporaire.
pg_dump --format=custom --no-owner --no-privileges --file="$raw"
# L'inspection de l'archive ne se connecte pas à PostgreSQL : elle ne reçoit aucun secret libpq.
env -u PGHOST -u PGHOSTADDR -u PGPORT -u PGUSER -u PGPASSWORD -u PGDATABASE \
  -u PGSSLMODE -u PGSSLROOTCERT -u PGSSLCERT -u PGSSLKEY -u PGPASSFILE \
  pg_restore --list "$raw" >/dev/null
unset PGHOST PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY PGPASSFILE
age --recipient "$BACKUP_AGE_RECIPIENT" --output "$encrypted" "$raw"
test -s "$encrypted"
(
  cd "$publish"
  sha256sum "$name" > "$name.sha256"
)

# Destination distante obligatoire : ne pas considérer le disque éphémère Render comme une sauvegarde.
rclone mkdir "$BACKUP_REMOTE"
rclone copyto "$encrypted" "$BACKUP_REMOTE/$name"
rclone copyto "$encrypted.sha256" "$BACKUP_REMOTE/$name.sha256"
# Vérification distante par comparaison du contenu téléchargé, pas seulement du nom ou de la taille.
rclone check "$publish" "$BACKUP_REMOTE" --one-way --download

echo "SAUVEGARDE CHIFFRÉE ET VÉRIFIÉE : $BACKUP_REMOTE/$name"
echo "Empreinte : $BACKUP_REMOTE/$name.sha256"
