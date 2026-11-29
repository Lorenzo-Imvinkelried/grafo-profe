/**
 * Pestaña 1 — "Viaje de una petición" (Las 5 APIs reales + BD editable en vivo).
 */

import { ENDPOINTS } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';
import { highlightCode } from '../utils/syntaxHighlight.js';
import { renderLiveDbTables } from './dbTablesView.js';
import { createRequestSender } from './requestSender.js';

const MAIN_STATIONS = [
  { id: 'client', title: 'Cliente HTTP', sub: 'Emisor real', tone: 'sky' },
  { id: 'controller', title: 'Controller', sub: 'InventarioControlador', tone: 'indigo' },
  { id: 'service', title: 'Service', sub: 'InventarioServicio', tone: 'violet' },
  { id: 'repository', title: 'Repository', sub: 'Spring Data JPA', tone: 'amber' },
  { id: 'database', title: 'PostgreSQL', sub: 'inventariodb', tone: 'emerald' },
];

function buildStationCard(st, step, isPassed, stationOrigins, store) {
  const isActive = step?.station === st.id;
  const openOrigin = isActive ? step.originId : stationOrigins[st.id];
  return el(
    'button',
    {
      type: 'button',
      className: `pipe-station tone-${st.tone} ${isActive ? 'active' : isPassed ? 'done' : ''}`,
      onClick: () => store.openDrawer(openOrigin, isActive ? step.runtimeIO : null),
    },
    [
      el('strong', { text: st.title }),
      el('span', { className: 'station-sub', text: st.sub }),
      isActive && step
        ? el('div', { className: `travel-card ${step.isError ? 'err' : ''}` }, [
            el('div', { className: 'travel-head' }, [
              el('span', { className: 'travel-shape', text: step.shape }),
              el('span', { className: 'travel-phase', text: step.phase }),
            ]),
            el('div', { className: 'travel-title', text: step.cardTitle }),
            ...step.cardLines.map((ln) => el('div', { className: 'travel-line', text: ln })),
          ])
        : null,
    ],
  );
}

function renderLiveDataBox(step, store) {
  if (!step?.liveData) {
    return el('div', { className: 'live-data-card idle' }, [
      el('span', { className: 'pill muted', text: 'DATO EN VIVO' }),
      el('span', {
        className: 'mini-caption',
        text: 'Elegí cualquiera de las 5 APIs a la izquierda, editá datos o stock en la tabla de abajo y apretá Enviar.',
      }),
    ]);
  }
  const { kind, note, language, code, originId } = step.liveData;
  const pre = el('pre', { className: 'live-data-code' });
  pre.innerHTML = highlightCode(code, language);

  return el('div', { className: `live-data-card ${step.isError ? 'err' : ''}` }, [
    el('div', { className: 'live-data-head' }, [
      el('div', { className: 'live-data-meta' }, [
        el('span', { className: `pill ${step.isError ? 'err' : 'info'}`, text: kind }),
        el('span', { className: 'live-data-note', text: note }),
      ]),
      el('button', {
        type: 'button',
        className: 'link-btn',
        text: 'Ver clase/archivo →',
        onClick: () => store.openDrawer(originId || step.originId, step.runtimeIO),
      }),
    ]),
    pre,
  ]);
}

function renderPipeline(slot, store, state) {
  clear(slot);
  const journey = state.journey;
  const step = journey ? journey.steps[state.journeyIndex] : null;
  const visitedStations = new Set(journey ? journey.steps.slice(0, state.journeyIndex).map((s) => s.station) : []);
  const currentEp = ENDPOINTS.find((e) => e.id === state.endpointId) || ENDPOINTS[2];
  const stationOrigins = currentEp.stationOrigins;
  const mapperName = journey?.mapperLabel || (state.endpointId.startsWith('get-') ? 'ProductoMapper' : 'ReservaMapper');

  const bar = el('div', { className: 'scene-controls' }, [
    el('div', { className: 'caption-stack' }, [
      el('div', { className: 'caption-box' }, [
        el('span', {
          className: `pill ${step?.isError ? 'err' : step ? 'info' : 'muted'}`,
          text: step ? `Paso ${state.journeyIndex + 1}/${journey.steps.length} · ${step.phase}` : 'Listo',
        }),
        el('span', {
          className: 'caption-text',
          text: step ? step.caption : 'Elegí un endpoint a la izquierda y apretá "Enviar".',
        }),
      ]),
      step
        ? el('button', {
            type: 'button',
            className: 'exec-chip',
            text: `${step.execChip}  ·  Abrir código →`,
            onClick: () => store.openDrawer(step.originId, step.runtimeIO),
          })
        : null,
    ]),
    el('div', { className: 'btn-row' }, [
      el('button', { type: 'button', className: 'btn', disabled: !journey || state.journeyIndex <= 0, text: '← Anterior', onClick: () => store.prevJourneyStep() }),
      el('button', { type: 'button', className: 'btn btn-primary', disabled: !journey || state.journeyIndex >= journey.steps.length - 1, text: 'Siguiente →', onClick: () => store.nextJourneyStep() }),
      el('button', { type: 'button', className: 'btn', text: state.isAutoPlaying ? '⏸ Pausa' : '▶ Auto', onClick: () => store.toggleAuto() }),
    ]),
  ]);

  const stations = MAIN_STATIONS.map((st) =>
    st.id === 'client' && currentEp.consumer
      ? { ...st, sub: currentEp.consumer.stationSub || currentEp.consumer.badge }
      : st,
  );
  const trackItems = [];
  stations.forEach((st, i) => {
    trackItems.push(buildStationCard(st, step, visitedStations.has(st.id), stationOrigins, store));
    if (i < stations.length - 1) {
      const nextId = stations[i + 1].id;
      const lit = visitedStations.has(nextId) || step?.station === nextId;
      trackItems.push(
        el('button', {
          type: 'button',
          className: `pipe-arrow ${lit ? 'lit' : ''}`,
          text: '⇄',
          title: 'Ver código de esta estación',
          onClick: () => store.openDrawer(stationOrigins[nextId]),
        }),
      );
    }
  });

  const auxStations = [
    { id: 'mapper', title: mapperName, sub: `VUELTA · Entidad → ${mapperName === 'ProductoMapper' ? 'ProductoDTO' : 'ReservaResponseDTO'}`, tone: 'cyan' },
    { id: 'error', title: 'GlobalExceptionHandler', sub: 'SI FALLA · 404 / 409 → ErrorDetalleDTO', tone: 'rose' },
  ];

  const auxRow = el('div', { className: 'aux-track' }, auxStations.map((st) => buildStationCard(st, step, visitedStations.has(st.id), stationOrigins, store)));

  const tables = renderLiveDbTables({
    productos: state.db.productos,
    reservas: state.db.reservas,
    store,
    editable: true,
    highlightProductId: state.db.lastModifiedProductId,
    highlightReservaId: state.db.lastInsertedReservaId,
    productosFooter: 'Editá nombre o stock directo en las celdas (CHECK >= 0) y probá 409/201.',
    reservasFooter: 'Tocá el estado ACTIVA/LIBERADA o "+ Fila" para probar DELETE e idempotencia.',
  });

  slot.append(bar, el('div', { className: 'pipe-track' }, trackItems), auxRow, renderLiveDataBox(step, store), tables);
}

export function createRequestTabView(store) {
  const renderSender = createRequestSender(store);
  let mountedRoot = null;
  let senderSlot = null;
  let pipeSlot = null;

  return function render(container, state) {
    if (!mountedRoot || !container.contains(mountedRoot)) {
      clear(container);
      senderSlot = el('div', {});
      pipeSlot = el('div', { className: 'request-center' });
      mountedRoot = el('div', { className: 'request-layout' }, [senderSlot, pipeSlot]);
      container.append(mountedRoot);
    }
    renderSender(senderSlot, state);
    renderPipeline(pipeSlot, store, state);
  };
}
