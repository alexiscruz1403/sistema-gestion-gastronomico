# Sistema de Gestión Gastronómico

Plataforma para que restaurantes gestionen pedidos en el salón, para retirar y online: carta pública por QR,
pantalla de cocina en tiempo real y pantalla de pedidos listos. Proyecto de portfolio fullstack.

**Stack:** Next.js (App Router) · NestJS · PostgreSQL + Prisma · TypeScript estricto · pnpm + Turborepo.

> Estado: **Etapa 0: Fundaciones** (monorepo, base de datos, auth con roles y panel del personal).

## Estructura

```
apps/
  api/        NestJS: API REST /api/v1, Prisma, auth JWT + refresh rotativo
  web/        Next.js: login, panel del personal por rol (diseño "Mise")
packages/
  shared/     Enums, esquemas Zod, máquina de estados del pedido, rutas por rol
  config/     tsconfig y ESLint compartidos
deploy/       Docker Compose de la VPS (Caddy + Postgres compartidos), deploy y backup
Dockerfile    Imágenes de producción: api, migrate y web
```

## Cómo correrlo

Requisitos: Node 22, pnpm 9 (`corepack enable`) y Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm db:up          # PostgreSQL en Docker (bases gastronomico_dev y gastronomico_test)
pnpm db:migrate     # aplica las migraciones
pnpm db:seed        # restaurante demo, usuarios y carta
pnpm dev            # web en http://localhost:3000 · API en http://localhost:4000
```

Si ya tenés otro PostgreSQL en el puerto 5432, creá un `.env` en la raíz con `POSTGRES_HOST_PORT=5435`
y ajustá el puerto en `DATABASE_URL` / `DATABASE_URL_TEST` de `apps/api/.env`.

- Swagger: http://localhost:4000/api/docs
- Healthcheck: http://localhost:4000/api/v1/health

### Usuarios demo

Todos usan la contraseña definida en `SEED_DEMO_PASSWORD` (por defecto `demo-almacen-2026`).

| Rol            | Email                     | Entra a   |
| -------------- | ------------------------- | --------- |
| Administración | `admin@almacentano.demo`  | `/admin`  |
| Caja           | `caja@almacentano.demo`   | `/caja`   |
| Mozo           | `mozo@almacentano.demo`   | `/salon`  |
| Cocina         | `cocina@almacentano.demo` | `/cocina` |

## Scripts

| Comando                            | Qué hace                                                   |
| ---------------------------------- | ---------------------------------------------------------- |
| `pnpm dev`                         | Levanta shared (watch), API y web                          |
| `pnpm lint` / `pnpm typecheck`     | ESLint y TypeScript en todo el monorepo                    |
| `pnpm test`                        | Tests unitarios (Vitest)                                   |
| `pnpm test:e2e`                    | Tests e2e de la API (Supertest) contra `gastronomico_test` |
| `pnpm build`                       | Build de producción                                        |
| `pnpm db:migrate` / `pnpm db:seed` | Migraciones y datos de demo                                |

## Auth

- Access token JWT de 15 min, solo en memoria del navegador.
- Refresh token opaco en cookie `httpOnly` + `SameSite=Lax` (+ `Secure` en producción), guardado como hash
  y **rotado** en cada uso. Reusar un token ya rotado (fuera de una ventana de 30 s) revoca todas las sesiones.
- Guards globales: `JwtAuthGuard` (con `@Public()` para excepciones) y `RolesGuard` (`@Roles(...)`).
- Rate limiting en login/refresh, Helmet, CORS restringido, errores con formato
  `{ statusCode, error, message, details? }`.

## Despliegue

Todo en Docker en una VPS compartida: Caddy y PostgreSQL comunes al portfolio, API y web del proyecto; CI/CD con GitHub Actions. Ver [deploy/README.md](deploy/README.md).
