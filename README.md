# Visualizador Cero Magia · `servicio-inventario`

Visualizador interactivo, limpio y modular construido a partir de los archivos reales del repositorio `Desarrollo-de-backend/servicio-inventario` (Java 17 + Spring Boot 3.3.0 + PostgreSQL + Flyway + Mockito + H2 en `@DataJpaTest`).

## Cómo levantarlo en local (sin CORS)

```bash
python -m http.server 5173
```

(o `npx serve -l 5173 .`) y abrí **http://localhost:5173**.

## Qué muestra cada pestaña

1. **0. Cómo arranca todo:** `InventarioApplication` → `application.properties` (puerto `8081` y PostgreSQL `inventariodb`) → migraciones Flyway `V1` y `V2` (tablas `productos` con sus 10 filas reales + `reservas` vacía) → inyección real de beans por constructor.
2. **1. Viaje de una petición:** simulador honesto de `POST /api/inventario/reservas` (aclarando que el repo es solo Backend: Swagger UI / Postman / `InventarioClient`), JSON armándose en vivo con origen por propiedad de `ReservaRequestDTO`, tarjeta viajera animada paso a paso (`201 Created`, `404 Not Found`, `409 Conflict`) y tablas en vivo.
3. **2. Test con Mocks:** recorrido paso a paso de `InventarioServicioTest.java` (caso éxito y caso stock insuficiente) mostrando el corte de Mockito antes de la BD, más el origen real de H2 en `ReservaRepositorioTest.java` (`@DataJpaTest`).
4. **Cajón de Origen (oculto por defecto):** al hacer clic en cualquier bloque, campo JSON, flecha o tabla se abre un panel lateral con: archivo real + líneas exactas resaltadas, quién lo disparó (tu código o librería de `build.gradle` + anotación) y entrada/salida exacta.

## Estructura modular

- `src/data/` — Fragmentos verbatim y modelo desacoplado (`snippetsCore.js`, `snippetsFlow.js`, `snippetsTests.js`, `origins.js`, `projectTrace.js`)
- `src/state/appState.js` — Estado reactivo de pestañas, BD simulada, viaje y cajón
- `src/ui/` — `topNav.js`, `startupTab.js`, `requestTab.js`, `mocksTab.js`, `originDrawer.js`
- `src/styles/` — `tokens.css`, `shell.css`, `scenes.css`, `pipeline.css`, `drawer.css`

## Pruebas automatizadas

```bash
npm test
```
