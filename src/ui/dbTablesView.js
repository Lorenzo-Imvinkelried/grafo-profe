/**
 * Tablas reales de PostgreSQL (productos y reservas).
 * En Pestaña 0 son vista previa; en Pestaña 1 permiten editar stock/nombre,
 * agregar productos y crear/alternar/borrar reservas en vivo para probar las 5 APIs.
 */

import { TABLES_SCHEMA } from '../data/projectTrace.js';
import { el } from '../utils/dom.js';

export function renderLiveDbTables({
  productos,
  reservas,
  store,
  editable = false,
  highlightProductId = null,
  highlightReservaId = null,
  productosBadge = 'Editable en vivo',
  productosFooter = null,
  reservasEmptyText = 'Sin reservas aún — enviá un POST o tocá "+ Fila"',
  reservasFooter = null,
  reservasOriginId = 'req-entity',
}) {
  const prodHead = el('div', { className: 'db-card-head' }, [
    el('button', {
      type: 'button',
      className: 'table-title-btn',
      text: 'Tabla PostgreSQL: productos (ver SQL)',
      onClick: () => store.openDrawer('boot-flyway-v2'),
    }),
    el('div', { className: 'btn-row' }, [
      el('span', { className: 'pill ok', text: productosBadge }),
      editable
        ? el('button', {
            type: 'button',
            className: 'mini-action',
            text: '+ Producto',
            onClick: () => store.addProduct(`Producto #${productos.length + 1}`, 10),
          })
        : null,
    ]),
  ]);

  const prodRows = productos.map((p) =>
    el('tr', { className: p.id === highlightProductId ? 'row-flash' : '' }, [
      el('td', { text: String(p.id) }),
      editable
        ? el('td', {}, [
            el('input', {
              type: 'text',
              className: 'cell-input cell-name',
              value: p.nombre,
              'aria-label': `Nombre producto ${p.id}`,
              onChange: (ev) => store.updateProduct(p.id, { nombre: ev.target.value }),
            }),
          ])
        : el('td', { text: p.nombre }),
      editable
        ? el('td', {}, [
            el('input', {
              type: 'number',
              min: '0',
              className: 'cell-input cell-num',
              value: String(p.cantidad_disponible),
              'aria-label': `Stock producto ${p.id}`,
              onChange: (ev) => store.updateProduct(p.id, { cantidad_disponible: ev.target.value }),
            }),
          ])
        : el('td', { text: String(p.cantidad_disponible) }),
    ]),
  );

  const resHead = el('div', { className: 'db-card-head' }, [
    el('button', {
      type: 'button',
      className: 'table-title-btn',
      text: 'Tabla PostgreSQL: reservas (ver entidad)',
      onClick: () => store.openDrawer(reservasOriginId),
    }),
    el('div', { className: 'btn-row' }, [
      el('span', { className: 'pill info', text: `${reservas.length} fila(s)` }),
      editable
        ? el('button', {
            type: 'button',
            className: 'mini-action',
            text: '+ Fila',
            title: 'Agrega una reserva ACTIVA manual para probar DELETE al instante',
            onClick: () => store.addManualReserva(productos[0]?.id || 1, 10, 2),
          })
        : null,
    ]),
  ]);

  const resCols = editable
    ? [...TABLES_SCHEMA.reservas.map((c) => c.name), '']
    : TABLES_SCHEMA.reservas.map((c) => c.name);

  const resRows =
    reservas.length > 0
      ? reservas.map((r) =>
          el('tr', { className: r.id === highlightReservaId ? 'row-flash' : '' }, [
            el('td', { text: String(r.id) }),
            el('td', { text: String(r.producto_id) }),
            el('td', { text: String(r.pedido_id) }),
            el('td', { text: String(r.cantidad) }),
            editable
              ? el('td', {}, [
                  el('button', {
                    type: 'button',
                    className: `state-toggle ${r.estado === 'ACTIVA' ? 'act' : 'lib'}`,
                    title: 'Clic para alternar ACTIVA / LIBERADA',
                    text: r.estado,
                    onClick: () => store.toggleReservaEstado(r.id),
                  }),
                ])
              : el('td', { text: r.estado }),
            editable
              ? el('td', {}, [
                  el('button', {
                    type: 'button',
                    className: 'row-del',
                    title: 'Quitar fila de la tabla',
                    text: '✕',
                    onClick: () => store.deleteReservaRow(r.id),
                  }),
                ])
              : null,
          ]),
        )
      : [el('tr', {}, [el('td', { colSpan: String(resCols.length), className: 'empty-cell', text: reservasEmptyText })])];

  return el('div', { className: 'tables-grid' }, [
    el('div', { className: 'db-card' }, [
      prodHead,
      el('div', { className: 'table-scroll' }, [
        el('table', { className: 'mini-table' }, [
          el('thead', {}, [el('tr', {}, TABLES_SCHEMA.productos.map((c) => el('th', { text: c.name })))]),
          el('tbody', {}, prodRows),
        ]),
      ]),
      productosFooter ? el('div', { className: 'table-more', text: productosFooter }) : null,
    ]),
    el('div', { className: 'db-card' }, [
      resHead,
      el('div', { className: 'table-scroll' }, [
        el('table', { className: 'mini-table' }, [
          el('thead', {}, [el('tr', {}, resCols.map((c) => el('th', { text: c })))]),
          el('tbody', {}, resRows),
        ]),
      ]),
      reservasFooter ? el('div', { className: 'table-more', text: reservasFooter }) : null,
    ]),
  ]);
}
