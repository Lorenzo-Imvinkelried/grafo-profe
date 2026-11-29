/**
 * Orígenes del Cajón para los endpoints GET /productos, GET /disponibilidad,
 * DELETE /reservas/{id} y DELETE /pedidos/{pedidoId}/reservas.
 */

export const API_ORIGINS = {
  'api-swagger-sender': {
    role: 'SOURCE',
    title: 'Emisor HTTP: Swagger UI / Postman (sin cliente Java en el repo)',
    snippetKey: 'openApiConfig',
    highlightLines: [9, 12, 13, 16, 18],
    related: [
      { label: 'build.gradle:30 (Swagger UI)', role: 'FRAMEWORK', snippetKey: 'buildGradle', highlightLines: [30] },
      { label: 'InventarioControladorTest.java (MockMvc)', role: 'EXECUTES', snippetKey: 'controladorTestMvc', highlightLines: [49, 62] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Solo Backend: Swagger UI (/swagger-ui.html) o MockMvc en tests',
    triggerText:
      'A diferencia de POST /reservas y DELETE /pedidos/{id}/reservas, ningún microservicio llama a este endpoint por código: se consume vía Swagger UI (springdoc) o MockMvc en tests.',
    input: 'Usuario / Postman / Swagger UI o MockMvc',
    output: 'Petición HTTP directa hacia :8081/api/inventario/...',
  },
  'req-repo-prod': {
    role: 'SOURCE',
    title: 'ProductoRepositorio (Spring Data JPA)',
    snippetKey: 'productoRepo',
    highlightLines: [7, 8],
    related: [
      { label: 'Producto.java (@Entity)', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [18, 20, 35, 45] },
      { label: 'build.gradle:29 (Data JPA)', role: 'FRAMEWORK', snippetKey: 'buildGradle', highlightLines: [29] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'spring-boot-starter-data-jpa (build.gradle:29)',
    triggerText:
      'Al extender JpaRepository<Producto, Long>, Spring genera en memoria la implementación de findAll(), findById() y save() sobre la tabla productos.',
    input: 'Invocación findAll / findById / save desde InventarioServicio',
    output: 'Sentencia SQL SELECT o UPDATE sobre tabla productos',
  },
  'req-repo-res': {
    role: 'SOURCE',
    title: 'ReservaRepositorio (Spring Data JPA + queries derivadas)',
    snippetKey: 'repos',
    highlightLines: [10, 11, 15],
    related: [
      { label: 'Reserva.java (@Entity)', role: 'SOURCE', snippetKey: 'reservaEntity', highlightLines: [18, 19, 25, 29, 39] },
      { label: 'build.gradle:29 (Data JPA)', role: 'FRAMEWORK', snippetKey: 'buildGradle', highlightLines: [29] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'spring-boot-starter-data-jpa (build.gradle:29)',
    triggerText:
      'Spring genera el proxy para findById(), save() y la consulta derivada findByPedidoIdAndEstado() sobre la tabla reservas.',
    input: 'Invocación findById / findByPedidoIdAndEstado / save',
    output: 'Sentencia SQL SELECT, INSERT o UPDATE sobre tabla reservas',
  },
  'api-get-list-ctrl': {
    role: 'EXECUTES',
    title: 'GET /api/inventario/productos (listarProductos)',
    snippetKey: 'controllerGetList',
    highlightLines: [45, 48, 57],
    related: [
      { label: 'ProductoDTO.java (salida)', role: 'SOURCE', snippetKey: 'productoDto', highlightLines: [10, 11, 12, 13] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@GetMapping("/productos") (spring-boot-starter-web:28)',
    triggerText:
      'Spring Web enruta GET /api/inventario/productos a listarProductos(), que pide la lista al servicio y responde HTTP 200 OK.',
    input: 'HTTP GET /api/inventario/productos (sin body)',
    output: 'ResponseEntity<List<ProductoDTO>> (HTTP 200 OK)',
  },
  'api-get-list-svc': {
    role: 'EXECUTES',
    title: 'InventarioServicio.listarProductos()',
    snippetKey: 'serviceGetMethods',
    highlightLines: [37, 38, 39, 40],
    related: [
      { label: 'ProductoRepositorio.java', role: 'SOURCE', snippetKey: 'productoRepo', highlightLines: [7, 8] },
      { label: 'Producto.java', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [18, 20, 35, 45] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:37-41',
    triggerText:
      'Llama a productoRepositorio.findAll() (SELECT * FROM productos) y mapea cada entidad Producto a ProductoDTO usando streams.',
    input: 'Sin parámetros',
    output: 'List<Producto> → Stream.map(ProductoMapper::toDTO)',
  },
  'api-prod-mapper': {
    role: 'EXECUTES',
    title: 'ProductoMapper.toDTO(Producto)',
    snippetKey: 'productoMapper',
    highlightLines: [8, 10, 11, 12, 13],
    related: [
      { label: 'ProductoDTO.java (DTO salida)', role: 'SOURCE', snippetKey: 'productoDto', highlightLines: [10, 11, 12, 13] },
      { label: 'Producto.java (entidad)', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [35, 40, 45] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu método estático en ProductoMapper.java:8-15',
    triggerText:
      'Transforma cada @Entity Producto en un ProductoDTO plano para separar el contrato HTTP de la entidad JPA.',
    input: 'Entidad Producto',
    output: 'ProductoDTO(id, nombre, cantidadDisponible)',
  },
  'api-get-disp-ctrl': {
    role: 'EXECUTES',
    title: 'GET /api/inventario/productos/{id}/disponibilidad',
    snippetKey: 'controllerGetDisp',
    highlightLines: [62, 66, 69],
    related: [
      { label: 'ProductoDTO.java', role: 'SOURCE', snippetKey: 'productoDto', highlightLines: [10, 11, 12, 13] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@GetMapping + @PathVariable("id") (starter-web:28)',
    triggerText:
      '@PathVariable("id") extrae el número directamente de la URL y se lo pasa como Long id a servicio.consultarDisponibilidad(id).',
    input: 'PathVariable Long id desde la URL',
    output: 'ResponseEntity<ProductoDTO> (HTTP 200 o 404)',
  },
  'api-get-disp-svc': {
    role: 'EXECUTES',
    title: 'InventarioServicio.consultarDisponibilidad(id)',
    snippetKey: 'serviceGetMethods',
    highlightLines: [31, 32, 33, 34],
    related: [
      { label: 'ProductoRepositorio.java', role: 'SOURCE', snippetKey: 'productoRepo', highlightLines: [7, 8] },
      { label: 'Producto.java', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [18, 20, 45] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:31-35',
    triggerText:
      'Busca por id con findById(). Si no existe lanza RecursoNoEncontradoException (404); si existe devuelve ProductoMapper.toDTO(producto).',
    input: 'Long productoId',
    output: 'ProductoDTO o RecursoNoEncontradoException',
  },
  'api-del-one-ctrl': {
    role: 'EXECUTES',
    title: 'DELETE /api/inventario/reservas/{id}',
    snippetKey: 'controllerDeleteOne',
    highlightLines: [88, 90, 93],
    related: [
      { label: 'ReservaResponseDTO.java', role: 'SOURCE', snippetKey: 'responseDto', highlightLines: [11, 12, 17] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@DeleteMapping("/reservas/{id}") + @PathVariable (starter-web:28)',
    triggerText:
      'Recibe el ID de la reserva en la ruta y delega a servicio.liberarReserva(id) devolviendo HTTP 200 OK con el estado LIBERADA.',
    input: 'PathVariable Long id (reservaId)',
    output: 'ResponseEntity<ReservaResponseDTO> (HTTP 200 OK)',
  },
  'api-del-one-svc': {
    role: 'EXECUTES',
    title: 'liberarReserva(id): lógica idempotente + reposición de stock',
    snippetKey: 'serviceDeleteMethods',
    highlightLines: [64, 65, 66, 67, 69, 70, 72, 73, 74],
    related: [
      { label: 'ReservaRepositorio.java', role: 'SOURCE', snippetKey: 'repos', highlightLines: [10, 11] },
      { label: 'Reserva.java', role: 'SOURCE', snippetKey: 'reservaEntity', highlightLines: [29, 39, 41] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:64-78 (@Transactional)',
    triggerText:
      'Busca la reserva; SOLO si está ACTIVA la cambia a LIBERADA y suma el stock de vuelta. Si ya estaba LIBERADA no toca la BD (idempotencia).',
    input: 'Long reservaId',
    output: 'Reserva LIBERADA + stock repuesto (si era ACTIVA)',
  },
  'api-del-ped-sender': {
    role: 'EXECUTES',
    title: 'Emisor DELETE /pedidos/{pedidoId}/reservas (Swagger / InventarioClient)',
    snippetKey: 'clientDeletePedido',
    highlightLines: [56, 61, 62],
    related: [
      { label: 'OpenApiConfig.java (Swagger)', role: 'SOURCE', snippetKey: 'openApiConfig', highlightLines: [12, 16] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'servicio-pedidos/InventarioClient.java:56-67 o Swagger UI',
    triggerText:
      'Cuando un pedido se cancela (PedidoServicioImpl:168), falla una reserva (rollback en :76) o expira por batch (PedidosItemWriter:39), servicio-pedidos dispara este DELETE.',
    input: 'Long pedidoId',
    output: 'HTTP DELETE /api/inventario/pedidos/{pedidoId}/reservas',
  },
  'api-del-ped-ctrl': {
    role: 'EXECUTES',
    title: 'DELETE /api/inventario/pedidos/{pedidoId}/reservas',
    snippetKey: 'controllerDeletePedido',
    highlightLines: [98, 100, 103],
    related: [
      { label: 'ReservaResponseDTO.java', role: 'SOURCE', snippetKey: 'responseDto', highlightLines: [11, 15, 17] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@DeleteMapping("/pedidos/{pedidoId}/reservas") (starter-web:28)',
    triggerText:
      'Extrae pedidoId de la URL con @PathVariable y delega en servicio.liberarReservasPorPedido(pedidoId).',
    input: 'PathVariable Long pedidoId',
    output: 'ResponseEntity<List<ReservaResponseDTO>> (HTTP 200 OK)',
  },
  'api-del-ped-svc': {
    role: 'EXECUTES',
    title: 'liberarReservasPorPedido: query derivada + bucle @Transactional',
    snippetKey: 'serviceDeleteMethods',
    highlightLines: [80, 81, 82, 84, 85, 87, 88, 89],
    related: [
      { label: 'ReservaRepositorio.java:15 (query derivada)', role: 'SOURCE', snippetKey: 'repos', highlightLines: [11, 15] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:80-95 + Spring Data JPA',
    triggerText:
      'Usa la consulta derivada findByPedidoIdAndEstado(pedidoId, ACTIVA), repone el stock de cada producto y marca cada reserva como LIBERADA.',
    input: 'Long pedidoId',
    output: 'Lista de reservas liberadas (o [] si no había activas)',
  },
};
