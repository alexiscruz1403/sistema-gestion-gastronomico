#!/usr/bin/env bash
# Deploy en la VPS: lo ejecuta GitHub Actions por SSH (también se puede correr a mano).
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/apps/gastronomico}"
cd "$APP_DIR"

echo "→ Actualizando código"
git fetch --prune origin main
git reset --hard origin/main

echo "→ Dependencias"
corepack enable >/dev/null 2>&1 || true
pnpm install --frozen-lockfile

echo "→ Build"
pnpm build

echo "→ Migraciones"
pnpm --filter @gastro/api db:deploy

echo "→ Reinicio con PM2"
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save

echo "✓ Deploy terminado: $(git rev-parse --short HEAD)"
