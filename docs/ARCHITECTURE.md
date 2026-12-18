# Arquitectura del backend

## Decisión general

Este repositorio contiene únicamente la API de Learning Tracker. Es autónomo: tiene su propio historial Git, dependencias, lockfile, configuración, pruebas y documentación. El frontend se desarrolla y publica en `learning-tracker-frontend`.

```text
Cliente HTTP → API /api → controladores → servicios → Prisma → PostgreSQL
```

No hay npm workspaces, microservicios, contenedores ni capas arquitectónicas innecesarias.

## Estructura

```text
learning-tracker-backend/
├── src/
│   ├── config/                # Variables de entorno validadas
│   ├── database/              # Cliente Prisma reutilizable
│   ├── middlewares/           # JSON inválido, 404 y errores centrales
│   ├── modules/
│   │   ├── students/          # Consulta de estudiantes
│   │   ├── topics/            # Consulta de temas
│   │   ├── assessments/       # Consulta con relaciones incluidas
│   │   └── analytics/         # Estadísticas colectivas agregadas
│   ├── routes/                # Registro modular de /api
│   ├── utils/                 # Respuestas y errores HTTP
│   ├── app.ts                 # Express sin escuchar puerto
│   └── server.ts              # Arranque y cierre HTTP
├── prisma/                    # Esquema, migraciones y seed
├── tests/                     # Integración y sondas de seguridad
├── docs/                      # API, arquitectura y flujo Git
├── odd/tasks/                 # Seguimiento de la separación
└── package.json               # Scripts y dependencias autónomas
```

Cada funcionalidad nueva se incorpora como un módulo propio dentro de `src/modules/`. No se conservan archivos vacíos.

## Contratos

- Éxito: `{ "data": ... }`.
- Error: `{ "error": { "code", "message", "details?" } }`.
- UUID y fechas ISO 8601 en las respuestas.
- Assessment incluye `student` y `topic` para evitar solicitudes adicionales.
- La URL pública local es `http://localhost:3000/api`; CORS se configura con `CORS_ORIGIN`.
- El frontend consume estos contratos desde su propio repositorio. Cambios incompatibles deben coordinarse entre ambos equipos.

Los detalles están en [API.md](API.md).

## Persistencia

Student, Topic y Assessment usan UUID y timestamps. Assessment tiene claves foráneas obligatorias, índices, enum `DIAGNOSTIC | PRACTICE | REINFORCEMENT` y restricción de score entre 0 y 100. El borrado de entidades relacionadas está restringido para proteger el historial.

El seed utiliza UUID fijos y `upsert` con `update: {}`. No elimina ni sobrescribe registros existentes. La limpieza previa a pruebas sólo puede ejecutarse contra `learning_tracker_test` después de validar entorno, protocolo y nombre exacto de base.

## Responsabilidades

- `app.ts` configura Express y se exporta para Supertest sin abrir un puerto.
- `server.ts` escucha conexiones y gestiona el cierre.
- Los controladores traducen HTTP; los servicios contienen las consultas y reglas.
- Zod valida configuración y parámetros antes de llegar a Prisma.
- Los errores inesperados se registran en servidor y se devuelven sin detalles internos.
- Prisma Client se reutiliza mediante un único módulo y el adaptador PostgreSQL.

## Independencia de tareas

La creación de evaluaciones se implementa dentro de `src/modules/assessments/`. Recomendaciones y estadísticas pueden incorporar módulos nuevos y registrarse en `src/routes/index.ts` sin modificar otros módulos. Los cambios de respuesta que consuma el frontend deben comunicarse al equipo frontend antes de integrarse.

## Verificación

El proyecto usa Vitest y Supertest con una base PostgreSQL independiente. `npm test` prepara la base protegida, ejecuta integración y sondas del seed/guard. `npm run lint`, `npm run typecheck` y `npm run build` no sustituyen esa evidencia. No hay CI, Docker, Husky ni Commitlint.