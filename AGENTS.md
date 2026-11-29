# Reglas de Arquitectura y Veracidad — Visualizador Cero Magia

Estas reglas aplican siempre al mantener este visualizador o al adaptarlo para analizar cualquier otro repositorio backend.

## 1. Cero Magia (Veracidad Verbatim)
- Nunca inventar archivos, clases, columnas SQL, dependencias ni comportamientos que no existan en el repo analizado.
- Todo snippet en `src/data/snippets*.js` debe ser **100% verbatim** (sin saltear ni reordenar líneas dentro del bloque) y su `startLine` + `highlightLines` deben coincidir con las líneas exactas del archivo real.
- Si el repo es solo Backend (sin frontend), declararlo explícitamente en la interfaz y distinguir qué endpoints tienen cliente HTTP real (ej. `RestClient`/`Feign`) y cuáles solo se invocan vía Swagger UI / Postman / `MockMvc`.
- Distinguir la BD de ejecución real (ej. PostgreSQL) de la BD usada solo en tests (ej. H2 `testRuntimeOnly` en `@DataJpaTest`).

## 2. Reglas Anti-Errores Detectados (No repetir nunca)
1. **Cada estación abre SU propio archivo, nunca el de otra capa:**
   - Al hacer clic en `Cliente HTTP`, abrir el cliente real (`*Client.java`), Swagger (`OpenApiConfig.java`) o `MockMvc`, **JAMÁS** el `*Controlador.java`.
   - Al hacer clic en una estación inactiva, resolver siempre el origen **del endpoint seleccionado actualmente** (`endpoint.stationOrigins[stationId]`), nunca un origen hardcodeado de otro endpoint (ej. mostrar `POST` estando en `GET`).
2. **Nunca saltear estaciones en la pila de llamadas real:**
   - Jamás saltar de `Controller` directo a `Repository`: siempre pasar primero por `Service`.
   - Jamás saltar de `Repository` directo a `Mapper` o `Controller`: siempre pasar por `Base de Datos` mostrando la fila leída y la hidratación de `@Entity` antes de que el `Mapper` cree el `ResponseDTO`.
3. **Explicar explícitamente las consultas previas en `POST`/`DELETE`:**
   - Si un `POST` o `DELETE` hace `findById` antes de escribir, rotular claramente `1° CONSULTA (SELECT)` vs `2° GUARDA (UPDATE/INSERT)` y explicar en 1 frase por qué consulta antes de crear o liberar.
4. **Distinguir en el Cajón de Origen qué se ejecuta vs de dónde viene:**
   - Etiquetar cada archivo con `EXECUTES` (`▶ SE EJECUTA EN ESTE PASO`), `SOURCE` (`📌 VIENE DE ACÁ`) o `FRAMEWORK` (`⚙️ AUTOMÁTICO DEL FRAMEWORK`).
   - Resaltar **solo las 1–4 líneas exactas de ese paso** (no el método entero) y ofrecer pestañas `related[]` para ver DTOs, Entidades, Repositorios y `build.gradle`/`pom.xml`.
5. **Cuadro "Dato en vivo" preciso en cada paso:**
   - Aclarar si el endpoint usa `@RequestBody` (`RequestDTO`) o `@PathVariable` (sin `RequestDTO`).
   - Mostrar explícitamente la transición `JSON → DTO/PathVariable → SQL SELECT → @Entity → SQL WRITE → Fila BD → ResponseDTO → JSON` con los datos reales que ingresó el usuario.
6. **Resumen rápido clickable (Ida y Vuelta) en el panel izquierdo (`src/data/endpointMaps.js`):**
   - Cada endpoint debe incluir su mapa compacto de **IDA →** (`HTTP → DTO/@PathVariable → Service → SQL → @Entity`) y **← VUELTA** (`Mapper/ResponseDTO → HTTP JSON`), indicando el archivo real en cada bloque.
   - Al hacer clic en cualquier bloque del resumen, abrir el Cajón de Origen incluyendo el campo `whyThis` (**"💡 ¿Por qué es esto y no otra cosa?"**, ej. por qué `@PathVariable` y no `RequestDTO` en `GET`, por qué `Mapper` y no devolver `@Entity` directo, por qué `409` y no `400`).

## 3. Modularidad y Verificación Obligatoria
- Mantener los módulos chicos (~150–250 líneas por archivo, separación estricta `src/data/` vs `src/ui/`).
- Ejecutar `npm test` después de cada cambio; los tests deben validar: existencia de activos, rangos de `highlightLines`, pertenencia de estación (`client` ≠ `Controlador`, `mapper` = `*Mapper`), secuencia sin saltos y frases ≤ 15 palabras.
