# UFC-app Backend

API REST + worker de scraping para datos de UFC (eventos, peleas, peleadores, highlights de YouTube).

## Requisitos

- Node.js 20+
- PostgreSQL 15+
- Docker y Docker Compose (para producción en VPS)

## Arquitectura

```
api/      → Express HTTP (solo lectura de datos)
worker/   → Cron + scrapers (Puppeteer, YouTube, ufcstats)
postgres/ → Base de datos
```

El cron y Puppeteer corren **solo en el worker**. La API nunca lanza browsers.

## Variables de entorno

Copia `.env.example` a `.env` y configura los valores:

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto de la API |
| `DB_*` | Conexión PostgreSQL |
| `JWT_SECRET` | Secreto para tokens de auth |
| `JWT_EXPIRES_IN` | Expiración JWT (ej. `7d`) |
| `CORS_ORIGIN` | Orígenes permitidos (o `*` en dev) |
| `CRON_*` | Configuración del cron (worker) |
| `ADMIN_TOKEN` | Token para `/api/admin/sync-runs` |

## Desarrollo local

```bash
npm install
cp .env.example .env
npm run migrate
npm run dev          # API con nodemon
npm run start:worker # Worker con cron (terminal separada)
```

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | API en modo desarrollo |
| `npm run start:api` | API en producción |
| `npm run start:worker` | Worker con cron |
| `npm run migrate` | Aplicar migraciones SQL |
| `npm run sync:weekly` | Sync manual completo |
| `npm run scrape:youtube` | Highlights últimas 10 carteleras |
| `npm run scrape:athletes` | Imágenes y redes (manual) |
| `npm test` | Tests unitarios |

## API

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/health` | Healthcheck |
| GET | `/api/eventos` | Eventos (paginado) |
| GET | `/api/eventos/upcoming` | Próximos con peleas |
| GET | `/api/eventos/completed` | Completados |
| GET | `/api/eventos/:id` | Evento con peleas |
| GET | `/api/peleadores` | Peleadores (paginado) |
| GET | `/api/peleadores/:id` | Perfil completo |
| GET | `/api/peleas` | Peleas (paginado) |
| POST | `/api/users/register` | Registro |
| POST | `/api/users/login` | Login |
| GET | `/api/admin/sync-runs` | Historial de syncs (ADMIN_TOKEN) |

## Producción (Docker en VPS)

### 1. Preparar el servidor

```bash
# Instalar Docker y Docker Compose en el VPS
curl -fsSL https://get.docker.com | sh
```

### 2. Configurar variables

```bash
cp .env.example .env
# Editar .env con valores reales:
# - DB_PASSWORD seguro
# - JWT_SECRET largo y aleatorio
# - CORS_ORIGIN=https://tu-app.com
# - ADMIN_TOKEN para monitoreo de syncs
```

### 3. Desplegar

```bash
git pull
docker compose up -d --build
```

Esto levanta:
- `postgres` — base de datos con volumen persistente
- `migrate` — aplica migraciones SQL (one-shot)
- `api` — Express en puerto 3000
- `worker` — cron + scrapers (Puppeteer)

### 4. Verificar

```bash
curl http://localhost:3000/api/health
# {"status":"ok","db":"ok"}

docker compose logs -f worker   # cron y syncs
docker compose logs -f api      # requests HTTP
```

### 5. Actualizar

```bash
git pull
docker compose up -d --build
```

### Monitoreo de syncs

```bash
curl -H "Authorization: Bearer TU_ADMIN_TOKEN" \
  http://localhost:3000/api/admin/sync-runs?limit=10
```


## Fuentes de datos

- **ufcstats.com** — eventos, peleas, stats de peleadores
- **ufcespanol.com** — imágenes y redes sociales (JSON API)
- **YouTube innertube** — highlights oficiales @UFC
