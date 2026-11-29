/**
 * Selector de endpoints con indicador explícito de quién/qué consume cada URL
 * y tarjeta de detalle clickable al Cajón de Origen (cliente real vs Swagger UI).
 */

import { ENDPOINTS } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';

function consumerIcon(kind) {
  if (kind === 'service') return '⚡';
  if (kind === 'frontend') return '🖥';
  return '🧪';
}

export function renderEndpointPicker(slot, store, state) {
  clear(slot);

  const buttons = ENDPOINTS.map((ep) => {
    const consumer = ep.consumer;
    const isActive = state.endpointId === ep.id;
    return el(
      'button',
      {
        type: 'button',
        className: `ep-btn ${isActive ? 'active' : ''}`,
        onClick: () => store.setEndpoint(ep.id),
      },
      [
        el('div', { className: 'ep-top' }, [
          el('span', { className: `verb verb-${ep.method}`, text: ep.method }),
          el('span', { className: 'ep-path', text: ep.path.replace('/api/inventario', '') }),
        ]),
        consumer
          ? el('div', { className: `ep-consumer kind-${consumer.kind}` }, [
              el('span', { className: 'ep-consumer-prefix', text: `${consumerIcon(consumer.kind)} Consume:` }),
              el('span', { className: 'ep-consumer-badge', text: consumer.badge }),
            ])
          : null,
      ],
    );
  });

  const currentEp = ENDPOINTS.find((e) => e.id === state.endpointId) || ENDPOINTS[2];
  const c = currentEp.consumer;
  const consumerCard = c
    ? el(
        'button',
        {
          type: 'button',
          className: `consumer-card kind-${c.kind}`,
          onClick: () => store.openDrawer(currentEp.stationOrigins.client),
        },
        [
          el('div', { className: 'consumer-card-head' }, [
            el('span', {
              className: 'consumer-card-tag',
              text: `${consumerIcon(c.kind)} QUIÉN CONSUME ESTA URL`,
            }),
            el('span', { className: 'consumer-card-link', text: 'Ver código →' }),
          ]),
          el('div', { className: 'consumer-card-text', text: c.detail }),
        ],
      )
    : null;

  slot.append(el('div', { className: 'ep-list' }, buttons), consumerCard);
}
