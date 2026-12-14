# Flujo de trabajo con Git y GitHub

## Regla principal

Todo cambio llega a `develop` mediante Pull Request revisado. `main` contiene la versión estable; nadie trabaja directamente sobre `main` o `develop`. El líder técnico revisa, aprueba e integra manualmente.

| Rama        | Uso                                      |
| ----------- | ---------------------------------------- |
| `main`      | Versión estable                          |
| `develop`   | Integración de funcionalidades aprobadas |
| `feature/*` | Nuevas funcionalidades                   |
| `fix/*`     | Correcciones                             |
| `docs/*`    | Documentación                            |

Nombre de trabajo: `feature/nombre-candidato-funcionalidad`. Ejemplos: `feature/melissa-student-search`, `feature/andres-create-assessment`, `feature/fabian-recommendations`, `feature/xavier-course-analytics`.

## Preparación inicial

1. Clona el repositorio o crea un fork autorizado.
2. Ejecuta `npm install`.
3. Copia y configura los archivos de entorno.
4. Crea las bases PostgreSQL locales.
5. Ejecuta `npm run db:generate`, `npm run db:migrate` y `npm run db:seed`.
6. Ejecuta `npm run dev` y comprueba la aplicación.
7. Actualiza `develop` antes de crear tu rama.

La instalación detallada está en el [README](../README.md).

## Flujo con ramas directas

### Clonar y actualizar

```bash
git clone URL_DEL_REPOSITORIO
cd NOMBRE_DEL_REPOSITORIO
git checkout develop
git pull --ff-only origin develop
```

### Crear una rama

```bash
git checkout -b feature/nombre-candidato-funcionalidad
```

Confirma la rama con `git branch --show-current`. No cambies archivos antes de verificar que estás en tu rama.

### Revisar y registrar cambios

```bash
git status
git diff
git add frontend/src/features/students/
git commit -m "feat(frontend): add student search"
```

Prefiere rutas concretas con `git add` en lugar de añadir archivos sin revisarlos. Cada commit debe representar una responsabilidad y seguir [Conventional Commits](../CONTRIBUTING.md#conventional-commits).

### Comprobar localmente

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

No ocultes errores ni informes una ejecución que no realizaste. Prepara `learning_tracker_test` antes de las pruebas backend.

### Integrar cambios recientes de develop

```bash
git fetch origin
git merge origin/develop
```

Si Git informa conflictos, resuélvelos antes de continuar. Vuelve a ejecutar las comprobaciones después del merge.

### Publicar tu rama y abrir el PR

```bash
git push -u origin feature/nombre-candidato-funcionalidad
```

En GitHub abre un Pull Request desde tu rama hacia `develop`. Completa toda la plantilla, incluye resultados y evidencias, y espera la revisión. No fusiones tu propio PR.

## Flujo mediante fork

`origin` será tu fork y `upstream` el repositorio original. Sustituye las URL por las autorizadas:

```bash
git clone URL_DE_TU_FORK
cd NOMBRE_DEL_REPOSITORIO
git remote add upstream URL_DEL_REPOSITORIO_ORIGINAL
git remote -v
```

Sincroniza `develop` sin crear cambios locales sobre esa rama:

```bash
git checkout develop
git fetch upstream
git merge --ff-only upstream/develop
git push origin develop
```

Crea tu rama desde ese estado:

```bash
git checkout -b feature/nombre-candidato-funcionalidad
```

Antes del PR, actualiza y resuelve conflictos en tu propia rama:

```bash
git fetch upstream
git merge upstream/develop
npm run lint
npm run typecheck
npm run test
npm run build
git push -u origin feature/nombre-candidato-funcionalidad
```

Abre el PR desde `TU_USUARIO:feature/nombre-candidato-funcionalidad` en el fork hacia `develop` en el repositorio original.

## Resolver conflictos sin perder trabajo

1. Ejecuta `git status` y localiza todos los archivos en conflicto.
2. Abre cada archivo y busca `<<<<<<<`, `=======` y `>>>>>>>`.
3. Comprende ambos cambios. Conserva el comportamiento de `develop` e integra tu funcionalidad; no elijas “nuestro” o “su” versión para todo el archivo sin revisarlo.
4. Elimina los marcadores y ajusta imports, rutas y pruebas afectados.
5. Marca cada archivo como resuelto: `git add RUTA_DEL_ARCHIVO`.
6. Comprueba que no quedan marcadores: `git diff --check`.
7. Ejecuta lint, typecheck, pruebas y build.
8. Completa el merge con `git commit` si Git lo requiere.

Si aún no quieres confirmar el merge, `git diff` permite revisarlo. `git merge --abort` cancela el intento de merge y vuelve al estado anterior; no lo uses como sustituto habitual de una revisión cuidadosa. Nunca borres el trabajo de otra persona para hacer desaparecer un conflicto. Si dos tareas modifican el mismo contrato, detente y coordina con el líder.

## Responder a una revisión

- Lee cada observación y pregunta en el PR si el criterio no está claro.
- Añade commits pequeños sobre la misma rama; no crees otro PR para cada corrección.
- Explica qué cambiaste y adjunta nuevas comprobaciones cuando corresponda.
- Marca como resuelta una conversación sólo cuando el cambio esté atendido o se haya acordado otra acción.
- No uses force push salvo autorización expresa del líder; nunca sobre `main` o `develop`.

## Protección de ramas en GitHub

El administrador debe configurar esta protección; documentarla no la activa. En el repositorio original ve a **Settings → Rules → Rulesets** (o **Settings → Branches**, según la interfaz disponible) y crea reglas para `main` y `develop`:

1. Exige Pull Request antes de integrar cambios.
2. Exige al menos **una aprobación** y descarta aprobaciones obsoletas cuando haya cambios nuevos si la política del equipo lo requiere.
3. Bloquea force pushes.
4. Bloquea la eliminación de las ramas.
5. Restringe quién puede integrar o eludir reglas a las personas autorizadas, según el plan y las opciones de GitHub.
6. No agregues comprobaciones de estado obligatorias: este proyecto no configura CI.

Aplica las reglas también al administrador cuando la organización lo permita. Verifica con una cuenta no administradora que no pueda hacer push directo, force push ni borrar las ramas. La revisión manual del líder sigue siendo obligatoria.

## Entrega

El título del PR describe el resultado, por ejemplo `feat(frontend): add student search` o `feat(backend): implement recommendation engine`. Para una funcionalidad Full Stack usa un título que la describa completa. Incluye ticket, decisiones, instrucciones, evidencias, uso de IA y resultados locales. El candidato atiende observaciones y espera aprobación; no aprueba ni fusiona su propio trabajo.
