# Guía de contribución

Gracias por contribuir a Learning Tracker. El objetivo no es sólo completar una funcionalidad: también demostrar que comprendes el código, respetas la arquitectura y puedes colaborar sin romper el trabajo de otras personas.

## Antes de empezar

1. Lee el [README](README.md) y prepara Node.js, PostgreSQL, variables de entorno, migraciones y seed.
2. Ejecuta la aplicación y comprende el módulo que vas a modificar.
3. Lee la tarea asignada y delimita qué archivos necesitas. No implementes funcionalidades de otros candidatos.
4. Actualiza `develop` y crea tu propia rama antes de editar.
5. Si tu tarea depende de un contrato que otro integrante está cambiando, comunícalo antes de asumir una solución.

No trabajes directamente en `main` ni `develop`. No realices cambios remotos, publicaciones ni merges sin seguir el flujo acordado.

## Crear una rama

Desde una clonación directa:

```bash
git checkout develop
git pull --ff-only origin develop
git checkout -b feature/nombre-candidato-funcionalidad
```

Desde un fork, sincroniza primero con `upstream` como explica [GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md#flujo-mediante-fork).

Usa `feature/*` para funcionalidades, `fix/*` para correcciones y `docs/*` para documentación. Ejemplos:

```text
feature/melissa-student-search
feature/andres-create-assessment
feature/fabian-recommendations
feature/xavier-course-analytics
```

## Organización del trabajo

Trabaja principalmente dentro de tu funcionalidad:

| Tarea                    | Ubicación principal                                                       |
| ------------------------ | ------------------------------------------------------------------------- |
| Búsqueda de estudiantes  | `frontend/src/features/students/`                                         |
| Creación de evaluaciones | `backend/src/modules/assessments/` y `frontend/src/features/assessments/` |
| Recomendaciones          | Nuevo módulo backend y `frontend/src/features/recommendations/`           |
| Estadísticas             | Nuevo módulo backend y `frontend/src/features/analytics/`                 |

Reutiliza los mecanismos existentes: cliente Prisma, respuestas y errores HTTP, validación Zod, cliente Fetch, hook de consultas, componentes de estado y estilos. El registro de rutas es el único punto compartido que debería necesitar una línea adicional para un módulo nuevo.

No crees capas, utilidades genéricas o abstracciones para un único caso simple. No dejes archivos vacíos, pseudocódigo de otra funcionalidad ni código comentado sin propósito.

### Reglas de código

- Código fuente, identificadores y mensajes técnicos en inglés.
- Interfaz y documentación en español.
- Controladores delgados; reglas de negocio en servicios.
- Validación antes de procesar datos y códigos HTTP correctos.
- Llamadas HTTP centralizadas en servicios de frontend.
- Componentes semánticos, accesibles y con estados de carga/error/vacío.
- TypeScript estricto sin `any` injustificado.
- Sin credenciales, datos personales reales, errores silenciosos ni dependencias innecesarias.

## Conventional Commits

Todos los commits usan esta forma, escrita en inglés:

```text
type(scope): description
```

### Tipos permitidos

| Tipo       | Propósito                                   |
| ---------- | ------------------------------------------- |
| `feat`     | Nueva funcionalidad                         |
| `fix`      | Corrección de errores                       |
| `refactor` | Reestructuración sin cambiar comportamiento |
| `test`     | Incorporación o modificación de pruebas     |
| `docs`     | Documentación                               |
| `style`    | Formato sin cambiar comportamiento          |
| `chore`    | Mantenimiento                               |
| `build`    | Compilación o dependencias                  |
| `perf`     | Rendimiento                                 |

### Scopes permitidos

`frontend`, `backend`, `database`, `config`, `repo`, `docs`.

### Ejemplos válidos

```text
feat(frontend): add student search
feat(backend): implement assessment creation
fix(backend): validate assessment score
test(backend): add recommendation tests
refactor(frontend): simplify student table
docs(repo): update installation instructions
chore(database): update seed data
feat(frontend): add assessment form
feat(backend): implement analytics endpoint
```

### Ejemplos incorrectos

```text
cambios
actualizacion
arreglos
todo listo
final
prueba
subiendo codigo
```

Los commits deben ser descriptivos, pequeños, coherentes y tener una responsabilidad específica. No hay una cantidad mínima arbitraria: se evalúa su significado. No hay Husky, Commitlint ni hooks; el historial y el PR se revisan manualmente.

Cuando una funcionalidad incluye frontend y backend, separa responsabilidades:

```text
feat(backend): implement assessment endpoint
feat(frontend): add assessment form
test(backend): add assessment validation tests
docs(repo): document assessment creation
```

Antes de cada commit ejecuta `git status` y `git diff`, añade rutas concretas y revisa que no haya archivos de entorno, credenciales o cambios ajenos.

## Pruebas y comprobaciones locales

Prepara primero `learning_tracker_test` y `.env.test`. La base de pruebas es independiente; el arnés rechaza cualquier otra URL antes de limpiar datos.

Ejecuta desde la raíz antes de presentar el PR:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Puedes usar `npm run test:frontend` y `npm run test:backend` para aislar un problema, pero el PR debe incluir el resultado de las cuatro comprobaciones completas. También puedes ejecutar `npm run format` y revisar el formato con `npm run format:check`.

Escribe pruebas para el comportamiento observable de tu cambio y para los casos límite que la regla menciona. No elimines pruebas existentes para obtener un resultado verde. Si una comprobación no puede ejecutarse, informa el motivo exacto; nunca declares éxito sin evidencia.

## Actualizar antes del Pull Request

En una clonación directa:

```bash
git fetch origin
git merge origin/develop
```

En un fork:

```bash
git fetch upstream
git merge upstream/develop
```

Resuelve los conflictos comprendiendo ambos lados, elimina los marcadores y repite las cuatro comprobaciones. No uses `git checkout -- .`, `git reset --hard` ni selecciones masivas de “nuestro/su” código para descartar trabajo ajeno. Consulta la [guía de conflictos](docs/GIT_WORKFLOW.md#resolver-conflictos-sin-perder-trabajo).

## Presentar el Pull Request

1. Sube tu rama al remoto correspondiente:

```bash
git push -u origin feature/nombre-candidato-funcionalidad
```

2. Abre un PR desde tu rama hacia `develop` en el repositorio original.
3. Usa un título descriptivo, por ejemplo `feat(frontend): add student search`. Para Full Stack, describe la funcionalidad completa.
4. Completa todas las secciones de la plantilla: descripción, ticket, cambios, decisiones, pruebas, evidencias, IA y resultados.
5. Marca el checklist sólo cuando sea cierto.
6. Solicita revisión al líder técnico y espera al menos una aprobación.

No fusiones tu propio Pull Request. No agregues pipelines ni comprobaciones automáticas de commits.

## Responder a observaciones

- Agradece y analiza la observación; si no la comprendes, pregunta en el hilo correspondiente.
- Corrige en la misma rama con commits pequeños y descriptivos.
- Añade o ajusta pruebas cuando cambie comportamiento.
- Responde indicando qué cambiaste y qué verificaste.
- Actualiza evidencias si la interfaz o respuesta cambió.
- No marques una conversación como resuelta sin atenderla o acordar otra acción.
- No uses force push salvo autorización expresa del líder; está prohibido en `main` y `develop`.

## Modificaciones prohibidas

Sin autorización explícita del líder no está permitido:

- Hacer push directo, force push o borrar `main`/`develop`.
- Fusionar tu propio PR o eludir la revisión.
- Implementar otra funcionalidad asignada o modificar módulos ajenos sin justificación.
- Cambiar contratos compartidos, migraciones existentes o estructura global sin coordinación.
- Subir `.env`, contraseñas, tokens, datos personales reales o información sensible.
- Ejecutar pruebas destructivas contra desarrollo u otra base distinta de `learning_tracker_test`.
- Introducir Docker, Docker Compose, CI, GitHub Actions, Husky, Commitlint o Git hooks.
- Añadir autenticación, roles, IA real, Moodle, Redis, colas, microservicios o servicios pagos.
- Publicar paquetes, releases o repositorios remotos en nombre del proyecto.
- Incorporar evaluaciones individuales de candidatos dentro del repositorio.

## Comunicar problemas y dependencias

Avisa temprano en el canal acordado o en el PR, incluyendo:

1. Qué intentas lograr.
2. Qué archivo, endpoint o contrato está afectado.
3. Qué otra tarea depende de él o bloquea la tuya.
4. Qué ya comprobaste y el error exacto.
5. Qué decisión o ayuda necesitas.

Si debes tocar un archivo compartido, explica el motivo antes de hacerlo. Si surge un conflicto de alcance, no decidas unilateralmente: coordina con el líder técnico. La integración es un trabajo colectivo, no una competencia por terminar primero.
