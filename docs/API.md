# API de Learning Tracker

Base local: `http://localhost:3000/api`. No requiere autenticación. Todas las respuestas usan JSON y las fechas se representan en ISO 8601.

## Formato de respuestas

Éxito:

```json
{
  "data": {}
}
```

Error:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Student not found"
  }
}
```

Los errores de validación pueden incluir `error.details` con los campos detectados por Zod. Los mensajes técnicos de la API están en inglés; el frontend los presenta en español.

## Resumen

| Método     | Ruta                            | Éxito | Errores previstos |
| ---------- | ------------------------------- | ----- | ----------------- |
| GET        | `/health`                       | 200   | —                 |
| GET        | `/students`                     | 200   | 400, 500          |
| GET        | `/students/:id`                 | 200   | 400, 404, 500     |
| GET        | `/students/:id/recommendations` | 200   | 400, 404, 500     |
| GET        | `/topics`                       | 200   | 500               |
| GET        | `/assessments`                  | 200   | 500               |
| GET        | `/assessments/:id`              | 200   | 400, 404, 500     |
| POST       | `/assessments`                  | 201   | 400, 404, 500     |
| GET        | `/analytics/summary`            | 200   | 400, 404, 500     |
| Cualquiera | Ruta no registrada              | —     | 404               |

No existen todavía endpoints PUT, PATCH o DELETE.

## Health

`GET /api/health` comprueba que la aplicación Express está disponible.

```http
HTTP/1.1 200 OK
Content-Type: application/json
```

```json
{
  "data": {
    "status": "ok"
  }
}
```

Ejemplo: `curl http://localhost:3000/api/health`.

## Estudiantes

### Listar

`GET /api/students` devuelve todos los estudiantes en orden alfabético por nombre y apellido. El parámetro opcional `search` busca coincidencias parciales en nombre, apellido y correo electrónico; no distingue mayúsculas de minúsculas y recorta espacios al inicio y al final. Si se omite o queda vacío, devuelve el listado completo.

Ejemplo: `GET /api/students?search=valentina`. Una búsqueda sin coincidencias devuelve `200` con `{ "data": [] }`. Un valor de `search` que no sea una cadena devuelve `400 VALIDATION_ERROR`.

```json
{
  "data": [
    {
      "id": "10000000-0000-4000-8000-000000000001",
      "firstName": "Valentina",
      "lastName": "Navarro",
      "email": "valentina.navarro@example.com",
      "createdAt": "2026-01-05T10:00:00.000Z",
      "updatedAt": "2026-01-05T10:00:00.000Z"
    }
  ]
}
```

Una colección vacía devuelve `200` con `{ "data": [] }`.

### Consultar por ID

`GET /api/students/10000000-0000-4000-8000-000000000001` devuelve `{ "data": { ... } }` con la misma estructura.

- UUID con formato inválido: `400 VALIDATION_ERROR`.
- UUID válido sin registro: `404 NOT_FOUND`, mensaje `Student not found`.

### Recomendaciones académicas

`GET /api/students/:id/recommendations` analiza el desempeño del estudiante con reglas de negocio (sin IA ni servicios externos) y devuelve una recomendación por cada tema, incluidos los temas sin evaluaciones. Los temas se ordenan por fecha de creación, igual que `/api/topics`.

Por cada tema, el promedio de sus evaluaciones se calcula **sin redondear** y se usa tal cual para clasificar:

| `level`               | `levelLabel`        | Regla                              | Recomendación                                                          |
| --------------------- | ------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| `NEEDS_REINFORCEMENT` | `Requiere refuerzo` | promedio < 60                      | Revisar los fundamentos del tema y realizar ejercicios guiados.        |
| `NEEDS_PRACTICE`      | `Requiere práctica` | 60 ≤ promedio < 80                 | Realizar actividades adicionales para consolidar los conocimientos.    |
| `ADEQUATE_MASTERY`    | `Dominio adecuado`  | promedio ≥ 80                      | Continuar con actividades de mayor complejidad.                        |
| `NO_EVIDENCE`         | `Sin evidencia`     | sin evaluaciones (`average: null`) | Realizar una evaluación diagnóstica para identificar el nivel inicial. |

La ausencia de evaluaciones nunca se interpreta como cero: `average` es `null`. Un promedio de `59.99` sigue siendo `NEEDS_REINFORCEMENT`.

```json
{
  "data": {
    "studentId": "10000000-0000-4000-8000-000000000001",
    "topics": [
      {
        "topicId": "20000000-0000-4000-8000-000000000001",
        "topicName": "Variables y tipos de datos",
        "assessmentCount": 2,
        "average": 62.5,
        "level": "NEEDS_PRACTICE",
        "levelLabel": "Requiere práctica",
        "recommendation": "Realizar actividades adicionales para consolidar los conocimientos."
      },
      {
        "topicId": "20000000-0000-4000-8000-000000000005",
        "topicName": "Funciones",
        "assessmentCount": 0,
        "average": null,
        "level": "NO_EVIDENCE",
        "levelLabel": "Sin evidencia",
        "recommendation": "Realizar una evaluación diagnóstica para identificar el nivel inicial."
      }
    ]
  }
}
```

Ejemplo: `curl http://localhost:3000/api/students/10000000-0000-4000-8000-000000000001/recommendations`.

- UUID con formato inválido: `400 VALIDATION_ERROR`.
- UUID válido sin registro: `404 NOT_FOUND`, mensaje `Student not found`.
- Un estudiante sin evaluaciones responde `200` con todos los temas en `NO_EVIDENCE`.

## Temas

`GET /api/topics` devuelve los cinco temas iniciales (o una lista vacía antes del seed):

```json
{
  "data": [
    {
      "id": "20000000-0000-4000-8000-000000000001",
      "name": "Variables y tipos de datos",
      "description": "Declaración de variables y uso de tipos de datos primitivos.",
      "createdAt": "2026-01-01T09:00:00.000Z",
      "updatedAt": "2026-01-01T09:00:00.000Z"
    }
  ]
}
```

No hay endpoint individual de temas en la versión inicial.

## Evaluaciones

### Listar

`GET /api/assessments` devuelve las evaluaciones ordenadas por fecha descendente. Cada elemento incorpora estudiante y tema:

```json
{
  "data": [
    {
      "id": "30000000-0000-4000-8000-000000000001",
      "studentId": "10000000-0000-4000-8000-000000000001",
      "topicId": "20000000-0000-4000-8000-000000000001",
      "score": 80,
      "type": "DIAGNOSTIC",
      "createdAt": "2026-02-01T10:00:00.000Z",
      "updatedAt": "2026-02-01T10:00:00.000Z",
      "student": {
        "id": "10000000-0000-4000-8000-000000000001",
        "firstName": "Valentina",
        "lastName": "Navarro",
        "email": "valentina.navarro@example.com"
      },
      "topic": {
        "id": "20000000-0000-4000-8000-000000000001",
        "name": "Variables y tipos de datos",
        "description": "Declaración de variables y uso de tipos de datos primitivos."
      }
    }
  ]
}
```

Los valores de `type` son `DIAGNOSTIC`, `PRACTICE` y `REINFORCEMENT`; `score` está entre 0 y 100 inclusive.

### Consultar por ID

`GET /api/assessments/:id` devuelve una evaluación con las mismas relaciones.

- UUID inválido: `400 VALIDATION_ERROR`.
- Registro inexistente: `404 NOT_FOUND`, mensaje `Assessment not found`.

### Crear

`POST /api/assessments` registra una nueva evaluación académica en PostgreSQL y devuelve HTTP `201` con el registro creado e información relacionada del estudiante y del tema.

Campos obligatorios del cuerpo JSON:

- `studentId`: UUID de un estudiante existente.
- `topicId`: UUID de un tema existente.
- `score`: número entero entre `0` y `100` inclusive.
- `type`: `DIAGNOSTIC`, `PRACTICE` o `REINFORCEMENT`.

Ejemplo de solicitud:

```json
{
  "studentId": "10000000-0000-4000-8000-000000000001",
  "topicId": "20000000-0000-4000-8000-000000000001",
  "score": 85,
  "type": "PRACTICE"
}
```

Ejemplo de respuesta (`201 Created`):

```json
{
  "data": {
    "id": "30000000-0000-4000-8000-000000000051",
    "studentId": "10000000-0000-4000-8000-000000000001",
    "topicId": "20000000-0000-4000-8000-000000000001",
    "score": 85,
    "type": "PRACTICE",
    "createdAt": "2026-12-15T02:00:00.000Z",
    "updatedAt": "2026-12-15T02:00:00.000Z",
    "student": {
      "id": "10000000-0000-4000-8000-000000000001",
      "firstName": "Valentina",
      "lastName": "Navarro",
      "email": "valentina.navarro@example.com"
    },
    "topic": {
      "id": "20000000-0000-4000-8000-000000000001",
      "name": "Variables y tipos de datos",
      "description": "Declaración de variables y uso de tipos de datos primitivos."
    }
  }
}
```

Errores previstos:

- Campos ausentes, UUID inválido, tipo inválido o `score` fuera de `0..100`: `400 VALIDATION_ERROR`.
- Cuerpo JSON mal formado: `400 INVALID_JSON`.
- Estudiante inexistente: `404 NOT_FOUND`, mensaje `Student not found`.
- Tema inexistente: `404 NOT_FOUND`, mensaje `Topic not found`.


## Estadísticas

### Resumen colectivo

`GET /api/analytics/summary` calcula indicadores académicos colectivos a partir de las evaluaciones almacenadas. Todas las métricas se obtienen con agregaciones de PostgreSQL mediante Prisma (`count`, `aggregate` y `groupBy`), en un número fijo de consultas independiente de la cantidad de temas.

#### Parámetros de consulta

| Parámetro | Tipo                                          | Obligatorio | Efecto                                                   |
| --------- | --------------------------------------------- | ----------- | -------------------------------------------------------- |
| `type`    | `DIAGNOSTIC` \| `PRACTICE` \| `REINFORCEMENT` | No          | Considera sólo las evaluaciones de ese tipo.             |
| `topicId` | UUID                                          | No          | Considera sólo ese tema y limita el desglose a ese tema. |

Los filtros pueden combinarse. `totalStudents` y `totalTopics` son siempre globales; las evaluaciones, los promedios y los indicadores de desempeño respetan los filtros.

#### Campos de la respuesta

| Campo                       | Descripción                                                          |
| --------------------------- | -------------------------------------------------------------------- |
| `filters`                   | Filtros aplicados; `null` cuando no se envió el parámetro.           |
| `lowScoreThreshold`         | Umbral de desempeño deficiente: `60`.                                |
| `totalStudents`             | Total de estudiantes registrados (global).                           |
| `totalTopics`               | Total de temas registrados (global).                                 |
| `totalAssessments`          | Evaluaciones que cumplen los filtros.                                |
| `averageScore`              | Promedio de esas evaluaciones; `null` si no hay ninguna.             |
| `assessmentsBelowThreshold` | Evaluaciones con calificación inferior a 60.                         |
| `topicsBelowThreshold`      | Temas con al menos una evaluación y promedio inferior a 60.          |
| `lowestAverageTopic`        | Tema con menor promedio; `null` si no hay evaluaciones.              |
| `topics`                    | Desglose por tema: `id`, `name`, `assessmentCount` y `averageScore`. |

#### Reglas de cálculo

- Los promedios se redondean a dos decimales sólo al presentarlos. Las comparaciones (orden, umbral y tema con menor promedio) usan el promedio exacto.
- `topics` se ordena de menor a mayor promedio.
- Los temas sin evaluaciones aparecen al final con `assessmentCount: 0` y `averageScore: null`, y no se cuentan en `topicsBelowThreshold`.
- **Criterio de desempate:** si dos o más temas tienen el mismo promedio exacto, se ordenan por fecha de creación ascendente (`createdAt`) y, si coincide, por `id` ascendente, el mismo orden de `GET /api/topics`. `lowestAverageTopic` es siempre el primer tema del desglose con promedio, por lo que ante un empate en el mínimo se elige el tema creado primero.
- Si no hay evaluaciones que cumplan los filtros, `averageScore` y `lowestAverageTopic` son `null`, los contadores de desempeño son `0` y los temas aparecen con promedio `null`.

#### Ejemplo sin filtros

`GET /api/analytics/summary`

```json
{
  "data": {
    "filters": { "type": null, "topicId": null },
    "lowScoreThreshold": 60,
    "totalStudents": 10,
    "totalTopics": 5,
    "totalAssessments": 50,
    "averageScore": 64.96,
    "assessmentsBelowThreshold": 20,
    "topicsBelowThreshold": 1,
    "lowestAverageTopic": {
      "id": "20000000-0000-4000-8000-000000000001",
      "name": "Variables y tipos de datos",
      "assessmentCount": 10,
      "averageScore": 55
    },
    "topics": [
      {
        "id": "20000000-0000-4000-8000-000000000001",
        "name": "Variables y tipos de datos",
        "assessmentCount": 10,
        "averageScore": 55
      },
      {
        "id": "20000000-0000-4000-8000-000000000002",
        "name": "Operadores",
        "assessmentCount": 10,
        "averageScore": 61.2
      },
      {
        "id": "20000000-0000-4000-8000-000000000005",
        "name": "Funciones",
        "assessmentCount": 10,
        "averageScore": 67
      },
      {
        "id": "20000000-0000-4000-8000-000000000004",
        "name": "Estructuras repetitivas",
        "assessmentCount": 10,
        "averageScore": 69.2
      },
      {
        "id": "20000000-0000-4000-8000-000000000003",
        "name": "Estructuras condicionales",
        "assessmentCount": 10,
        "averageScore": 72.4
      }
    ]
  }
}
```

#### Ejemplo con filtro por tipo

`GET /api/analytics/summary?type=PRACTICE` devuelve los mismos totales globales de estudiantes y temas, pero sólo considera las 17 evaluaciones de práctica:

```json
{
  "data": {
    "filters": { "type": "PRACTICE", "topicId": null },
    "lowScoreThreshold": 60,
    "totalStudents": 10,
    "totalTopics": 5,
    "totalAssessments": 17,
    "averageScore": 60.94,
    "assessmentsBelowThreshold": 8,
    "topicsBelowThreshold": 3,
    "lowestAverageTopic": {
      "id": "20000000-0000-4000-8000-000000000003",
      "name": "Estructuras condicionales",
      "assessmentCount": 2,
      "averageScore": 45
    },
    "topics": [
      {
        "id": "20000000-0000-4000-8000-000000000003",
        "name": "Estructuras condicionales",
        "assessmentCount": 2,
        "averageScore": 45
      },
      {
        "id": "20000000-0000-4000-8000-000000000002",
        "name": "Operadores",
        "assessmentCount": 4,
        "averageScore": 54.5
      },
      {
        "id": "20000000-0000-4000-8000-000000000001",
        "name": "Variables y tipos de datos",
        "assessmentCount": 4,
        "averageScore": 55
      },
      {
        "id": "20000000-0000-4000-8000-000000000004",
        "name": "Estructuras repetitivas",
        "assessmentCount": 4,
        "averageScore": 68.25
      },
      {
        "id": "20000000-0000-4000-8000-000000000005",
        "name": "Funciones",
        "assessmentCount": 3,
        "averageScore": 78.33
      }
    ]
  }
}
```

#### Ejemplo con filtros combinados

`GET /api/analytics/summary?type=PRACTICE&topicId=20000000-0000-4000-8000-000000000003` limita el desglose al tema indicado:

```json
{
  "data": {
    "filters": {
      "type": "PRACTICE",
      "topicId": "20000000-0000-4000-8000-000000000003"
    },
    "lowScoreThreshold": 60,
    "totalStudents": 10,
    "totalTopics": 5,
    "totalAssessments": 2,
    "averageScore": 45,
    "assessmentsBelowThreshold": 2,
    "topicsBelowThreshold": 1,
    "lowestAverageTopic": {
      "id": "20000000-0000-4000-8000-000000000003",
      "name": "Estructuras condicionales",
      "assessmentCount": 2,
      "averageScore": 45
    },
    "topics": [
      {
        "id": "20000000-0000-4000-8000-000000000003",
        "name": "Estructuras condicionales",
        "assessmentCount": 2,
        "averageScore": 45
      }
    ]
  }
}
```

#### Conjunto vacío

Si un tema existe pero no tiene evaluaciones que cumplan los filtros, la respuesta es `200`:

```json
{
  "data": {
    "filters": { "type": "DIAGNOSTIC", "topicId": "<uuid-del-tema>" },
    "lowScoreThreshold": 60,
    "totalStudents": 10,
    "totalTopics": 5,
    "totalAssessments": 0,
    "averageScore": null,
    "assessmentsBelowThreshold": 0,
    "topicsBelowThreshold": 0,
    "lowestAverageTopic": null,
    "topics": [
      {
        "id": "<uuid-del-tema>",
        "name": "<nombre-del-tema>",
        "assessmentCount": 0,
        "averageScore": null
      }
    ]
  }
}
```

#### Errores

- `type` fuera de los valores permitidos (también en minúsculas o vacío), `topicId` con formato inválido, un parámetro repetido o un parámetro no soportado: `400 VALIDATION_ERROR`, mensaje `Invalid analytics filters`. Los parámetros desconocidos se rechazan para que un filtro mal escrito (por ejemplo `topicID`) no se ignore en silencio.
- `topicId` con formato válido pero sin tema registrado: `404 NOT_FOUND`, mensaje `Topic not found`.

Ejemplo: `curl "http://localhost:3000/api/analytics/summary?type=DIAGNOSTIC"`.



## Errores generales

| Código HTTP | Código de error    | Situación                           |
| ----------- | ------------------ | ----------------------------------- |
| 400         | `VALIDATION_ERROR` | Parámetro con formato inválido      |
| 400         | `INVALID_JSON`     | Cuerpo JSON mal formado             |
| 404         | `ROUTE_NOT_FOUND`  | Ruta no registrada                  |
| 404         | `NOT_FOUND`        | Registro inexistente                |
| 500         | `INTERNAL_ERROR`   | Fallo inesperado o de base de datos |

Ejemplo de ruta inexistente:

```json
{
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "Route not found"
  }
}
```

Los detalles internos y las credenciales nunca se incluyen en las respuestas.
