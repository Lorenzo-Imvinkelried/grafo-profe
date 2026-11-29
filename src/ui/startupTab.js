/**
 * Pestaña 0 — "Cómo arranca todo" (Antes de cualquier pedido).
 * 4 pasos visuales limpios: Main -> properties/PostgreSQL -> Flyway V1+V2 -> Spring Beans.
 */

import { SEED_PRODUCTS, STARTUP_STEPS } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';
import { renderLiveDbTables } from './dbTablesView.js';

function renderTablesPreview(step, store) {
  const showTables = step >= 2;

  if (step < 1) {
    return el('div', { className: 'stage-placeholder' }, [
      el('span', { className: 'pill', text: 'PostgreSQL aún no conectado' }),
      el('p', { text: 'Avanzá al Paso 2 para leer application.properties y abrir inventariodb.' }),
    ]);
  }

  if (!showTables) {
    return el(
      'button',
      {
        type: 'button',
        className: 'db-card clickable',
        onClick: () => store.openDrawer('boot-props'),
      },
      [
        el('div', { className: 'db-card-head' }, [
          el('strong', { text: 'PostgreSQL · inventariodb (vacía)' }),
          el('span', { className: 'pill warn', text: '0 tablas · ddl-auto=validate' }),
        ]),
        el('p', {
          className: 'mini-caption',
          text: 'Puerto 8081 configurado. En este repo runtime usa PostgreSQL (H2 solo vive en tests).',
        }),
      ],
    );
  }

  return renderLiveDbTables({
    productos: SEED_PRODUCTS.slice(0, 5),
    reservas: [],
    store,
    productosBadge: 'V1 + V2 · 10 filas reales',
    productosFooter: '+ 5 productos más de V2__seed_productos.sql (clic para ver las 10 filas)',
    reservasEmptyText: 'Vacía — esperando el primer POST /api/inventario/reservas',
    reservasFooter: 'FK producto_id → productos(id) · CHECK cantidad > 0',
    reservasOriginId: 'boot-flyway-v1',
  });
}

function renderBeansWiring(visible, store) {
  if (!visible) return null;
  const bean = (title, sub, originId, tone) =>
    el(
      'button',
      {
        type: 'button',
        className: `bean-node tone-${tone}`,
        onClick: () => store.openDrawer(originId),
      },
      [el('strong', { text: title }), el('span', { text: sub })],
    );

  return el('div', { className: 'beans-bar' }, [
    el('div', { className: 'beans-label', text: 'Inyección real de Spring (por constructor):' }),
    el('div', { className: 'beans-chain' }, [
      bean('InventarioControlador', '@RestController', 'boot-controller-wiring', 'indigo'),
      el('span', { className: 'arrow-chip', text: 'inyecta →', onClick: () => store.openDrawer('boot-controller-wiring') }),
      bean('InventarioServicio', '@Service · @Transactional', 'boot-beans', 'violet'),
      el('span', { className: 'arrow-chip', text: 'inyecta →', onClick: () => store.openDrawer('boot-beans') }),
      bean('ProductoRepo + ReservaRepo', '@Repository (Proxies JPA)', 'req-repo', 'amber'),
    ]),
  ]);
}

export function renderStartupTab(container, store, state) {
  clear(container);
  const stepIdx = state.startupStep;
  const active = STARTUP_STEPS[stepIdx];

  const stepper = el(
    'div',
    { className: 'step-strip' },
    STARTUP_STEPS.map((st, idx) =>
      el(
        'button',
        {
          type: 'button',
          className: `step-pill ${idx === stepIdx ? 'active' : idx < stepIdx ? 'done' : ''}`,
          onClick: () => store.setStartupStep(idx),
        },
        [el('span', { className: 'step-num', text: String(idx + 1) }), el('span', { text: st.title })],
      ),
    ),
  );

  const controls = el('div', { className: 'scene-controls' }, [
    el('div', { className: 'caption-box' }, [
      el('span', { className: 'pill info', text: active.badge }),
      el('span', { className: 'caption-text', text: active.caption }),
      el('button', {
        type: 'button',
        className: 'link-btn',
        text: 'Ver código real →',
        onClick: () => store.openDrawer(active.originId),
      }),
    ]),
    el('div', { className: 'btn-row' }, [
      el('button', {
        type: 'button',
        className: 'btn',
        disabled: stepIdx === 0,
        text: '← Anterior',
        onClick: () => store.setStartupStep(stepIdx - 1),
      }),
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        disabled: stepIdx === STARTUP_STEPS.length - 1,
        text: 'Siguiente →',
        onClick: () => store.setStartupStep(stepIdx + 1),
      }),
      el('button', {
        type: 'button',
        className: 'btn',
        text: state.isAutoPlaying ? '⏸ Pausa' : '▶ Auto',
        onClick: () => store.toggleAuto(),
      }),
    ]),
  ]);

  const visual = el('div', { className: 'startup-stage' }, [
    el('div', { className: 'boot-row' }, [
      el(
        'button',
        {
          type: 'button',
          className: `station-card ${stepIdx === 0 ? 'active' : 'done'}`,
          onClick: () => store.openDrawer('boot-main'),
        },
        [
          el('span', { className: 'station-tag', text: 'Java 17' }),
          el('strong', { text: 'InventarioApplication' }),
          el('span', { className: 'station-sub', text: '@SpringBootApplication' }),
        ],
      ),
      el('span', { className: `pipe-arrow ${stepIdx >= 1 ? 'lit' : ''}`, text: '→', onClick: () => store.openDrawer('boot-props') }),
      el(
        'button',
        {
          type: 'button',
          className: `station-card ${stepIdx === 1 ? 'active' : stepIdx > 1 ? 'done' : 'idle'}`,
          onClick: () => store.openDrawer('boot-props'),
        },
        [
          el('span', { className: 'station-tag', text: 'Config' }),
          el('strong', { text: 'application.properties' }),
          el('span', { className: 'station-sub', text: ':8081 · PostgreSQL' }),
        ],
      ),
      el('span', { className: `pipe-arrow ${stepIdx >= 2 ? 'lit' : ''}`, text: '→', onClick: () => store.openDrawer('boot-flyway-v1') }),
      el(
        'button',
        {
          type: 'button',
          className: `station-card ${stepIdx === 2 ? 'active' : stepIdx > 2 ? 'done' : 'idle'}`,
          onClick: () => store.openDrawer('boot-flyway-v1'),
        },
        [
          el('span', { className: 'station-tag', text: 'Flyway' }),
          el('strong', { text: 'V1 + V2 (.sql)' }),
          el('span', { className: 'station-sub', text: 'Crea tablas + 10 filas' }),
        ],
      ),
      el('span', { className: `pipe-arrow ${stepIdx >= 3 ? 'lit' : ''}`, text: '→', onClick: () => store.openDrawer('boot-beans') }),
      el(
        'button',
        {
          type: 'button',
          className: `station-card ${stepIdx === 3 ? 'active' : 'idle'}`,
          onClick: () => store.openDrawer('boot-beans'),
        },
        [
          el('span', { className: 'station-tag', text: 'Spring IoC' }),
          el('strong', { text: 'Beans conectados' }),
          el('span', { className: 'station-sub', text: 'Listo para HTTP :8081' }),
        ],
      ),
    ]),
    renderTablesPreview(stepIdx, store),
    renderBeansWiring(stepIdx >= 3, store),
  ]);

  container.append(stepper, controls, visual);
}
