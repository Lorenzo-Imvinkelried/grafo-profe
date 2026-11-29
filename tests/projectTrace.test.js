import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ENDPOINT_QUICK_MAPS } from '../src/data/endpointMaps.js';
import { ORIGINS, SNIPPETS } from '../src/data/origins.js';
import {
  buildEndpointJourney,
  buildRequestJourney,
  ENDPOINTS,
  MOCK_CASES,
  REQUEST_FIELDS,
  SEED_PRODUCTS,
  STARTUP_STEPS,
} from '../src/data/projectTrace.js';
import { createAppState } from '../src/state/appState.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('Visualizador Cero Magia · Integridad de datos, líneas y flujo', () => {
  it('todos los archivos CSS y JS referenciados en index.html existen e importan limpio', async () => {
    const html = readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/(?:href|src)="(\.[^"]+)"/g)].map((m) => m[1]);
    assert.ok(refs.length >= 6);
    for (const rel of refs) {
      assert.ok(existsSync(path.join(ROOT, rel)), `Falta archivo: ${rel}`);
    }
    const uiMods = [
      '../src/ui/topNav.js',
      '../src/ui/startupTab.js',
      '../src/ui/requestTab.js',
      '../src/ui/requestSender.js',
      '../src/ui/endpointPicker.js',
      '../src/ui/quickMapView.js',
      '../src/ui/mocksTab.js',
      '../src/ui/originDrawer.js',
      '../src/utils/syntaxHighlight.js',
    ];
    for (const m of uiMods) {
      const mod = await import(m);
      assert.ok(Object.keys(mod).length > 0);
    }
  });

  it('cada origen y sus pestañas related apuntan a snippets reales con highlightLines en rango', () => {
    const checkRange = (label, snippetKey, lines) => {
      const sn = SNIPPETS[snippetKey];
      assert.ok(sn, `Snippet faltante "${snippetKey}" en "${label}"`);
      const minLine = sn.startLine;
      const maxLine = sn.startLine + sn.code.split('\n').length - 1;
      for (const ln of lines) {
        assert.ok(ln >= minLine && ln <= maxLine, `${label}: línea ${ln} fuera de [${minLine}..${maxLine}] en ${sn.filePath}`);
      }
    };
    for (const [id, origin] of Object.entries(ORIGINS)) {
      assert.ok(['EXECUTES', 'SOURCE', 'FRAMEWORK'].includes(origin.role), `role inválido en ${id}`);
      checkRange(id, origin.snippetKey, origin.highlightLines);
      for (const rel of origin.related || []) {
        assert.ok(['EXECUTES', 'SOURCE', 'FRAMEWORK'].includes(rel.role), `related role inválido en ${id}`);
        checkRange(`${id}/${rel.label}`, rel.snippetKey, rel.highlightLines);
      }
    }
  });

  it('incluye los 10 productos reales de V2__seed_productos.sql y frases <= 15 palabras', () => {
    assert.equal(SEED_PRODUCTS.length, 10);
    assert.equal(SEED_PRODUCTS[0].nombre, 'Notebook Lenovo ThinkPad E14');
    assert.equal(SEED_PRODUCTS[0].cantidad_disponible, 15);
    assert.equal(SEED_PRODUCTS[9].nombre, 'Pad Mouse Gamer XL');
    assert.equal(SEED_PRODUCTS[9].cantidad_disponible, 80);

    const journeys = [
      buildRequestJourney({ productoId: 1, pedidoId: 10, cantidad: 3 }, SEED_PRODUCTS, 1),
      buildRequestJourney({ productoId: 999, pedidoId: 10, cantidad: 3 }, SEED_PRODUCTS, 1),
      buildRequestJourney({ productoId: 1, pedidoId: 10, cantidad: 50 }, SEED_PRODUCTS, 1),
    ];
    for (const j of journeys) {
      // Nunca salta service ni database: siempre client -> controller -> service -> repository -> database
      assert.deepEqual(
        j.steps.slice(0, 5).map((s) => s.station),
        ['client', 'controller', 'service', 'repository', 'database'],
      );
      for (const st of j.steps) {
        assert.ok(ORIGINS[st.originId], `originId inexistente: ${st.originId}`);
        assert.ok(st.liveData?.kind && st.liveData?.code, `liveData incompleto en ${st.station}`);
        assert.ok(ORIGINS[st.liveData.originId], `liveData.originId inexistente: ${st.liveData.originId}`);
        const words = st.caption.trim().split(/\s+/).length;
        assert.ok(words <= 15, `Frase demasiado larga (${words} palabras): "${st.caption}"`);
      }
    }
    for (const st of STARTUP_STEPS) assert.ok(ORIGINS[st.originId]);
    for (const f of REQUEST_FIELDS) assert.ok(ORIGINS[f.originId]);
    for (const mc of Object.values(MOCK_CASES)) {
      assert.ok(ORIGINS[mc.originId]);
      for (const st of mc.steps) assert.ok(ORIGINS[st.originId]);
    }
  });

  it('el simulador descuenta stock e inserta fila en 201 y NO muta BD en 404 ni 409', () => {
    const store = createAppState();
    store.setTab('request');
    store.updateFormField('productoId', 1);
    store.updateFormField('pedidoId', 42);
    store.updateFormField('cantidad', 4);
    store.sendRequest();

    assert.equal(store.getState().journey.outcome, '201');
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 11);
    assert.equal(store.getState().db.reservas.length, 1);
    assert.equal(store.getState().db.reservas[0].estado, 'ACTIVA');

    // Error 409: pedir 99 unidades no altera stock ni agrega reservas
    store.updateFormField('cantidad', 99);
    store.sendRequest();
    assert.equal(store.getState().journey.outcome, '409');
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 11);
    assert.equal(store.getState().db.reservas.length, 1);

    // Error 404: producto 999 no altera BD
    store.updateFormField('productoId', 999);
    store.sendRequest();
    assert.equal(store.getState().journey.outcome, '404');
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.reservas.length, 1);
  });

  it('soporta las 5 APIs reales, idempotencia de DELETE y edición en vivo de BD', () => {
    assert.equal(ENDPOINTS.length, 5);
    const store = createAppState();
    store.setTab('request');

    // Edición en vivo de BD: editar stock + agregar producto + agregar reserva manual
    store.updateProduct(1, { cantidad_disponible: 5 });
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 5);
    const added = store.addProduct('Auricular Pro', 8);
    assert.equal(added.id, 11);

    // 1. GET /productos
    store.setEndpoint('get-list');
    store.sendRequest();
    assert.equal(store.getState().journey.outcome, '200');
    assert.deepEqual(store.getState().journey.steps.slice(0, 4).map((s) => s.station), ['client', 'controller', 'service', 'repository']);

    // 2. GET /productos/{id}/disponibilidad (200 y 404)
    store.setEndpoint('get-disp');
    store.updateFormField('consultaProductoId', 11);
    store.sendRequest();
    assert.equal(store.getState().journey.outcome, '200');
    store.updateFormField('consultaProductoId', 999);
    store.sendRequest();
    assert.equal(store.getState().journey.outcome, '404');

    // 3. POST /reservas -> crea reserva #1 (stock producto 1: 5 -> 2)
    store.setEndpoint('post-reserva');
    store.updateFormField('productoId', 1);
    store.updateFormField('pedidoId', 77);
    store.updateFormField('cantidad', 3);
    store.sendRequest();
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 2);
    assert.equal(store.getState().db.reservas[0].estado, 'ACTIVA');

    // 4. DELETE /reservas/{id} -> libera reserva #1 y repone stock (2 -> 5)
    store.setEndpoint('delete-one');
    store.updateFormField('reservaId', 1);
    store.sendRequest();
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 5);
    assert.equal(store.getState().db.reservas[0].estado, 'LIBERADA');

    // Reintentar DELETE /reservas/1 (idempotente: stock sigue en 5)
    store.sendRequest();
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 5);

    // 5. DELETE /pedidos/{pedidoId}/reservas con reserva manual agregada
    store.addManualReserva(1, 88, 2);
    store.setEndpoint('delete-pedido');
    store.updateFormField('deletePedidoId', 88);
    store.sendRequest();
    while (store.nextJourneyStep()) {}
    assert.equal(store.getState().db.productos[0].cantidad_disponible, 7);

    // Verificar invariantes anti-regresión en las 5 APIs
    const requiredStations = ['client', 'controller', 'service', 'repository', 'database', 'mapper', 'error'];
    for (const ep of ENDPOINTS) {
      for (const stId of requiredStations) {
        const oid = ep.stationOrigins?.[stId];
        assert.ok(oid && ORIGINS[oid], `stationOrigins.${stId} inválido en ${ep.id}`);
      }
      const clientFile = SNIPPETS[ORIGINS[ep.stationOrigins.client].snippetKey].filePath;
      assert.ok(!clientFile.includes('Controlador.java'), `Cliente en ${ep.id} NO debe abrir Controlador (${clientFile})`);

      assert.ok(ep.consumer, `Falta metadata consumer en ${ep.id}`);
      assert.ok(['service', 'frontend', 'manual'].includes(ep.consumer.kind), `consumer.kind inválido en ${ep.id}`);
      assert.ok(ep.consumer.badge && ep.consumer.stationSub && ep.consumer.detail?.length >= 25, `consumer incompleto en ${ep.id}`);
      if (ep.consumer.kind === 'service' || ep.consumer.kind === 'frontend') {
        assert.ok(!clientFile.includes('OpenApiConfig.java'), `${ep.id} declara consumer real (${ep.consumer.kind}) pero client abre OpenApiConfig`);
      }
      if (ep.consumer.kind === 'manual') {
        assert.ok(!clientFile.includes('Client.java'), `${ep.id} declara consumer manual pero client abre ${clientFile}`);
      }

      const qm = ENDPOINT_QUICK_MAPS[ep.id];
      assert.ok(qm && qm.ida.length >= 3 && qm.vuelta.length >= 2, `QuickMap incompleto en ${ep.id}`);
      for (const item of [...qm.ida, ...qm.vuelta]) {
        assert.ok(ORIGINS[item.originId], `QuickMap originId inválido en ${ep.id}: ${item.originId}`);
        assert.ok(item.file && item.whyThis && item.whyThis.length >= 20, `QuickMap falta whyThis en ${ep.id}: ${item.label}`);
      }

      const j = buildEndpointJourney(ep.id, store.getState().form, store.getState().db);
      assert.deepEqual(
        j.steps.slice(0, 5).map((s) => s.station),
        ['client', 'controller', 'service', 'repository', 'database'],
        `Secuencia con salto en ${ep.id}`,
      );
      for (const st of j.steps) {
        assert.ok(ORIGINS[st.originId], `originId faltante en ${ep.id}: ${st.originId}`);
        const file = SNIPPETS[ORIGINS[st.originId].snippetKey].filePath;
        if (st.station === 'client') assert.ok(!file.includes('Controlador.java'), `Paso client en ${ep.id} abrió ${file}`);
        if (st.station === 'controller') assert.ok(file.includes('InventarioControlador.java'), `Paso controller en ${ep.id} abrió ${file}`);
        if (st.station === 'mapper') assert.ok(file.includes('Mapper.java'), `Paso mapper en ${ep.id} abrió ${file}`);
        if (st.station === 'error') assert.ok(file.includes('GlobalExceptionHandler.java'), `Paso error en ${ep.id} abrió ${file}`);
        assert.ok(st.caption.trim().split(/\s+/).length <= 15, `Caption largo en ${ep.id}: ${st.caption}`);
      }
    }
  });
});
