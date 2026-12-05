#!/usr/bin/env bash
# Backup diario de gastronomico_db a Cloudflare R2 (backups/gastronomico/), retención 7 días.
# Cron sugerido (usuario deploy):  15 4 * * * $HOME/apps/gastronomico/deploy/backup.sh >> $HOME/logs/backup-gastronomico.log 2>&1
# Requiere: aws CLI v2 y ~/.config/gastronomico/backup.env con
#   PG_CONTAINER, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
set -euo pipefail

# shellcheck disable=SC1091
source "${BACKUP_ENV:-$HOME/.config/gastronomico/backup.env}"

DB=gastronomico_db
PREFIX="backups/gastronomico"
RETENTION_DAYS=7
STAMP="$(date -u +%Y-%m-%dT%H%M%SZ)"
FILE="$(mktemp -t gastronomico-XXXXXX.dump)"
trap 'rm -f "$FILE"' EXIT

export AWS_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" AWS_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" AWS_DEFAULT_REGION=auto
ENDPOINT="https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"

docker exec "$PG_CONTAINER" pg_dump -U postgres -d "$DB" --format=custom --no-owner > "$FILE"
aws s3 cp "$FILE" "s3://${R2_BUCKET}/${PREFIX}/${DB}-${STAMP}.dump" --endpoint-url "$ENDPOINT" --only-show-errors
echo "✓ Backup subido: ${PREFIX}/${DB}-${STAMP}.dump"

CUTOFF="$(date -u -d "-${RETENTION_DAYS} days" +%Y-%m-%dT%H%M%SZ)"
aws s3 ls "s3://${R2_BUCKET}/${PREFIX}/" --endpoint-url "$ENDPOINT" | awk '{print $4}' | while read -r key; do
  stamp="${key#${DB}-}"; stamp="${stamp%.dump}"
  if [[ -n "$stamp" && "$stamp" < "$CUTOFF" ]]; then
    aws s3 rm "s3://${R2_BUCKET}/${PREFIX}/${key}" --endpoint-url "$ENDPOINT" --only-show-errors
    echo "  borrado (> ${RETENTION_DAYS} días): ${key}"
  fi
done
