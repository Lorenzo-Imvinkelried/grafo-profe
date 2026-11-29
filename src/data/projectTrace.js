/**
 * Modelo de datos simple y desacoplado de las 3 pestañas del visualizador.
 * Todo valor, columna, fila semilla y paso proviene 100% de servicio-inventario.
 */

import { buildDeleteOneJourney, buildDeletePedidoJourney } from './journeysDelete.js';
import { buildGetDispJourney, buildGetListJourney } from './journeysRead.js';
import { buildRequestJourney } from './requestJourney.js';

export { buildRequestJourney };

export const ENDPOINTS = [
  {
    id: 'get-list', method: 'GET', path: '/api/inventario/productos', label: 'Listar productos',
    consumer: {
      kind: 'manual',
      badge: 'Solo Swagger UI / Postman',
      stationSub: 'Swagger UI / Postman / MockMvc',
      detail: 'Ningún microservicio la consume por código en el repo. Se invoca manualmente vía Swagger UI (:8081/swagger-ui.html), Postman o MockMvc (InventarioControladorTest.java:49).',
    },
    stationOrigins: { client: 'api-swagger-sender', controller: 'api-get-list-ctrl', service: 'api-get-list-svc', repository: 'req-repo-prod', database: 'boot-flyway-v2', mapper: 'api-prod-mapper', error: 'req-handler-404' },
  },
  {
    id: 'get-disp', method: 'GET', path: '/api/inventario/productos/{id}/disponibilidad', label: 'Consultar stock',
    consumer: {
      kind: 'manual',
      badge: 'Solo Swagger UI / Postman',
      stationSub: 'Swagger UI / Postman / MockMvc',
      detail: 'Ningún microservicio la consume por código en el repo. Se invoca manualmente vía Swagger UI (:8081/swagger-ui.html), Postman o MockMvc (InventarioControladorTest.java:62).',
    },
    stationOrigins: { client: 'api-swagger-sender', controller: 'api-get-disp-ctrl', service: 'api-get-disp-svc', repository: 'req-repo-prod', database: 'boot-flyway-v2', mapper: 'api-prod-mapper', error: 'req-handler-404' },
  },
  {
    id: 'post-reserva', method: 'POST', path: '/api/inventario/reservas', label: 'Crear reserva',
    consumer: {
      kind: 'service',
      badge: 'servicio-pedidos (InventarioClient)',
      stationSub: 'servicio-pedidos · InventarioClient',
      detail: 'Consumida por servicio-pedidos (:8082) vía InventarioClient.reservarItem() al crear un pedido (PedidoServicioImpl.java:67). También usable desde Swagger UI / MockMvc.',
    },
    stationOrigins: { client: 'req-sender', controller: 'req-controller-in', service: 'req-service-enter', repository: 'req-repo', database: 'req-db-commit', mapper: 'req-mapper', error: 'req-handler-409' },
  },
  {
    id: 'delete-one', method: 'DELETE', path: '/api/inventario/reservas/{id}', label: 'Liberar 1 reserva',
    consumer: {
      kind: 'manual',
      badge: 'Solo Swagger UI / Postman',
      stationSub: 'Swagger UI / Postman / MockMvc',
      detail: 'Ningún microservicio la consume por código en el repo. Se invoca manualmente vía Swagger UI (:8081/swagger-ui.html), Postman o MockMvc (InventarioControladorTest.java:103).',
    },
    stationOrigins: { client: 'api-swagger-sender', controller: 'api-del-one-ctrl', service: 'api-del-one-svc', repository: 'req-repo-res', database: 'req-entity', mapper: 'req-mapper', error: 'req-handler-404' },
  },
  {
    id: 'delete-pedido', method: 'DELETE', path: '/api/inventario/pedidos/{pedidoId}/reservas', label: 'Liberar por pedido',
    consumer: {
      kind: 'service',
      badge: 'servicio-pedidos (InventarioClient)',
      stationSub: 'servicio-pedidos · InventarioClient',
      detail: 'Consumida por servicio-pedidos (:8082) vía InventarioClient.liberarReservasPorPedido() al cancelar/rollback (PedidoServicioImpl.java:76,168) o expirar por batch (PedidosItemWriter.java:39).',
    },
    stationOrigins: { client: 'api-del-ped-sender', controller: 'api-del-ped-ctrl', service: 'api-del-ped-svc', repository: 'req-repo-res', database: 'req-entity', mapper: 'req-mapper', error: 'req-handler-404' },
  },
];

export function buildEndpointJourney(endpointId, form, db) {
  if (endpointId === 'get-list') return buildGetListJourney(db.productos);
  if (endpointId === 'get-disp') return buildGetDispJourney(form, db.productos);
  if (endpointId === 'delete-one') return buildDeleteOneJourney(form, db.productos, db.reservas);
  if (endpointId === 'delete-pedido') return buildDeletePedidoJourney(form, db.productos, db.reservas);
  return buildRequestJourney(form, db.productos, db.nextReservaId);
}

export const PROJECT_META = {
  name: 'servicio-inventario',
  language: 'Java 17 · Spring Boot 3.3.0',
  port: 8081,
  endpoint: 'POST /api/inventario/reservas',
  runtimeDb: 'PostgreSQL (inventariodb)',
  backendNotice:
    'servicio-inventario EXPONE estas 5 URLs en :8081 (no tiene frontend). Debajo de cada URL ves quién la consume en el repo real: servicio-pedidos o solo Swagger UI / Postman.',
};

export const TABLES_SCHEMA = {
  productos: [
    { name: 'id', type: 'BIGSERIAL PK' },
    { name: 'nombre', type: 'VARCHAR(255)' },
    { name: 'cantidad_disponible', type: 'INT >= 0' },
  ],
  reservas: [
    { name: 'id', type: 'BIGSERIAL PK' },
    { name: 'producto_id', type: 'BIGINT FK' },
    { name: 'pedido_id', type: 'BIGINT' },
    { name: 'cantidad', type: 'INT > 0' },
    { name: 'estado', type: 'VARCHAR(50)' },
  ],
};

export const SEED_PRODUCTS = [
  { id: 1, nombre: 'Notebook Lenovo ThinkPad E14', cantidad_disponible: 15 },
  { id: 2, nombre: 'Monitor Samsung 24" IPS FHD', cantidad_disponible: 25 },
  { id: 3, nombre: 'Teclado Mecánico Redragon Kumara', cantidad_disponible: 40 },
  { id: 4, nombre: 'Mouse Inalámbrico Logitech G305', cantidad_disponible: 50 },
  { id: 5, nombre: 'Auriculares HyperX Cloud Flight', cantidad_disponible: 20 },
  { id: 6, nombre: 'Silla Gamer Ergonomica', cantidad_disponible: 10 },
  { id: 7, nombre: 'Webcam Logitech C920 Pro HD', cantidad_disponible: 30 },
  { id: 8, nombre: 'Disco SSD NVMe 1TB Kingston', cantidad_disponible: 45 },
  { id: 9, nombre: 'Memoria RAM 16GB DDR4 Corsair', cantidad_disponible: 60 },
  { id: 10, nombre: 'Pad Mouse Gamer XL', cantidad_disponible: 80 },
];

export const REQUEST_FIELDS = [
  { key: 'productoId', label: 'productoId', javaType: 'Long', ref: 'ReservaRequestDTO.java:11', originId: 'req-dto-field' },
  { key: 'pedidoId', label: 'pedidoId', javaType: 'Long', ref: 'ReservaRequestDTO.java:12', originId: 'req-dto-field' },
  { key: 'cantidad', label: 'cantidad', javaType: 'Integer', ref: 'ReservaRequestDTO.java:13', originId: 'req-dto-field' },
];

export const STARTUP_STEPS = [
  {
    id: 'start-main',
    badge: 'Paso 1',
    title: 'Arranca InventarioApplication',
    caption: 'La JVM ejecuta main() y @SpringBootApplication despierta al contenedor Spring.',
    originId: 'boot-main',
  },
  {
    id: 'start-db',
    badge: 'Paso 2',
    title: 'Lee application.properties → PostgreSQL',
    caption: 'Fija puerto 8081, conecta a PostgreSQL (inventariodb) y activa Flyway.',
    originId: 'boot-props',
  },
  {
    id: 'start-flyway',
    badge: 'Paso 3',
    title: 'Flyway corre V1 y V2 (tablas + 10 productos)',
    caption: 'V1 crea productos y reservas; V2 carga los 10 productos iniciales.',
    originId: 'boot-flyway-v1',
  },
  {
    id: 'start-beans',
    badge: 'Paso 4',
    title: 'Spring crea y conecta los componentes',
    caption: 'Inyecta repositorios en InventarioServicio y el servicio en InventarioControlador.',
    originId: 'boot-beans',
  },
];

export const MOCK_CASES = {
  success: {
    id: 'success',
    label: 'Caso 1: Stock suficiente (3 ≤ 10)',
    testMethod: 'crearReserva_conStockSuficiente_descuentaStockYGuardaReserva()',
    originId: 'mock-ok',
    steps: [
      { station: 'junit', badge: 'GIVEN', text: 'Prepara Notebook (stock 10) y configura when(findById(1L)) en Mockito.', originId: 'mock-ok' },
      { station: 'service', badge: 'WHEN', text: 'Llama al InventarioServicio real con cantidad = 3 (sin levantar Spring).', originId: 'req-service-check' },
      { station: 'mock', badge: 'CORTE ✂️', text: '@Mock intercepta findById() y save() en RAM; nunca toca PostgreSQL.', originId: 'mock-ok' },
      { station: 'junit', badge: 'THEN ✓', text: 'Confirma stock 10 → 7, estado ACTIVA y verify(save) en ambos mocks.', originId: 'mock-ok' },
    ],
    assertions: [
      'assertEquals(EstadoReserva.ACTIVA, respuesta.getEstado())',
      'assertEquals(7, productoPrueba.getCantidadDisponible())',
      'verify(productoRepositorio).save(productoPrueba)',
      'verify(reservaRepositorio).save(any(Reserva.class))',
    ],
  },
  error: {
    id: 'error',
    label: 'Caso 2: Stock insuficiente (15 > 10)',
    testMethod: 'crearReserva_conStockInsuficiente_lanzaExcepcion()',
    originId: 'mock-err',
    steps: [
      { station: 'junit', badge: 'GIVEN', text: 'Prepara Notebook (stock 10) y crea request pidiendo 15 unidades.', originId: 'mock-err' },
      { station: 'mock', badge: 'CORTE ✂️', text: '@Mock ProductoRepositorio devuelve el producto en RAM con stock 10.', originId: 'mock-err' },
      { station: 'service', badge: 'EXCEPCIÓN', text: 'InventarioServicio detecta 10 < 15 y lanza StockInsuficienteException.', originId: 'req-err-409' },
      { station: 'junit', badge: 'THEN ✓', text: 'Confirma stock intacto (10) y verify(..., never()).save() en ambos mocks.', originId: 'mock-err' },
    ],
    assertions: [
      'assertThrows(StockInsuficienteException.class, () -> crearReserva(req))',
      'assertEquals(10, productoPrueba.getCantidadDisponible())',
      'verify(productoRepositorio, never()).save(any())',
      'verify(reservaRepositorio, never()).save(any())',
    ],
  },
};
