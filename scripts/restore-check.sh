#!/usr/bin/env bash
# Teste une restauration dans une NOUVELLE base temporaire dédiée aux tests.
# N'accepte jamais DATABASE_URL comme cible implicite et ne compare jamais au serveur de production.
# Variables obligatoires : RESTORE_TEST_ADMIN_URL, RESTORE_TEST_PRODUCTION_URL (comparaison DNS/IP/port sans connexion), RESTORE_TEST_EXPECTED_HOST/DB/MARKER, BACKUP_AGE_IDENTITY.
# Usage : scripts/restore-check.sh /chemin/ika-so-....dump.age
set -Eeuo pipefail
umask 077

: "${RESTORE_TEST_ADMIN_URL:?RESTORE_TEST_ADMIN_URL est requis (connexion PostgreSQL de test, jamais production)}"
: "${RESTORE_TEST_PRODUCTION_URL:?RESTORE_TEST_PRODUCTION_URL est requis sans identifiants, uniquement pour comparer hôte et port}"
: "${RESTORE_TEST_EXPECTED_HOST:?RESTORE_TEST_EXPECTED_HOST doit correspondre exactement à hôte de test autorisé}"
: "${RESTORE_TEST_EXPECTED_DB:?RESTORE_TEST_EXPECTED_DB doit correspondre à la base admin marquée comme jetable}"
: "${RESTORE_TEST_EXPECTED_MARKER:?RESTORE_TEST_EXPECTED_MARKER doit être le commentaire unique de la base jetable}"
: "${BACKUP_AGE_IDENTITY:?BACKUP_AGE_IDENTITY est requis (chemin de la clé privée age)}"
: "${RESTORE_TEST_ALLOW_CREATE_DATABASE:?Confirmer le serveur jetable avec RESTORE_TEST_ALLOW_CREATE_DATABASE=YES_I_UNDERSTAND_THIS_IS_A_DISPOSABLE_TEST_SERVER}"
if [ "$RESTORE_TEST_ALLOW_CREATE_DATABASE" != "YES_I_UNDERSTAND_THIS_IS_A_DISPOSABLE_TEST_SERVER" ]; then
  echo "Refus : confirmation explicite du serveur PostgreSQL jetable incorrecte." >&2
  exit 1
fi
archive="${1:?fichier de sauvegarde .dump.age requis}"

if [[ ! "$RESTORE_TEST_EXPECTED_MARKER" =~ ^IKA_SO_RESTORE_TEST:[A-Za-z0-9_-]{24,}$ ]]; then
  echo "Refus : RESTORE_TEST_EXPECTED_MARKER doit être un marqueur IKA_SO_RESTORE_TEST unique (24 caractères alphanumériques minimum)." >&2
  exit 1
fi

unset PGHOST PGHOSTADDR PGPORT PGUSER PGPASSWORD PGDATABASE PGSSLMODE PGSSLROOTCERT PGSSLCERT PGSSLKEY PGPASSFILE

for cmd in psql pg_restore age sha256sum python3; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Commande requise absente : $cmd" >&2; exit 127; }
done

# Vérifie les deux URL sans transmettre leurs identifiants dans l'environnement du processus Python.
# Les URL restent dans des variables shell non exportées et sont transmises uniquement sur stdin.
admin_url="$RESTORE_TEST_ADMIN_URL"
production_url="$RESTORE_TEST_PRODUCTION_URL"
export -n admin_url production_url
unset RESTORE_TEST_ADMIN_URL RESTORE_TEST_PRODUCTION_URL
verified_hostaddr="$(printf '%s\0%s\0' "$admin_url" "$production_url" | python3 -c '
import os
import socket
import sys
from urllib.parse import urlsplit, unquote

values = sys.stdin.buffer.read().split(b"\0")
if len(values) < 3 or not values[0] or not values[1]:
    raise SystemExit("Refus : les URL PostgreSQL de test et de production sont incomplètes.")

def parse_url(name, value):
    try:
        parts = urlsplit(value.decode())
        port = parts.port or 5432
    except ValueError:
        raise SystemExit(f"{name} doit être une URL PostgreSQL valide.")
    if parts.scheme not in ("postgres", "postgresql") or not parts.hostname:
        raise SystemExit(f"{name} doit être une URL PostgreSQL valide.")
    return parts, port

def resolved_endpoints(parts, port, name):
    try:
        records = socket.getaddrinfo(parts.hostname, port, type=socket.SOCK_STREAM)
    except OSError:
        raise SystemExit(f"Refus : impossible de vérifier le point de terminaison de {name} ; résolution DNS indisponible.")
    # Conserver l'ordre fourni par getaddrinfo : il reflète la préférence du
    # système (notamment IPv4/IPv6). Un tri lexical peut épingler une famille
    # inaccessible alors qu'une autre adresse vérifiée est disponible.
    endpoints = []
    for record in records:
        endpoint = (record[4][0].split("%", 1)[0], record[4][1])
        if endpoint not in endpoints:
            endpoints.append(endpoint)
    if not endpoints:
        raise SystemExit(f"Refus : aucun point de terminaison résolu pour {name}.")
    return endpoints

test_parts, test_port = parse_url("RESTORE_TEST_ADMIN_URL", values[0])
production_parts, production_port = parse_url("RESTORE_TEST_PRODUCTION_URL", values[1])
if production_parts.username is not None or production_parts.password is not None:
    raise SystemExit("Refus : RESTORE_TEST_PRODUCTION_URL doit être sans identifiants (nom du serveur et port uniquement).")
actual_db = unquote(test_parts.path.lstrip("/").split("/", 1)[0])
expected_host = os.environ["RESTORE_TEST_EXPECTED_HOST"]
expected_db = os.environ["RESTORE_TEST_EXPECTED_DB"]

if test_parts.hostname.lower() == production_parts.hostname.lower():
    raise SystemExit("Refus : le serveur de test est identique au serveur de production ; utilisez un cluster PostgreSQL séparé.")
if test_parts.hostname.lower() != expected_host.lower():
    raise SystemExit("Refus : hôte PostgreSQL ne correspond pas à RESTORE_TEST_EXPECTED_HOST.")

test_endpoints = resolved_endpoints(test_parts, test_port, "RESTORE_TEST_ADMIN_URL")
production_endpoints = resolved_endpoints(production_parts, production_port, "RESTORE_TEST_PRODUCTION_URL")
if set(test_endpoints).intersection(production_endpoints):
    raise SystemExit("Refus : le point de terminaison PostgreSQL de test correspond à celui de production, même via un alias DNS.")

# Épingle la connexion à une adresse déjà vérifiée pour éviter un changement DNS entre contrôle et connexion.
print(test_endpoints[0][0])

if actual_db != expected_db:
    raise SystemExit("Refus : la base admin ne correspond pas à RESTORE_TEST_EXPECTED_DB.")
')"

# Décompose l'URL de test sans la placer dans les arguments ni l'environnement des processus Python.
eval "$(printf '%s' "$admin_url" | python3 -c '
import shlex, sys
from urllib.parse import urlsplit, unquote, parse_qs
u = urlsplit(sys.stdin.read())
if u.scheme not in ("postgres", "postgresql") or not u.hostname: raise SystemExit("URL PostgreSQL invalide.")
q = parse_qs(u.query)
v = {"PGHOST":u.hostname,"PGPORT":str(u.port or 5432),"PGUSER":unquote(u.username),"PGPASSWORD":unquote(u.password),"PGDATABASE":unquote(u.path.lstrip("/").split("/",1)[0])}
for key in ("sslmode","sslrootcert","sslcert","sslkey"):
    if q.get(key): v[{"sslmode":"PGSSLMODE","sslrootcert":"PGSSLROOTCERT","sslcert":"PGSSLCERT","sslkey":"PGSSLKEY"}[key]] = q[key][0]
for k, value in v.items(): print("export " + k + "=" + shlex.quote(value))
')"
unset admin_url production_url
PGHOSTADDR="$verified_hostaddr"
export PGHOSTADDR
unset verified_hostaddr

# Les outils qui ne se connectent pas à PostgreSQL ne doivent jamais hériter des secrets libpq.
without_pg_credentials() {
  env -u PGHOST -u PGHOSTADDR -u PGPORT -u PGUSER -u PGPASSWORD -u PGDATABASE \
    -u PGSSLMODE -u PGSSLROOTCERT -u PGSSLCERT -u PGSSLKEY -u PGPASSFILE "$@"
}
test -f "$archive" || { echo "Archive introuvable : $archive" >&2; exit 1; }
test -f "$archive.sha256" || { echo "Fichier de contrôle SHA-256 absent : $archive.sha256" >&2; exit 1; }
test -r "$BACKUP_AGE_IDENTITY" || { echo "Clé privée age illisible." >&2; exit 1; }

# Vérifie aussi un marqueur posé dans le commentaire de la base admin.
# À préparer uniquement sur l'instance jetable : COMMENT ON DATABASE postgres IS 'IKA_SO_RESTORE_TEST:<jeton-aléatoire>';
identity="$(psql -At -F '|' -v ON_ERROR_STOP=1 -c "SELECT current_database(), coalesce(shobj_description(oid, 'pg_database'), '') FROM pg_database WHERE datname = current_database()")"
expected_identity="$RESTORE_TEST_EXPECTED_DB|$RESTORE_TEST_EXPECTED_MARKER"
if [ "$identity" != "$expected_identity" ]; then
  echo "Refus : le nom ou le marqueur de la base PostgreSQL ne correspond pas à l'instance jetable attendue." >&2
  exit 1
fi

archive_dir="$(cd "$(dirname "$archive")" && pwd)"
archive_base="$(basename "$archive")"
(
  cd "$archive_dir"
  without_pg_credentials sha256sum --check "$archive_base.sha256"
)

tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/ika-so-restore-check.XXXXXX")"
chmod 700 "$tmpdir"
tmpdb="ika_restore_test_$(date -u +%Y%m%d%H%M%S)_$$"
target_created=0
cleanup() {
  if [ "$target_created" -eq 1 ]; then
    psql -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$tmpdb\"" >/dev/null || echo "ATTENTION : suppression de la base temporaire $tmpdb à effectuer manuellement." >&2
  fi
  rm -rf "$tmpdir"
}
trap cleanup EXIT

raw="$tmpdir/restore.dump"
without_pg_credentials age --decrypt --identity "$BACKUP_AGE_IDENTITY" --output "$raw" "$archive"
without_pg_credentials pg_restore --list "$raw" >/dev/null

# Le nom de base temporaire est généré localement ; les paramètres de connexion restent dans PG*.
psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$tmpdb\""
target_created=1
PGDATABASE="$tmpdb" pg_restore --exit-on-error --no-owner --no-privileges --dbname="$tmpdb" "$raw"

# Contrôle de schéma et volumes métier essentiels : utilisateurs, profils, annonces, justificatifs et fichiers.
table_count="$(PGDATABASE="$tmpdb" psql -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'")"
case "$table_count" in
  ''|*[!0-9]*) echo "Nombre de tables illisible après restauration : $table_count" >&2; exit 1 ;;
esac
if [ "$table_count" -lt 1 ]; then
  echo "Restauration incomplète : aucune table applicative trouvée." >&2
  exit 1
fi
core_counts="$(PGDATABASE="$tmpdb" psql -At -F '|' -v ON_ERROR_STOP=1 -c "SELECT (SELECT count(*) FROM ika_users), (SELECT count(*) FROM ika_profiles), (SELECT count(*) FROM ika_listings), (SELECT count(*) FROM ika_proofs), (SELECT count(*) FROM stored_files)")"
IFS='|' read -r users profiles listings proofs files <<< "$core_counts"
for count in "$users" "$profiles" "$listings" "$proofs" "$files"; do
  case "$count" in ''|*[!0-9]*) echo "Volumes métier illisibles après restauration : $core_counts" >&2; exit 1 ;; esac
done
printf 'Base restaurée : %s\nTables applicatives : %s\nUtilisateurs : %s\nProfils : %s\nAnnonces : %s\nJustificatifs : %s\nFichiers stockés : %s\n' "$tmpdb" "$table_count" "$users" "$profiles" "$listings" "$proofs" "$files"
echo "RESTAURATION DE TEST RÉUSSIE (base temporaire supprimée à la sortie)."
