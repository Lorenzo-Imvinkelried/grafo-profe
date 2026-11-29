/**
 * El Cajón de Origen (oculto por defecto, deslizable al hacer clic).
 * Distingue explícitamente "▶ SE EJECUTA EN ESTE PASO" vs "📌 VIENE DE ACÁ (DEFINICIÓN)"
 * vs "⚙️ AUTOMÁTICO DEL FRAMEWORK", con pestañas para archivos relacionados.
 */

import { ORIGINS, SNIPPETS } from '../data/origins.js';
import { clear, el } from '../utils/dom.js';
import { highlightCode } from '../utils/syntaxHighlight.js';

const ROLE_META = {
  EXECUTES: { label: '▶ SE EJECUTA EN ESTE PASO', tone: 'ok' },
  SOURCE: { label: '📌 VIENE DE ACÁ (DEFINICIÓN)', tone: 'info' },
  FRAMEWORK: { label: '⚙️ AUTOMÁTICO DEL FRAMEWORK', tone: 'warn' },
};

function renderCodeWithHighlights(snippet, highlightLines) {
  const hiSet = new Set(highlightLines || []);
  return el(
    'div',
    { className: 'drawer-code' },
    snippet.code.split('\n').map((lineText, idx) => {
      const lineNo = snippet.startLine + idx;
      const codeSpan = el('span', { className: 'code-line-text' });
      codeSpan.innerHTML = highlightCode(lineText, snippet.language) || ' ';
      return el('div', { className: `code-line ${hiSet.has(lineNo) ? 'hl' : ''}` }, [
        el('span', { className: 'code-line-num', text: String(lineNo) }),
        codeSpan,
      ]);
    }),
  );
}

export function mountOriginDrawer(backdrop, store) {
  let activeOriginKey = null;
  let activeTabIdx = 0;

  function render(state) {
    clear(backdrop);
    const { open, originId, runtimeIO, whyThis } = state.drawer;
    backdrop.className = `drawer-backdrop ${open ? '' : 'hidden'}`;
    if (!open || !originId) return;

    const origin = ORIGINS[originId];
    if (!origin) return;

    if (activeOriginKey !== originId) {
      activeOriginKey = originId;
      activeTabIdx = 0;
    }

    const tabs = [
      {
        label: SNIPPETS[origin.snippetKey]?.filePath.split('/').pop() || 'Archivo',
        role: origin.role || 'EXECUTES',
        snippetKey: origin.snippetKey,
        highlightLines: origin.highlightLines,
      },
      ...(origin.related || []),
    ];

    const currentTab = tabs[activeTabIdx] || tabs[0];
    const snippet = SNIPPETS[currentTab.snippetKey];
    if (!snippet) return;

    const rMeta = ROLE_META[currentTab.role] || ROLE_META.EXECUTES;
    const inputText = runtimeIO?.input ?? origin.input;
    const outputText = runtimeIO?.output ?? origin.output;

    const fileTabsEl =
      tabs.length > 1
        ? el(
            'div',
            { className: 'drawer-file-tabs' },
            tabs.map((t, idx) => {
              const icon = t.role === 'EXECUTES' ? '▶' : t.role === 'FRAMEWORK' ? '⚙️' : '📌';
              return el('button', {
                type: 'button',
                className: `file-tab ${idx === activeTabIdx ? 'active' : ''}`,
                text: `${icon} ${t.label}`,
                onClick: () => {
                  activeTabIdx = idx;
                  render(store.getState());
                },
              });
            }),
          )
        : null;

    const panel = el('aside', { className: 'drawer-panel', role: 'dialog', 'aria-modal': 'true' }, [
      el('div', { className: 'drawer-head' }, [
        el('div', {}, [
          el('div', { className: 'drawer-eyebrow', text: '¿QUIÉN HIZO ESTO?' }),
          el('h2', { className: 'drawer-title', text: origin.title }),
        ]),
        el('button', { type: 'button', className: 'btn', text: 'Cerrar ✕', onClick: () => store.closeDrawer() }),
      ]),
      el('div', { className: 'drawer-body' }, [
        whyThis
          ? el('section', { className: 'drawer-section' }, [
              el('span', { className: 'drawer-label', text: '💡 ¿Por qué es esto y no otra cosa?' }),
              el('div', { className: 'why-box', text: whyThis }),
            ])
          : null,
        el('section', { className: 'drawer-section' }, [
          el('div', { className: 'drawer-section-head' }, [
            el('span', { className: `pill ${rMeta.tone}`, text: rMeta.label }),
            el('span', { className: 'file-tag', text: snippet.filePath }),
          ]),
          fileTabsEl,
          renderCodeWithHighlights(snippet, currentTab.highlightLines),
        ]),
        el('section', { className: 'drawer-section' }, [
          el('div', { className: 'drawer-section-head' }, [
            el('span', { className: 'drawer-label', text: '2 · ¿Quién lo creó / disparó?' }),
            el('span', {
              className: `pill ${origin.triggerKind === 'FRAMEWORK' ? 'warn' : 'ok'}`,
              text: origin.triggerKind === 'FRAMEWORK' ? 'Automático del Framework' : 'Tu código en el repo',
            }),
          ]),
          el('div', { className: 'trigger-box' }, [
            el('strong', { text: origin.triggerTitle }),
            el('p', { text: origin.triggerText }),
          ]),
        ]),
        el('section', { className: 'drawer-section' }, [
          el('span', { className: 'drawer-label', text: '3 · Entrada y salida exacta' }),
          el('div', { className: 'io-grid' }, [
            el('div', { className: 'io-box' }, [
              el('div', { className: 'io-key', text: 'Entrada' }),
              el('pre', { className: 'io-val', text: inputText }),
            ]),
            el('div', { className: 'io-box' }, [
              el('div', { className: 'io-key', text: 'Salida' }),
              el('pre', { className: 'io-val', text: outputText }),
            ]),
          ]),
        ]),
      ]),
    ]);

    backdrop.onclick = (ev) => {
      if (ev.target === backdrop) store.closeDrawer();
    };
    backdrop.append(panel);
  }

  store.subscribe(render);
  render(store.getState());
}
