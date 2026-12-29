# Kurumi Bot

Bot de Discord multipropósito escrito en **TypeScript** con `discord.js`, **MongoDB** (`mongoose`), **NodeLink** (audio v4), **Canvas** (`@napi-rs/canvas`) y API REST documentada con **Scalar**.

## Requisitos

- [Bun](https://bun.sh/) (o Node.js 20+)
- **MongoDB** (para gestión de proyectos `/project` e historial)
- **NodeLink** (para los comandos de música)

## Instalación

```sh
bun install
```

## Variables de entorno (`.env`)

Copia `.env.example` a `.env` y configura tus credenciales:

```env
TOKEN=tu_token_de_discord
CLIENT_ID=tu_client_id
MONGODB_URI=mongodb+srv://...
PORT=3000
API_URL=http://localhost:3000

# Permisos de /project
ADMIN_IDS=id_admin_1,id_admin_2
SLAVE_ROLE_ID=id_rol_slave

# APIs externas
ANILIST_API_URL=https://graphql.anilist.co
WALLHAVEN_API_URL=https://wallhaven.cc/api/v1/search
ANIMETHEMES_API_URL=https://rs.animethemes.moe/graphql

# NodeLink (Música)
NODELINK_HOST=localhost
NODELINK_PORT=2333
NODELINK_PASSWORD=youshallnotpass
NODELINK_SECURE=false
```

## Iniciar el bot

```sh
bun run start
```

## Comandos principales

### Fansub (`/project`)
- `/project create` — Busca en AniList y crea un proyecto (solo admins).
- `/project edit` — Cambia visibilidad o reasigna staff (solo admins).
- `/project delete` — Elimina un proyecto (solo admins).
- `/project pause` / `/project drop` — Pausa o cancela un proyecto (solo admins).
- `/project staff` / `/project unassign` — Asigna o libera roles del staff (`unassign` solo admins).
- `/project skip` / `/project cover` — Salta episodio o edita portada/episodios (solo admins).
- `/project done` / `/project undone` — Marca o desmarca etapas con validación de flujo.
- `/project release` / `/project bulk` — Publica el episodio actual o avanza en lote.
- `/project blame` / `/project blameall` / `/project atme` — Consulta el estado, lista general o tus tareas pendientes.
- `/project list` / `/project history` — Lista proyectos e historial de movimientos.

### Otros comandos
- `/anime` — Busca información de un anime en AniList.
- `/wallpaper` — Busca un wallpaper de anime aleatorio en Wallhaven.
- `/greeting` — Genera tarjetas de bienvenida o despedida con Kurumi Tokisaki.
- `/play`, `/search`, `/queue`, `/skip`, `/stop`, `/volume`, etc. — Reproducción de música vía NodeLink.
- `/ping`, `/info`, `/threadify` — Utilidades generales.

## API REST & Documentación

Al iniciar el bot, se levanta el servidor HTTP en `http://localhost:3000`:
- **Documentación Scalar:** `http://localhost:3000/docs`
- **OpenAPI JSON:** `http://localhost:3000/openapi.json`
- **Healthcheck:** `GET /health`
- **Series:** `GET /api/series`, `POST /api/series`, `GET /api/series/:id`, `PATCH /api/series/:id/progress`, `DELETE /api/series/:id`
