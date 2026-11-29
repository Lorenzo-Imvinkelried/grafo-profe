/**
 * Barra superior limpia: título del repo real + las 3 pestañas cortas.
 */

import { PROJECT_META } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';

const TABS = [
  { id: 'startup', label: '0. Cómo arranca todo' },
  { id: 'request', label: '1. Viaje de una petición' },
  { id: 'mocks', label: '2. Test con Mocks' },
];

export function mountTopNav(container, store) {
  function render(state) {
    clear(container);

    const brand = el('div', { className: 'nav-brand' }, [
      el('span', { className: 'nav-dot' }),
      el('strong', { text: PROJECT_META.name }),
      el('span', { className: 'nav-meta', text: PROJECT_META.language }),
    ]);

    const tabs = el(
      'nav',
      { className: 'nav-tabs', role: 'tablist', 'aria-label': 'Escenas' },
      TABS.map((t) =>
        el('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(state.activeTab === t.id),
          className: `nav-tab ${state.activeTab === t.id ? 'active' : ''}`,
          text: t.label,
          onClick: () => store.setTab(t.id),
        }),
      ),
    );

    const hint = el('button', {
      type: 'button',
      className: 'nav-hint',
      text: 'Ver build.gradle · Clic en cualquier bloque abre su código real',
      onClick: () => store.openDrawer('boot-gradle'),
    });

    container.append(brand, tabs, hint);
  }

  store.subscribe(render);
  render(store.getState());
}
