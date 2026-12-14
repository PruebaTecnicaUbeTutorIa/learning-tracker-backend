# Separación de Learning Tracker en repositorios independientes

Objetivo: convertir frontend y backend en proyectos autónomos con Git, dependencias, documentación y publicación separados.
Ramas: `main`, `develop`, `feature/learning-tracker-base`; entrega: `ask-on-risk`; pruebas: lint, typecheck, tests y build en cada proyecto.

## Specs

- S1: El usuario pidió verbatim: "ya necesito que este separado el back y el front y todo separado para que cada uno sea su propio repositorio porque habra desarrolladores que trabajen en el front y otros en el backend".
- S2: Crear `learning-tracker-frontend` y `learning-tracker-backend`, cada uno con `.git`, package.json, lockfile, scripts, pruebas, configuración y documentación propios; conservar el historial de su carpeta y el monorepo original sin modificarlo.
- S3: Eliminar en los nuevos proyectos la dependencia de npm workspaces y del lockfile/configuración raíz; cada proyecto debe instalar, ejecutar, comprobar y compilar de forma autónoma.
- S4: Mantener todas las funcionalidades, pruebas, restricciones y las cuatro tareas reservadas sin implementar. No cambiar comportamiento de aplicación ni modelo de datos.
- S5: Publicar ambos como repositorios privados en `PruebaTecnicaUbeTutorIa` usando la sesión `gh` autorizada, con `main`, `develop` y `feature/learning-tracker-base`; reutilizar el repositorio vacío `learning-tracker` como backend para no dejar un remoto innecesario.
- S6: Ejecutar instalación, lint, typecheck, tests y build en ambos; backend debe usar su `.env` local sin incorporarlo a Git. Documentar la nueva ejecución independiente y reportar resultados reales.

## Tasks

- T1 [S1,S2] Separar historiales e inicializar repositorios — inline — completada — `frontend-history`/`backend-history`.
- T2 [S3,S4,S6] Hacer backend autónomo y verificarlo — inline — completada — lint/typecheck/19 tests/build verdes.
- T3 [S3,S4,S6] Hacer frontend autónomo y verificarlo — inline — completada — lint/typecheck/18 tests/build verdes.
- T4 [S2,S5] Publicar ambos repositorios y ramas — inline — completada — remotos privados verificados.
- T5 [S6] Validar remotos, limpieza y entregar resumen — inline — completada — evidencia L5.

Pronóstico: más de 400 líneas por lockfiles y documentación; los lockfiles se tratan como artefactos generados. Commits separados por aplicación y evidencia.

## Log

L1 (2026-12-14), pedido original verbatim: "ya necesito que este separado el back y el front y todo separado para que cada uno sea su propio repositorio porque habra desarrolladores que trabajen en el front y otros en el backend".
L2: Se autorizó previamente usar la sesión actual de `gh` y crear contenido privado en la organización. El remoto vacío `learning-tracker` será renombrado `learning-tracker-backend`; no se eliminará ningún repositorio remoto. El directorio `learning-tracker` original queda como respaldo local y no se borra.
L3: Se añadieron ESLint/Prettier/typescript-eslint a cada package, scripts format/format:check y engines Node >=22.12. Se eliminaron todas las referencias operativas a npm workspaces en READMEs y arquitectura. Las guías comunes están en ambos. Backend recibió `.env`/`.env.test` ignorados y `src/generated/` corregido en `.gitignore`; frontend recibió `.env` ignorado. Instalaciones separadas generaron lockfiles. Backend: prisma generate, lint, typecheck, 19 tests y build verdes. Frontend: lint, typecheck, 18 tests y build verdes. Frontend npm audit 0; backend mantiene 3 avisos transitivos conocidos de Prisma CLI. Risk: item 5 (instalación y tooling independientes); el comportamiento fuente no cambió.
L4: Verificador independiente confirmó historiales, blobs fuente idénticos, lockfiles y tooling; detectó documentación monorepo residual. Se añadieron `tests/standalone-repository.test.ts` en ambos. RED: backend 4 fallos documentales; frontend inicialmente sin descubrimiento `.ts`, luego 3 fallos documentales. Se amplió Vitest frontend a `tests/**/*.test.{ts,tsx}` y tipos Node sólo en tests. Correcciones de scripts, enlaces, setup y rutas aplicadas. GREEN: sondas backend 17/17 y frontend 13/13; recheck dirigido B2 cerrado con 0 hallazgos. Suites finales: backend 4 archivos/36 tests y frontend 7 archivos/31 tests; lint/typecheck/build verdes en ambos. Publicación sigue pendiente en este punto.
L5: Revisión nativa: backend standalone `7cbd954` aprobado/acknowledged (`review-147376efb4354763`); frontend standalone `53f477d` aprobado/acknowledged (`review-d74c7cda7beeac7c`). Lockfiles y correcciones quedaron medium under_budget. El remoto vacío `learning-tracker` fue renombrado `learning-tracker-backend`; se creó `learning-tracker-frontend` privado. Push sin force de main/develop/feature en ambos. Verificación remota: ambos PRIVATE, isEmpty=false, default main y las tres referencias presentes. Backend HEAD publicado `5572427`; frontend `c13d7f0`. URLs: https://github.com/PruebaTecnicaUbeTutorIa/learning-tracker-backend y https://github.com/PruebaTecnicaUbeTutorIa/learning-tracker-frontend. El monorepo original sigue intacto como respaldo local.
