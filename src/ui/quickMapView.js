/**
 * Resumen rápido clickable (Ida y Vuelta) en el panel izquierdo de Pestaña 1:
 * muestra la cadena HTTP -> DTO / @PathVariable -> Entity -> BD -> ResponseDTO -> JSON
 * y al hacer clic abre el Cajón de Origen con "Por qué es esto y no otra cosa".
 */

import { ENDPOINT_QUICK_MAPS } from '../data/endpointMaps.js';
import { clear, el } from '../utils/dom.js';

function buildChain(items, activeStation, store, direction) {
  const nodes = [];
  items.forEach((item, idx) => {
    const isLit = activeStation === item.station;
    nodes.push(
      el(
        'button',
        {
          type: 'button',
          className: `qm-item ${direction} ${isLit ? 'active' : ''}`,
          title: 'Clic para ver código y el porqué',
          onClick: () => store.openDrawer(item.originId, null, item.whyThis),
        },
        [
          el('strong', { className: 'qm-label', text: item.label }),
          el('span', { className: 'qm-file', text: item.file }),
        ],
      ),
    );
    if (idx < items.length - 1) {
      nodes.push(el('span', { className: 'qm-arrow', text: '→' }));
    }
  });
  return nodes;
}

export function renderQuickMap(slot, store, state) {
  clear(slot);
  const map = ENDPOINT_QUICK_MAPS[state.endpointId];
  if (!map) return;

  const activeStep = state.journey ? state.journey.steps[state.journeyIndex] : null;
  const activeStation = activeStep?.station || null;

  slot.append(
    el('div', { className: 'quick-map-card' }, [
      el('div', { className: 'json-head' }, [
        el('span', { text: 'Resumen rápido (clic = por qué)' }),
        el('span', { className: 'qm-hint', text: 'Ida y Vuelta' }),
      ]),
      el('div', { className: 'qm-section' }, [
        el('div', { className: 'qm-dir ida', text: 'IDA →' }),
        el('div', { className: 'qm-chain' }, buildChain(map.ida, activeStation, store, 'ida')),
      ]),
      el('div', { className: 'qm-section' }, [
        el('div', { className: 'qm-dir vuelta', text: '← VUELTA' }),
        el('div', { className: 'qm-chain' }, buildChain(map.vuelta, activeStation, store, 'vuelta')),
      ]),
    ]),
  );
}
