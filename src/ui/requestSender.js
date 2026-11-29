/**
 * Panel izquierdo de Pestaña 1: selector de los 5 endpoints reales de InventarioControlador,
 * entradas editables según la API elegida y vista previa HTTP/JSON en vivo.
 */

import { ENDPOINTS, PROJECT_META, REQUEST_FIELDS } from '../data/projectTrace.js';
import { clear, el } from '../utils/dom.js';
import { renderQuickMap } from './quickMapView.js';

function renderPreview(slot, store, state) {
  clear(slot);
  const { endpointId, form } = state;

  if (endpointId === 'post-reserva') {
    const rows = REQUEST_FIELDS.map((f, idx) => {
      const val = Number(form[f.key]) || 0;
      const comma = idx < REQUEST_FIELDS.length - 1 ? ',' : '';
      return el('div', { className: 'json-row' }, [
        el('span', {}, [
          el('span', { className: 'tok-key', text: `  "${f.key}"` }),
          ': ',
          el('span', { className: 'tok-num', text: `${val}${comma}` }),
        ]),
        el('button', {
          type: 'button',
          className: 'dto-chip',
          text: `📌 ${f.ref}`,
          onClick: () => store.openDrawer(f.originId),
        }),
      ]);
    });
    slot.append(
      el('div', { className: 'json-card' }, [
        el('div', { className: 'json-head' }, [
          el('span', { text: 'JSON en vivo (POST body)' }),
          el('button', { type: 'button', className: 'link-btn', text: '📌 Ver DTO →', onClick: () => store.openDrawer('req-dto-field') }),
        ]),
        el('div', { className: 'json-body' }, [el('div', { text: '{' }), ...rows, el('div', { text: '}' })]),
      ]),
    );
    return;
  }

  let url = '/api/inventario/productos';
  let method = 'GET';
  let originId = 'api-get-list-ctrl';
  let chipText = 'Sin body ni parámetros';

  if (endpointId === 'get-disp') {
    url = `/api/inventario/productos/${form.consultaProductoId || 0}/disponibilidad`;
    originId = 'api-get-disp-ctrl';
    chipText = '📌 @PathVariable("id") · InventarioControlador.java:66';
  } else if (endpointId === 'delete-one') {
    method = 'DELETE';
    url = `/api/inventario/reservas/${form.reservaId || 0}`;
    originId = 'api-del-one-ctrl';
    chipText = '📌 @PathVariable("id") · InventarioControlador.java:90';
  } else if (endpointId === 'delete-pedido') {
    method = 'DELETE';
    url = `/api/inventario/pedidos/${form.deletePedidoId || 0}/reservas`;
    originId = 'api-del-ped-ctrl';
    chipText = '📌 @PathVariable("pedidoId") · InventarioControlador.java:100';
  }

  slot.append(
    el('div', { className: 'json-card' }, [
      el('div', { className: 'json-head' }, [
        el('span', { text: 'Petición HTTP en vivo' }),
        el('button', { type: 'button', className: 'link-btn', text: 'Ver endpoint →', onClick: () => store.openDrawer(originId) }),
      ]),
      el('div', { className: 'json-body' }, [
        el('div', {}, [el('span', { className: 'tok-kw', text: `${method} ` }), el('span', { className: 'tok-type', text: url })]),
        el('div', { className: 'tok-cmt', text: 'Host: localhost:8081 (sin body JSON)' }),
        el('button', { type: 'button', className: 'dto-chip', text: chipText, onClick: () => store.openDrawer(originId) }),
      ]),
    ]),
  );
}

function buildInputsForEndpoint(endpointId, state, store) {
  if (endpointId === 'get-list') {
    return [
      el('div', { className: 'mini-caption', text: 'Este GET no necesita parámetros: devuelve todos los productos actuales de la tabla PostgreSQL.' }),
    ];
  }

  if (endpointId === 'get-disp') {
    return [
      el('label', { className: 'field-label' }, [
        'PathVariable {id} (ej. 1..10 o 999 → 404)',
        el('input', {
          type: 'number',
          className: 'field-input',
          value: String(state.form.consultaProductoId),
          onInput: (ev) => store.updateFormField('consultaProductoId', ev.target.value),
        }),
      ]),
    ];
  }

  if (endpointId === 'delete-one') {
    const chips = state.db.reservas.slice(0, 5).map((r) =>
      el('button', {
        type: 'button',
        className: 'dto-chip',
        text: `#${r.id} (${r.estado})`,
        onClick: () => {
          store.updateFormField('reservaId', r.id);
          const input = document.getElementById('inp-reserva-id');
          if (input) input.value = String(r.id);
        },
      }),
    );
    return [
      el('label', { className: 'field-label' }, [
        'PathVariable {id} de reserva (si no existe → 404)',
        el('input', {
          id: 'inp-reserva-id',
          type: 'number',
          className: 'field-input',
          value: String(state.form.reservaId),
          onInput: (ev) => store.updateFormField('reservaId', ev.target.value),
        }),
      ]),
      chips.length > 0 ? el('div', { className: 'btn-row' }, chips) : el('div', { className: 'mini-caption', text: 'Tip: creá una reserva con POST o "+ Fila" en la tabla.' }),
    ];
  }

  if (endpointId === 'delete-pedido') {
    return [
      el('label', { className: 'field-label' }, [
        'PathVariable {pedidoId} (libera todas sus ACTIVAS)',
        el('input', {
          type: 'number',
          className: 'field-input',
          value: String(state.form.deletePedidoId),
          onInput: (ev) => store.updateFormField('deletePedidoId', ev.target.value),
        }),
      ]),
    ];
  }

  // post-reserva
  const select = el(
    'select',
    {
      id: 'sel-prod-quick',
      className: 'field-input',
      onChange: (ev) => {
        store.updateFormField('productoId', Number(ev.target.value));
        const num = document.getElementById('inp-prod-id');
        if (num) num.value = ev.target.value;
      },
    },
    [
      ...state.db.productos.map((p) => el('option', { value: String(p.id), text: `#${p.id} ${p.nombre} (stock: ${p.cantidad_disponible})` })),
      el('option', { value: '999', text: '#999 Inexistente (prueba 404)' }),
    ],
  );
  select.value = String(state.form.productoId);

  return [
    el('label', { className: 'field-label' }, ['Elegir producto rápido', select]),
    el('div', { className: 'form-three' }, [
      el('label', { className: 'field-label' }, [
        'productoId',
        el('input', {
          id: 'inp-prod-id', type: 'number', className: 'field-input', value: String(state.form.productoId),
          onInput: (ev) => store.updateFormField('productoId', ev.target.value),
        }),
      ]),
      el('label', { className: 'field-label' }, [
        'pedidoId',
        el('input', {
          type: 'number', min: '1', className: 'field-input', value: String(state.form.pedidoId),
          onInput: (ev) => store.updateFormField('pedidoId', ev.target.value),
        }),
      ]),
      el('label', { className: 'field-label' }, [
        'cantidad',
        el('input', {
          type: 'number', min: '1', className: 'field-input', value: String(state.form.cantidad),
          onInput: (ev) => store.updateFormField('cantidad', ev.target.value),
        }),
      ]),
    ]),
  ];
}

export function createRequestSender(store) {
  let root = null;
  let pickerSlot = null;
  let formSlot = null;
  let previewSlot = null;
  let quickMapSlot = null;
  let lastEndpoint = null;
  let lastProdCount = -1;
  let lastResCount = -1;

  function renderPicker(state) {
    clear(pickerSlot);
    pickerSlot.append(
      ...ENDPOINTS.map((ep) =>
        el('button', {
          type: 'button',
          className: `ep-btn ${state.endpointId === ep.id ? 'active' : ''}`,
          onClick: () => store.setEndpoint(ep.id),
        }, [
          el('span', { className: `verb verb-${ep.method}`, text: ep.method }),
          el('span', { className: 'ep-path', text: ep.path.replace('/api/inventario', '') }),
        ]),
      ),
    );
  }

  function renderForm(state) {
    clear(formSlot);
    const ep = ENDPOINTS.find((e) => e.id === state.endpointId) || ENDPOINTS[2];
    formSlot.append(
      ...buildInputsForEndpoint(state.endpointId, state, store),
      el('div', { className: 'btn-row' }, [
        el('button', { type: 'button', className: 'btn btn-primary grow', text: `Enviar ${ep.method} →`, onClick: () => store.sendRequest() }),
        el('button', { type: 'button', className: 'btn', text: 'Reset BD', onClick: () => store.resetDatabase() }),
      ]),
    );
  }

  return function render(container, state) {
    if (!root || !container.contains(root)) {
      pickerSlot = el('div', { className: 'ep-list' });
      formSlot = el('div', { className: 'form-card' });
      previewSlot = el('div', {});
      quickMapSlot = el('div', {});
      const currentEp = ENDPOINTS.find((e) => e.id === state.endpointId) || ENDPOINTS[2];
      root = el('aside', { className: 'sender-panel' }, [
        el('button', {
          type: 'button',
          className: 'truth-banner',
          onClick: () => {
            const ep = ENDPOINTS.find((e) => e.id === store.getState().endpointId) || currentEp;
            store.openDrawer(ep.stationOrigins.client);
          },
        }, [
          el('strong', { text: '5 Endpoints reales · InventarioControlador (:8081)' }),
          el('span', { text: PROJECT_META.backendNotice }),
        ]),
        pickerSlot,
        formSlot,
        previewSlot,
        quickMapSlot,
      ]);
      container.append(root);
      lastEndpoint = null;
    }

    renderPicker(state);
    const needsFormRebuild =
      lastEndpoint !== state.endpointId ||
      lastProdCount !== state.db.productos.length ||
      lastResCount !== state.db.reservas.length;

    if (needsFormRebuild) {
      renderForm(state);
      lastEndpoint = state.endpointId;
      lastProdCount = state.db.productos.length;
      lastResCount = state.db.reservas.length;
    } else if (state.endpointId === 'post-reserva') {
      const sel = formSlot.querySelector('#sel-prod-quick');
      if (sel) {
        state.db.productos.forEach((p, idx) => {
          if (sel.options[idx]) sel.options[idx].textContent = `#${p.id} ${p.nombre} (stock: ${p.cantidad_disponible})`;
        });
      }
    }
    renderPreview(previewSlot, store, state);
    renderQuickMap(quickMapSlot, store, state);
  };
}
