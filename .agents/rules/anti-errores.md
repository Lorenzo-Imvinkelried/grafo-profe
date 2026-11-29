# Checklist Anti-Errores del Visualizador (No repetir)

1. **Clic en estación = archivo de ESA estación y ESE endpoint:**
   - `client` nunca puede abrir `*Controlador.java`; debe abrir `*Client.java`, `OpenApiConfig.java` (Swagger) o `*ControladorTest.java` (`MockMvc`).
   - Las tarjetas inactivas deben consultar `endpoint.stationOrigins[stationId]` del endpoint activo, nunca un ID fijo de otro endpoint.
2. **Secuencia sin saltos mágicos:**
   - Toda petición recorre `client → controller → service → repository → database` antes de volver por `mapper → controller` (o `service → error`).
   - Nunca saltar `service` entre `controller` y `repository`.
   - Nunca saltar `database` entre `repository` y `mapper`/`service`: siempre mostrar cuándo se hidrata la `@Entity` desde la BD antes de que el `Mapper` cree el `DTO`.
3. **Precisión en "Dato en vivo":**
   - Distinguir `@RequestBody` (`RequestDTO` en `POST`/`PUT`) vs `@PathVariable` (sin `RequestDTO` en `GET`/`DELETE`).
   - Distinguir `1° CONSULTA (SELECT)` vs `2° GUARDA (UPDATE/INSERT)` cuando un `POST`/`DELETE` lee antes de modificar.
4. **Cajón de Origen sin ambigüedad:**
   - Etiquetar `EXECUTES` (`▶`), `SOURCE` (`📌`) o `FRAMEWORK` (`⚙️`), resaltar solo las líneas exactas del paso y enlazar DTOs/Entidades/Repositorios en pestañas `related[]`.
5. **Resumen rápido Ida y Vuelta a la izquierda (`src/data/endpointMaps.js`):**
   - Todo endpoint debe tener su cadena corta de **IDA** y **VUELTA** (`HTTP (archivo) → DTO/@PathVariable (archivo) → @Entity (archivo) → ResponseDTO (archivo)`).
   - Cada bloque debe ser clickeable y traer `whyThis` explicando **por qué es ese tipo/decisión y no otra cosa** (ej. por qué no se usa body JSON en `GET`, por qué existe el Mapper, por qué idempotencia en `DELETE`).
6. **Verificación obligatoria antes de terminar:**
   - Correr `npm test` (validando pertenencia estación↔archivo, secuencia sin saltos, `ENDPOINT_QUICK_MAPS` completo con `whyThis` y `highlightLines`) + chequeo 100% verbatim contra el repositorio real.
