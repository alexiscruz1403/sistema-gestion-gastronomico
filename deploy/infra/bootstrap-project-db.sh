#!/usr/bin/env bash
# Crea (si no existen) la base y el usuario de un proyecto en el Postgres compartido.
# La contraseña se genera acá y solo se escribe en el archivo de entorno del proyecto.
# Uso: bootstrap-project-db.sh <base> <usuario> <archivo-env> <nombre-variable>
set -euo pipefail
DB="$1"; ROLE="$2"; ENV_FILE="$3"; VAR="$4"

if grep -q "^${VAR}=" "$ENV_FILE" 2>/dev/null; then
  echo "· ${VAR} ya existe en ${ENV_FILE}: no se toca la base"
  exit 0
fi

PASS="$(openssl rand -hex 24)"
# La contraseña va por stdin (no por argumentos) para que no aparezca en `ps`. Es hex: sin comillas que escapar.
docker exec -i portfolio-postgres psql -U postgres -v ON_ERROR_STOP=1 <<SQL
\set role '${ROLE}'
\set db '${DB}'
\set pass '${PASS}'
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', :'role', :'pass')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'role') \gexec
SELECT format('ALTER ROLE %I PASSWORD %L', :'role', :'pass') \gexec
SELECT format('CREATE DATABASE %I OWNER %I', :'db', :'role')
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'db') \gexec
SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', :'db') \gexec
SQL
docker exec portfolio-postgres psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -c "ALTER SCHEMA public OWNER TO \"$ROLE\"" >/dev/null

umask 077
echo "${VAR}=postgresql://${ROLE}:${PASS}@portfolio-postgres:5432/${DB}" >> "$ENV_FILE"
echo "✓ Base ${DB} y usuario ${ROLE} listos; URL guardada en ${ENV_FILE}"
