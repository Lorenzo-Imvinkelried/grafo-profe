/**
 * Estado reactivo del visualizador: 3 pestañas, selector de las 5 APIs reales,
 * BD PostgreSQL simulada y editable en vivo, viaje paso a paso y Cajón de Origen.
 */

import {
  buildEndpointJourney,
  ENDPOINTS,
  MOCK_CASES,
  SEED_PRODUCTS,
  STARTUP_STEPS,
} from '../data/projectTrace.js';

const AUTO_INTERVAL_MS = 1800;

export function createAppState() {
  const listeners = new Set();
  let autoTimer = null;

  const cloneSeed = () => SEED_PRODUCTS.map((p) => ({ ...p }));

  const state = {
    activeTab: 'startup',
    startupStep: 0,
    endpointId: 'post-reserva',
    form: {
      productoId: 1,
      pedidoId: 10,
      cantidad: 3,
      consultaProductoId: 1,
      reservaId: 1,
      deletePedidoId: 10,
    },
    db: {
      productos: cloneSeed(),
      reservas: [],
      nextProductId: SEED_PRODUCTS.length + 1,
      nextReservaId: 1,
      lastModifiedProductId: null,
      lastInsertedReservaId: null,
    },
    journey: null,
    journeyIndex: -1,
    isAutoPlaying: false,
    mockCaseId: 'success',
    mockStep: 0,
    drawer: { open: false, originId: null, runtimeIO: null, whyThis: null },
  };

  const notify = () => listeners.forEach((fn) => fn(state));

  function stopAutoSilent() {
    if (autoTimer !== null) clearInterval(autoTimer);
    autoTimer = null;
    state.isAutoPlaying = false;
  }

  function applyPendingDbIfReached() {
    const j = state.journey;
    if (!j || j.applied || !j.dbPatch) return;
    if (!j.steps[state.journeyIndex]?.appliesDb) return;

    if (j.dbPatch.type === 'CREATE_RESERVA' || j.dbPatch.newReserva) {
      const prod = state.db.productos.find((p) => p.id === j.dbPatch.productoId);
      if (prod) prod.cantidad_disponible = j.dbPatch.newStock;
      state.db.reservas = [...state.db.reservas, { ...j.dbPatch.newReserva }];
      state.db.nextReservaId += 1;
      state.db.lastModifiedProductId = j.dbPatch.productoId;
      state.db.lastInsertedReservaId = j.dbPatch.newReserva.id;
      state.form = { ...state.form, reservaId: j.dbPatch.newReserva.id, deletePedidoId: j.dbPatch.newReserva.pedido_id };
    } else if (j.dbPatch.type === 'RELEASE_LIST') {
      const idSet = new Set(j.dbPatch.reservaIds);
      state.db.reservas = state.db.reservas.map((r) => {
        if (!idSet.has(r.id) || r.estado !== 'ACTIVA') return r;
        const prod = state.db.productos.find((p) => p.id === r.producto_id);
        if (prod) {
          prod.cantidad_disponible += r.cantidad;
          state.db.lastModifiedProductId = prod.id;
        }
        state.db.lastInsertedReservaId = r.id;
        return { ...r, estado: 'LIBERADA' };
      });
    }
    j.applied = true;
  }

  function setTab(tab) {
    if (state.activeTab === tab) return;
    stopAutoSilent();
    state.activeTab = tab;
    notify();
  }

  function setEndpoint(endpointId) {
    if (!ENDPOINTS.some((e) => e.id === endpointId) || state.endpointId === endpointId) return;
    stopAutoSilent();
    state.endpointId = endpointId;
    state.journey = null;
    state.journeyIndex = -1;
    notify();
  }

  function setStartupStep(idx) {
    stopAutoSilent();
    state.startupStep = Math.max(0, Math.min(STARTUP_STEPS.length - 1, idx));
    notify();
  }

  function updateFormField(key, value) {
    state.form = { ...state.form, [key]: value };
    notify();
  }

  function sendRequest() {
    stopAutoSilent();
    const built = buildEndpointJourney(state.endpointId, state.form, state.db);
    state.journey = { ...built, applied: false };
    state.journeyIndex = 0;
    state.db.lastModifiedProductId = null;
    state.db.lastInsertedReservaId = null;
    notify();
  }

  function nextJourneyStep() {
    if (!state.journey) return false;
    if (state.journeyIndex >= state.journey.steps.length - 1) {
      stopAutoSilent();
      notify();
      return false;
    }
    state.journeyIndex += 1;
    applyPendingDbIfReached();
    if (state.journeyIndex >= state.journey.steps.length - 1) stopAutoSilent();
    notify();
    return true;
  }

  function prevJourneyStep() {
    if (!state.journey || state.journeyIndex <= 0) return false;
    stopAutoSilent();
    state.journeyIndex -= 1;
    notify();
    return true;
  }

  function toggleAuto() {
    if (state.isAutoPlaying) {
      stopAutoSilent();
      notify();
      return;
    }
    if (state.activeTab === 'startup') {
      if (state.startupStep >= STARTUP_STEPS.length - 1) state.startupStep = 0;
      state.isAutoPlaying = true;
      notify();
      autoTimer = setInterval(() => {
        if (state.startupStep < STARTUP_STEPS.length - 1) { state.startupStep += 1; notify(); }
        else { stopAutoSilent(); notify(); }
      }, AUTO_INTERVAL_MS);
      return;
    }
    if (state.activeTab === 'request') {
      if (!state.journey || state.journeyIndex >= state.journey.steps.length - 1) sendRequest();
      state.isAutoPlaying = true;
      notify();
      autoTimer = setInterval(() => { if (!nextJourneyStep()) stopAutoSilent(); }, AUTO_INTERVAL_MS);
      return;
    }
    const max = MOCK_CASES[state.mockCaseId].steps.length - 1;
    if (state.mockStep >= max) state.mockStep = 0;
    state.isAutoPlaying = true;
    notify();
    autoTimer = setInterval(() => {
      if (state.mockStep < max) { state.mockStep += 1; notify(); }
      else { stopAutoSilent(); notify(); }
    }, AUTO_INTERVAL_MS);
  }

  // Edición en vivo de la BD simulada (productos y reservas)
  function updateProduct(id, patch) {
    state.db.productos = state.db.productos.map((p) => {
      if (p.id !== id) return p;
      const nombre = patch.nombre !== undefined ? String(patch.nombre).trim() || p.nombre : p.nombre;
      const stock = patch.cantidad_disponible !== undefined
        ? Math.max(0, Number.parseInt(patch.cantidad_disponible, 10) || 0)
        : p.cantidad_disponible;
      return { ...p, nombre, cantidad_disponible: stock };
    });
    state.db.lastModifiedProductId = id;
    notify();
  }

  function addProduct(nombre = 'Producto Nuevo', stock = 10) {
    const cleanName = String(nombre || '').trim() || `Producto #${state.db.nextProductId}`;
    const cleanStock = Math.max(0, Number.parseInt(stock, 10) || 0);
    const created = { id: state.db.nextProductId, nombre: cleanName, cantidad_disponible: cleanStock };
    state.db.productos = [...state.db.productos, created];
    state.db.nextProductId += 1;
    state.db.lastModifiedProductId = created.id;
    notify();
    return created;
  }

  function addManualReserva(productoId, pedidoId = 10, cantidad = 2) {
    const prod = state.db.productos.find((p) => p.id === Number(productoId)) || state.db.productos[0];
    if (!prod) return null;
    const row = {
      id: state.db.nextReservaId,
      producto_id: prod.id,
      pedido_id: Math.max(1, Number(pedidoId) || 10),
      cantidad: Math.max(1, Number(cantidad) || 1),
      estado: 'ACTIVA',
    };
    state.db.reservas = [...state.db.reservas, row];
    state.db.nextReservaId += 1;
    state.db.lastInsertedReservaId = row.id;
    state.form = { ...state.form, reservaId: row.id, deletePedidoId: row.pedido_id };
    notify();
    return row;
  }

  function toggleReservaEstado(id) {
    state.db.reservas = state.db.reservas.map((r) =>
      r.id === id ? { ...r, estado: r.estado === 'ACTIVA' ? 'LIBERADA' : 'ACTIVA' } : r,
    );
    state.db.lastInsertedReservaId = id;
    notify();
  }

  function deleteReservaRow(id) {
    state.db.reservas = state.db.reservas.filter((r) => r.id !== id);
    notify();
  }

  function resetDatabase() {
    stopAutoSilent();
    state.db = {
      productos: cloneSeed(),
      reservas: [],
      nextProductId: SEED_PRODUCTS.length + 1,
      nextReservaId: 1,
      lastModifiedProductId: null,
      lastInsertedReservaId: null,
    };
    state.journey = null;
    state.journeyIndex = -1;
    notify();
  }

  function setMockCase(caseId) {
    if (!MOCK_CASES[caseId]) return;
    stopAutoSilent();
    state.mockCaseId = caseId;
    state.mockStep = 0;
    notify();
  }

  function setMockStep(idx) {
    stopAutoSilent();
    const max = MOCK_CASES[state.mockCaseId].steps.length - 1;
    state.mockStep = Math.max(0, Math.min(max, idx));
    notify();
  }

  function openDrawer(originId, runtimeIO = null, whyThis = null) {
    state.drawer = { open: true, originId, runtimeIO, whyThis };
    notify();
  }

  function closeDrawer() {
    state.drawer = { ...state.drawer, open: false };
    notify();
  }

  return {
    getState: () => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setTab, setEndpoint, setStartupStep, updateFormField, sendRequest,
    nextJourneyStep, prevJourneyStep, toggleAuto,
    updateProduct, addProduct, addManualReserva, toggleReservaEstado, deleteReservaRow,
    resetDatabase, setMockCase, setMockStep, openDrawer, closeDrawer,
  };
}
