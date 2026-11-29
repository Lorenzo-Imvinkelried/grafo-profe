/**
 * Punto de entrada del Visualizador Cero Magia (3 pestañas limpias + Cajón de Origen).
 */

import { createAppState } from './state/appState.js';
import { renderMocksTab } from './ui/mocksTab.js';
import { mountOriginDrawer } from './ui/originDrawer.js';
import { createRequestTabView } from './ui/requestTab.js';
import { renderStartupTab } from './ui/startupTab.js';
import { mountTopNav } from './ui/topNav.js';

function bindKeyboard(store) {
  window.addEventListener('keydown', (ev) => {
    const tag = ev.target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    const st = store.getState();
    if (ev.key === 'Escape' && st.drawer.open) {
      store.closeDrawer();
      return;
    }
    if (st.drawer.open) return;

    if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      if (st.activeTab === 'startup') store.setStartupStep(st.startupStep + 1);
      else if (st.activeTab === 'request') store.nextJourneyStep();
      else if (st.activeTab === 'mocks') store.setMockStep(st.mockStep + 1);
    } else if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      if (st.activeTab === 'startup') store.setStartupStep(st.startupStep - 1);
      else if (st.activeTab === 'request') store.prevJourneyStep();
      else if (st.activeTab === 'mocks') store.setMockStep(st.mockStep - 1);
    }
  });
}

function bootstrap() {
  const store = createAppState();
  const navEl = document.getElementById('top-nav');
  const stageEl = document.getElementById('stage');
  const drawerEl = document.getElementById('origin-drawer');
  const renderRequestTab = createRequestTabView(store);

  mountTopNav(navEl, store);
  mountOriginDrawer(drawerEl, store);

  function renderStage(state) {
    if (state.activeTab === 'startup') renderStartupTab(stageEl, store, state);
    else if (state.activeTab === 'request') renderRequestTab(stageEl, state);
    else renderMocksTab(stageEl, store, state);
  }

  store.subscribe(renderStage);
  bindKeyboard(store);
  renderStage(store.getState());
}

bootstrap();
