# Backend de Learning Tracker

API de solo lectura para consultar estudiantes, temas y evaluaciones. Usa Express, TypeScript estricto, Zod, Prisma 7 y PostgreSQL; expone la aplicación sin abrir el puerto para que Supertest pueda probarla directamente.

Para instalar y ejecutar frontend y backend juntos desde cero, seguí la [guía central de inicio local](https://github.com/PruebaTecnicaUbeTutorIa/learning-tracker-docs#learning-tracker--guía-de-inicio-local).

## Puesta en marcha

Requisitos: Node.js 22.12 o superior, npm y un servidor PostgreSQL local accesible. Este repositorio es independiente del frontend y no usa Docker.

1. Desde la raíz de este repositorio, copiá `.env.example` como `.env` y reemplazá `YOUR_PASSWORD` por la contraseña local.
2. Creá el usuario y las dos bases con `psql` o pgAdmin, adaptando la contraseña:

   ```sql
   CREATE USER learning_tracker_user WITH PASSWORD 'TU_PASSWORD_LOCAL';
   CREATE DATABASE learning_tracker OWNER learning_tracker_user;
   CREATE DATABASE learning_tracker_test OWNER learning_tracker_user;
   ```

3. Instalá dependencias una vez desde la raíz y prepará el desarrollo:

   ```bash
   npm install
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

La API queda en `http://localhost:3000/api`. `db:migrate` usa `prisma migrate dev`; la migración inicial incluida también puede aplicarse en testing con `prisma migrate deploy`.

## Variables de entorno

| Variable            | Uso                                                                  |
| ------------------- | -------------------------------------------------------------------- |
| `NODE_ENV`          | `development`, `test` o `production`.                                |
| `PORT`              | Puerto HTTP de `server.ts`.                                          |
| `DATABASE_URL`      | URL PostgreSQL usada por Prisma y por el adaptador `PrismaPg`.       |
| `CORS_ORIGIN`       | Origen permitido por CORS.                                           |
| `TEST_DATABASE_URL` | URL exclusiva de integración; nunca se reemplaza por `DATABASE_URL`. |

No guardes archivos `.env` ni credenciales reales en Git. Los ejemplos contienen únicamente valores de referencia.

## Seed

`prisma/seed.ts` crea mediante `upsert` 10 estudiantes ficticios, los 5 temas requeridos y 50 evaluaciones con UUID y fechas fijas. Incluye calificaciones 0, 60, 80 y 100, los tres tipos, y evaluaciones altas, medias y bajas. Cada estudiante queda sin evaluaciones en al menos un tema.

Reejecutar el seed no borra datos ni modifica registros existentes (`update: {}`). Las pruebas son el único flujo que limpia registros y sólo después de superar la protección de base de testing.

## Pruebas y seguridad de la base

1. Copiá `.env.example` como `.env` para disponer de las variables comunes.
2. Copiá `.env.test.example` como `.env.test`, configurá una contraseña válida y mantené `NODE_ENV=test`.
3. Verificá que el usuario tenga permisos sobre `learning_tracker_test` y ejecutá desde la raíz:

   ```bash
   npm run db:generate
   npm run test
   ```

> **La limpieza es destructiva sólo para `learning_tracker_test`.** El setup global exige `NODE_ENV=test`, una URL PostgreSQL válida y el pathname exacto `/learning_tracker_test`. Recién después ejecuta `migrate deploy`, elimina los datos de prueba y corre el seed. Los workers asignan `TEST_DATABASE_URL` a `DATABASE_URL` antes de importar la app; no existe fallback a desarrollo.

Las pruebas Vitest + Supertest cubren los seis endpoints, conteos y datos del seed, orden, relaciones incluidas, UUID inválido, registros inexistentes, ruta desconocida, JSON mal formado, CORS y errores internos sin filtrar detalles. No abren un servidor HTTP.

**Verificación local (2026-12-14):** con PostgreSQL 18 en el puerto `5433`, las migraciones se aplicaron correctamente y el seed mantuvo 10 estudiantes, 5 temas y 50 evaluaciones después de dos ejecuciones. `npm run test` pasó 3 archivos y 19 pruebas en este repositorio. La API respondió correctamente en `/api/health` y `/api/students`.

## Endpoints

| Método | Ruta                     | Resultado                                                       |
| ------ | ------------------------ | --------------------------------------------------------------- |
| GET    | `/api/health`            | `{ "data": { "status": "ok" } }`.                               |
| GET    | `/api/students`          | Estudiantes ordenados por nombre y apellido; admite `?search=termino` por nombre, apellido o correo (sin distinguir mayúsculas).      |
| GET    | `/api/students/:id`      | Un estudiante por UUID.                                         |
| GET    | `/api/topics`            | Temas ordenados por fecha de creación.                          |
| GET    | `/api/assessments`       | Evaluaciones por fecha descendente, con estudiante y tema.      |
| GET    | `/api/assessments/:id`   | Una evaluación con las mismas relaciones.                       |
| GET    | `/api/analytics/summary` | Estadísticas colectivas; filtros opcionales `type` y `topicId`. |

Las respuestas exitosas usan `{ "data": ... }`. Los errores usan `{ "error": { "code", "message", "details?" } }` y códigos `VALIDATION_ERROR`, `INVALID_JSON`, `ROUTE_NOT_FOUND`, `NOT_FOUND` o `INTERNAL_ERROR`. Los mensajes de API están en inglés y los errores inesperados no exponen internals.

No hay endpoints de creación. El listado de estudiantes admite búsqueda opcional por nombre, apellido y correo; los ejemplos completos están en [`docs/API.md`](docs/API.md).

## Módulos y decisiones

- `src/app.ts`: CORS, JSON, rutas y errores centrales; no escucha conexiones.
- `src/server.ts`: escucha el puerto, cierra HTTP y desconecta Prisma en `SIGINT`/`SIGTERM`.
- `src/config/env.ts`: valida entorno con Zod.
- `src/database/prisma.ts`: único `PrismaClient`, reutilizado mediante `PrismaPg`.
- `src/modules/students` y `assessments`: rutas, controladores, servicios y validadores; Topics sólo necesita rutas y servicio.
- `src/modules/analytics`: rutas, controlador, servicio, validador y tipos del resumen estadístico; calcula con agregaciones de Prisma en un número fijo de consultas.
- `src/middlewares` y `src/utils`: formato de respuesta y errores compartidos.
- `prisma/schema.prisma`: tres modelos, enum, UUID, relaciones restrictivas e índices.
- `prisma/migrations`: migración SQL inicial manual con el `CHECK` de score entre 0 y 100.
- `tests`: protección global, preparación de workers y contratos HTTP.


## Scripts

Desde la raíz de este repositorio podés ejecutar `npm run dev`, `db:generate`, `db:migrate`, `db:seed`, `lint`, `typecheck`, `test`, `format`, `format:check`, `build` y `start`. No se necesita npm workspaces ni otro repositorio para instalar o comprobar el backend.

`npm run build` genera `dist/server.js`, que es el archivo utilizado por `npm start`. El cliente Prisma se genera en `src/generated/prisma` y está ignorado por Git; ejecutá `db:generate` después de instalar o cambiar el schema.
