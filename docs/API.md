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
