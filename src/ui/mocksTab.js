/**
 * Pestaña 2 — "Cómo funciona un Test con Mocks" (InventarioServicioTest.java).
 * Muestra dónde Mockito reemplaza los repositorios reales y corta el viaje antes de PostgreSQL.
 */

import { MOCK_CASES } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';

export function renderMocksTab(container, store, state) {
  clear(container);
  const mc = MOCK_CASES[state.mockCaseId];
  const stepIdx = state.mockStep;
  const active = mc.steps[stepIdx];

  const caseSwitch = el('div', { className: 'step-strip' }, [
    ...Object.values(MOCK_CASES).map((c) =>
      el('button', {
        type: 'button',
        className: `step-pill ${c.id === mc.id ? 'active' : ''}`,
        text: c.label,
        onClick: () => store.setMockCase(c.id),
      }),
    ),
    el('button', {
      type: 'button',
      className: 'h2-badge',
      text: '¿Dónde entra H2 en este repo? → ReservaRepositorioTest (@DataJpaTest)',
      onClick: () => store.openDrawer('h2-truth'),
    }),
  ]);

  const controls = el('div', { className: 'scene-controls' }, [
    el('div', { className: 'caption-box' }, [
      el('span', { className: 'pill info', text: active.badge }),
      el('span', { className: 'caption-text', text: active.text }),
      el('button', {
        type: 'button',
        className: 'link-btn',
        text: 'Ver test real →',
        onClick: () => store.openDrawer(active.originId),
      }),
    ]),
    el('div', { className: 'btn-row' }, [
      el('button', {
        type: 'button',
        className: 'btn',
        disabled: stepIdx === 0,
        text: '← Anterior',
        onClick: () => store.setMockStep(stepIdx - 1),
      }),
      el('button', {
        type: 'button',
        className: 'btn btn-primary',
        disabled: stepIdx === mc.steps.length - 1,
        text: 'Siguiente →',
        onClick: () => store.setMockStep(stepIdx + 1),
      }),
      el('button', {
        type: 'button',
        className: 'btn',
        text: state.isAutoPlaying ? '⏸ Pausa' : '▶ Auto',
        onClick: () => store.toggleAuto(),
      }),
    ]),
  ]);

  const pipeline = el('div', { className: 'pipe-track' }, [
    el('button', {
      type: 'button',
      className: `pipe-station tone-sky ${active.station === 'junit' ? 'active' : ''}`,
      onClick: () => store.openDrawer(mc.originId),
    }, [
      el('span', { className: 'station-tag', text: 'JUnit 5' }),
      el('strong', { text: 'InventarioServicioTest' }),
      el('span', { className: 'station-sub', text: 'Sin levantar Spring' }),
    ]),
    el('span', { className: 'pipe-arrow lit', text: '→' }),
    el('button', {
      type: 'button',
      className: `pipe-station tone-violet ${active.station === 'service' ? 'active' : ''}`,
      onClick: () => store.openDrawer('req-service'),
    }, [
      el('span', { className: 'station-tag', text: 'REAL (@InjectMocks)' }),
      el('strong', { text: 'InventarioServicio' }),
      el('span', { className: 'station-sub', text: 'Lógica real de negocio' }),
    ]),
    el('span', { className: 'pipe-arrow lit', text: '→' }),
    el('button', {
      type: 'button',
      className: `pipe-station tone-pink mock-wall ${active.station === 'mock' ? 'active' : ''}`,
      onClick: () => store.openDrawer(mc.originId),
    }, [
      el('span', { className: 'station-tag', text: 'MOCKITO · CORTE ✂️' }),
      el('strong', { text: '@Mock Repositorios' }),
      el('span', { className: 'station-sub', text: 'Responde en RAM y graba verify()' }),
    ]),
    el('span', { className: 'pipe-cut', text: '✕ bloqueado' }),
    el('button', {
      type: 'button',
      className: 'pipe-station bypassed',
      onClick: () => store.openDrawer('boot-props'),
    }, [
      el('span', { className: 'station-tag', text: 'NO SE TOCA' }),
      el('strong', { text: 'PostgreSQL' }),
      el('span', { className: 'station-sub', text: '0 consultas SQL reales' }),
    ]),
  ]);

  const checks = el('div', { className: 'db-card clickable', onClick: () => store.openDrawer(mc.originId) }, [
    el('div', { className: 'db-card-head' }, [
      el('strong', { text: `Método real: ${mc.testMethod}` }),
      el('span', { className: `pill ${stepIdx === mc.steps.length - 1 ? 'ok' : 'muted'}`, text: stepIdx === mc.steps.length - 1 ? 'PASS ✓' : 'En curso' }),
    ]),
    el(
      'div',
      { className: 'assert-list' },
      mc.assertions.map((a) =>
        el('div', { className: `assert-item ${stepIdx === mc.steps.length - 1 ? 'done' : ''}` }, [
          el('span', { text: stepIdx === mc.steps.length - 1 ? '✓' : '○' }),
          el('code', { text: a }),
        ]),
      ),
    ),
  ]);

  container.append(caseSwitch, controls, pipeline, checks);
}
