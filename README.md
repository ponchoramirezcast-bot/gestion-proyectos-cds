# Proyectos | CDS

App web para gestionar los proyectos de Cadena de Suministro: alta de proyectos, avances con fotos, requerimientos, hitos, comentarios y un dashboard resumen.

## Cómo está hecha

| Pieza | Para qué |
|---|---|
| Next.js (App Router) | Páginas y lógica, desplegado en Vercel |
| Turso + Drizzle ORM | Base de datos. Las tablas están en `src/db/schema.ts` |
| Better Auth | Login con correo y contraseña. Sin registro público: el Admin da de alta a cada usuario |
| Vercel Blob | Fotos y archivos de los avances (siguiente paso) |

Roles: **admin** (todo, incluidos usuarios), **lider** (crea y actualiza sus proyectos) y **consulta** (solo ve).

Regla "En riesgo" (fase 1): fecha compromiso vencida y estatus distinto de Finalizado/Cancelado (`src/lib/riesgo.ts`).

## Correr en tu computadora

```bash
npm install
cp .env.example .env.local        # y llena los valores
npm run db:migrate                 # crea las tablas
ADMIN_EMAIL=tu@correo ADMIN_PASSWORD=Temporal123 ADMIN_NAME="Tu nombre" npm run db:seed
npm run dev                        # http://localhost:3000
```

Sin `TURSO_DATABASE_URL` se usa un archivo local `local.db`.

## Comandos

- `npm run db:generate`: crea una migración después de cambiar `schema.ts`
- `npm run db:migrate`: aplica migraciones a la base
- `npm run db:seed`: carga catálogos (plantas/CEDIS y tipos de inversión de `BD Dash.xlsx`) y el primer Admin
- `npm test`, `npm run typecheck`, `npm run lint`
