---
name: analizar-proyecto-backend
description: >-
  Reemplaza los datos del Visualizador Cero Magia para analizar cualquier repositorio
  backend (Spring Boot, Node/Express, FastAPI, .NET) con 100% veracidad, fragmentos
  verbatim línea por línea, todas sus APIs y verificación automatizada.
---

# Analizar cualquier Proyecto Backend con el Visualizador Cero Magia

Usá este procedimiento cuando el usuario quiera cargar un **nuevo repositorio backend** en este visualizador sin tocar el motor visual (`src/ui/`, `src/styles/`).

## Paso 1 — Lectura obligatoria del repositorio objetivo
Antes de editar `src/data/`, inspeccioná los archivos reales del repositorio destino:
1. Archivo de dependencias (`build.gradle`, `pom.xml`, `package.json`, `pyproject.toml`) → verificar BD real vs BD de tests, Swagger/OpenAPI, ORM, migraciones y testing.
2. Punto de entrada (`@SpringBootApplication` / `main`) y configuración (`application.properties` / `.yml` / `.env`).
3. Migraciones SQL (`db/migration/*.sql`, `schema.sql`, `data.sql`) → extraer columnas, restricciones (`CHECK`, `FK`) y filas semilla reales.
4. Todos los endpoints del controlador principal + DTOs de entrada/salida + Mappers + Service + Entities + Repositories + GlobalExceptionHandler.
5. Clientes HTTP reales en **todo el repositorio** (frontend, otros microservicios hermanos, jobs batch/schedulers) y tests (`*Test.java`) → mapear **URL por URL** quién/qué consume cada endpoint (`service` vs `frontend` vs `manual` vía Swagger UI/Postman/`MockMvc`), anotando archivo y línea exacta de cada llamador real.

## Paso 2 — Regenerar solo `src/data/` (sin tocar la UI)
Actualizá únicamente los módulos de datos respetando las reglas de [AGENTS.md](../../../AGENTS.md):
- `src/data/snippets*.js`: copiar bloques **100% verbatim** con `filePath`, `language` y `startLine` exactos.
- `src/data/origins*.js`: crear orígenes granulares por paso con `role` (`EXECUTES` | `SOURCE` | `FRAMEWORK`), solo las 1–4 líneas exactas resaltadas, y pestañas `related[]`.
- `src/data/endpointMaps.js`: para cada endpoint en `ENDPOINTS`, generar el resumen rápido clickable de **IDA →** y **← VUELTA** (`{ label, file, station, originId, whyThis }`), donde `whyThis` explica brevemente **por qué ese bloque usa ese mecanismo/tipo y no otro** (ej. `@PathVariable` vs `RequestDTO`, `@Entity` vs `ResponseDTO`, `SELECT` previo en `POST`/`DELETE`, códigos HTTP 201/404/409).
- `src/data/projectTrace.js` + `src/data/requestJourney.js` + `src/data/journeys*.js`:
  - Definir todos los endpoints en `ENDPOINTS` con su mapa `stationOrigins` propio (asegurando que `client` nunca apunte al `Controller`) y su objeto obligatorio `consumer: { kind: 'service' | 'frontend' | 'manual', badge, stationSub, detail }` para que la UI muestre automáticamente quién consume cada URL.
  - Aclarar en `PROJECT_META.backendNotice` que el servicio analizado **expone** esas URLs (servidor) y distinguir quién las **consume** (cliente).
  - Construir viajes paso a paso sin saltos (`client → controller → service → repository → database → ... → mapper → controller`) y con `liveData` mostrando el tipo exacto de dato en cada parada.
  - Mantener cada `caption` en ≤ 15 palabras.

## Paso 3 — Verificación automatizada obligatoria
1. Correr `npm test` y confirmar que todas las pruebas de invariantes pasen (pertenencia estación↔archivo, `consumer` completo y coherente con `stationOrigins.client`, secuencia sin saltos, rangos `highlightLines`, edición en vivo de BD).
2. Ejecutar una verificación script contra el disco del repo objetivo comprobando que **100% de los snippets en `SNIPPETS` coinciden carácter por carácter y línea por línea** con los archivos reales.
3. Confirmar que ningún archivo en `src/` tenga errores de sintaxis (`node --check src/main.js`).
