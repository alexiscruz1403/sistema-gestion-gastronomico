# Despliegue en la VPS

Todo corre en una VPS compartida por los 3 proyectos del portfolio (SPEC §8.1.1):
Caddy (HTTPS) → PM2 (`web:3000`, `api:4000`) → PostgreSQL en un contenedor Docker compartido.

## 1. Preparar la VPS (una sola vez, si no existe por otro proyecto)

```bash
# Como root: usuario sin root con SSH por clave
adduser --disabled-password deploy && usermod -aG sudo,docker deploy
# (copiar tu clave pública a /home/deploy/.ssh/authorized_keys y deshabilitar PasswordAuthentication)

apt update && apt install -y ufw fail2ban git curl
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw --force enable

# Docker (solo para PostgreSQL)
curl -fsSL https://get.docker.com | sh

# Node 22 + pnpm (corepack) + PM2
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt install -y nodejs
corepack enable && npm i -g pm2 && pm2 startup systemd -u deploy --hp /home/deploy

# Caddy
apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt update && apt install -y caddy
```

## 2. PostgreSQL compartido

```bash
mkdir -p ~/infra && cp deploy/infra/docker-compose.yml ~/infra/
echo "POSTGRES_PASSWORD=<superusuario>" > ~/infra/.env && chmod 600 ~/infra/.env
docker compose -f ~/infra/docker-compose.yml up -d
docker exec -i portfolio-postgres psql -U postgres -v pw="'<contraseña-app>'" < deploy/infra/init-gastronomico.sql
```

## 3. Proyecto

```bash
git clone https://github.com/alexiscruz1403/sistema-gestion-gastronomico.git ~/apps/gastronomico
cd ~/apps/gastronomico
cp apps/api/.env.example apps/api/.env   # completar (ver abajo)
bash deploy/deploy.sh
pnpm --filter @gastro/api db:seed         # solo la primera vez (datos de demo)
```

`apps/api/.env` en producción:

```
NODE_ENV=production
PORT=4000
DATABASE_URL=postgresql://gastronomico_app:<contraseña-app>@localhost:5432/gastronomico_db
JWT_ACCESS_SECRET=<openssl rand -base64 48>
CORS_ORIGIN=https://gastronomico.<tu-dominio>
SWAGGER_ENABLED=true
SEED_DEMO_PASSWORD=<contraseña de los usuarios demo>
```

Caddy: agregar el bloque de `deploy/Caddyfile.example` a `/etc/caddy/Caddyfile` y `sudo systemctl reload caddy`.

## 4. CI/CD

El job `deploy` de `.github/workflows/ci.yml` corre en cada push a `main` con CI verde. En GitHub:

- **Secrets** (environment `production`): `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (clave privada de un par dedicado al deploy), opcional `VPS_PORT`.
- **Variables**: `DEPLOY_ENABLED=true`, `PUBLIC_URL=https://gastronomico.<tu-dominio>`.

## 5. Backups

`deploy/backup.sh` hace `pg_dump` diario a R2 (`backups/gastronomico/`, 7 días). Requiere aws CLI v2 y
`~/.config/gastronomico/backup.env` (`chmod 600`) con `PG_CONTAINER=portfolio-postgres`, `R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`. Cron:

```
15 4 * * * $HOME/apps/gastronomico/deploy/backup.sh >> $HOME/logs/backup-gastronomico.log 2>&1
```
