#!/usr/bin/env bash
# Backup diario de gastronomico_db a Cloudflare R2 (backups/gastronomico/), retención de 7 días.
# Solo usa Docker (aws CLI en contenedor). Credenciales en ~/portfolio/secrets.env:
#   BACKUP_BUCKET, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT
# Cron del usuario deploy:
#   15 4 * * * bash $HOME/apps/gastronomico/deploy/backup.sh >> $HOME/logs/backup-gastronomico.log 2>&1
set -euo pipefail

SECRETS="${SECRETS:-$HOME/portfolio/secrets.env}"
DB=gastronomico_db
PREFIX=backups/gastronomico
RETENTION_DAYS=7
STAMP="$(date -u +%Y-%m-%dT%H%M%SZ)"
KEY="${PREFIX}/${DB}-${STAMP}.dump"

bucket="$(grep -E '^BACKUP_BUCKET=' "$SECRETS" | cut -d= -f2-)"
endpoint="$(grep -E '^AWS_ENDPOINT=' "$SECRETS" | cut -d= -f2-)"
aws() {
  docker run --rm -i --env-file <(grep -E '^AWS_(ACCESS_KEY_ID|SECRET_ACCESS_KEY)=' "$SECRETS") \
    -e AWS_DEFAULT_REGION=auto amazon/aws-cli:2.27.0 --endpoint-url "$endpoint" "$@"
}

docker exec portfolio-postgres pg_dump -U postgres -d "$DB" --format=custom --no-owner \
  | aws s3 cp - "s3://${bucket}/${KEY}" --only-show-errors
echo "$(date -u +%FT%TZ) ✓ ${KEY}"

cutoff="$(date -u -d "-${RETENTION_DAYS} days" +%Y-%m-%dT%H%M%SZ)"
aws s3 ls "s3://${bucket}/${PREFIX}/" | awk '{print $4}' | while read -r name; do
  stamp="${name#"${DB}-"}"; stamp="${stamp%.dump}"
  if [[ -n "$stamp" && "$stamp" < "$cutoff" ]]; then
    aws s3 rm "s3://${bucket}/${PREFIX}/${name}" --only-show-errors
    echo "  borrado (más de ${RETENTION_DAYS} días): ${name}"
  fi
done
