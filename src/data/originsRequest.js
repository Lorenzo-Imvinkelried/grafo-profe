/**
 * Orígenes granulares paso a paso para "1. Viaje de una petición".
 * Distingue explícitamente: EXECUTES (se ejecuta ahora), SOURCE (viene de acá) y FRAMEWORK (automático).
 */

export const REQUEST_ORIGINS = {
  'req-sender': {
    role: 'EXECUTES',
    title: 'Envío del POST HTTP (Swagger UI / InventarioClient)',
    snippetKey: 'inventarioClient',
    highlightLines: [38, 39, 40, 41, 43, 44, 46],
    related: [
      { label: 'OpenApiConfig.java (Swagger)', role: 'SOURCE', snippetKey: 'openApiConfig', highlightLines: [12, 13, 16] },
      { label: 'TraceFilter.java (X-Trace-Id)', role: 'FRAMEWORK', snippetKey: 'traceFilter', highlightLines: [27, 32, 36] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Sin frontend: Swagger UI o servicio-pedidos/InventarioClient.java',
    triggerText:
      'Este repo es solo Backend: la petición HTTP llega desde Swagger UI (build.gradle:30) o desde InventarioClient.reservarItem() en servicio-pedidos.',
    input: 'productoId, pedidoId, cantidad',
    output: 'HTTP POST /api/inventario/reservas (JSON)',
  },
  'req-dto-field': {
    role: 'SOURCE',
    title: 'De dónde salen los campos del JSON (ReservaRequestDTO)',
    snippetKey: 'requestDto',
    highlightLines: [7, 10, 11, 12, 13],
    related: [
      { label: 'build.gradle (Lombok + Web)', role: 'FRAMEWORK', snippetKey: 'buildGradle', highlightLines: [28, 34, 35] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Lombok @Data (build.gradle:34-35) + Jackson (starter-web:28)',
    triggerText:
      'Este archivo no "se ejecuta" solo: DEFINE la estructura que espera el endpoint. Jackson usa estos 3 nombres exactos para leer tu JSON.',
    input: 'Claves JSON: productoId, pedidoId, cantidad',
    output: 'Objeto ReservaRequestDTO poblado en RAM',
  },
  'req-controller-in': {
    role: 'EXECUTES',
    title: 'Controller recibe @RequestBody y llama al Service',
    snippetKey: 'controllerPost',
    highlightLines: [74, 78, 80],
    related: [
      { label: 'ReservaRequestDTO.java (definición)', role: 'SOURCE', snippetKey: 'requestDto', highlightLines: [10, 11, 12, 13] },
      { label: 'TraceFilter.java (corre antes)', role: 'FRAMEWORK', snippetKey: 'traceFilter', highlightLines: [15, 32, 36] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'spring-boot-starter-web (build.gradle:28) + @PostMapping/@RequestBody',
    triggerText:
      'Jackson convierte el JSON en ReservaRequestDTO (línea 78) y tu controlador delega sin lógica a servicio.crearReserva(request) (línea 80).',
    input: 'JSON HTTP en POST /api/inventario/reservas',
    output: 'Invocación a InventarioServicio.crearReserva(ReservaRequestDTO)',
  },
  'req-service-enter': {
    role: 'EXECUTES',
    title: 'Entra a InventarioServicio.crearReserva() (@Transactional)',
    snippetKey: 'serviceCrear',
    highlightLines: [43, 44, 45],
    related: [
      { label: 'ReservaRequestDTO.java (recibe)', role: 'SOURCE', snippetKey: 'requestDto', highlightLines: [10, 11, 12, 13] },
      { label: 'ProductoRepositorio.java (llama)', role: 'SOURCE', snippetKey: 'productoRepo', highlightLines: [7, 8] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Tu método en InventarioServicio.java:44 + @Transactional (starter-data-jpa:29)',
    triggerText:
      'El controlador invocó servicio.crearReserva(request). Spring AOP abre una transacción JDBC por @Transactional y el servicio decide consultar primero el producto.',
    input: 'ReservaRequestDTO recibido desde InventarioControlador',
    output: 'Llamada a productoRepositorio.findById(request.getProductoId())',
  },
  'req-select-find': {
    role: 'EXECUTES',
    title: '¿Por qué un SELECT en un POST? Lee el producto primero',
    snippetKey: 'serviceCrear',
    highlightLines: [45, 46],
    related: [
      { label: 'ProductoRepositorio.java (findById)', role: 'SOURCE', snippetKey: 'productoRepo', highlightLines: [7, 8] },
      { label: 'Producto.java (entidad)', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [18, 20, 35, 45] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:45 + Spring Data JPA (build.gradle:29)',
    triggerText:
      'Aunque pediste crear (POST), primero ejecutás findById() para comprobar si el producto existe y leer su cantidadDisponible real en PostgreSQL.',
    input: 'request.getProductoId() (Long)',
    output: 'Hibernate SELECT → Optional<Producto> desde tabla productos',
  },
  'req-service-check': {
    role: 'EXECUTES',
    title: 'Valida stock disponible y descuenta en memoria',
    snippetKey: 'serviceCrear',
    highlightLines: [48, 55],
    related: [
      { label: 'Producto.java (cantidadDisponible)', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [44, 45] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu lógica de negocio en InventarioServicio.java:48-55',
    triggerText:
      'Compara producto.getCantidadDisponible() contra request.getCantidad(). Si alcanza, resta las unidades en el objeto Producto en memoria.',
    input: 'Entidad Producto leída de PostgreSQL + cantidad pedida',
    output: 'Stock válido y descontado en RAM (listo para UPDATE)',
  },
  'req-save-sql': {
    role: 'EXECUTES',
    title: 'Guarda el stock (UPDATE) y crea la reserva (INSERT)',
    snippetKey: 'serviceCrear',
    highlightLines: [56, 58, 59],
    related: [
      { label: 'Reserva.java (entidad)', role: 'SOURCE', snippetKey: 'reservaEntity', highlightLines: [18, 19, 25, 26, 29, 39] },
      { label: 'ReservaRepositorio.java (save)', role: 'SOURCE', snippetKey: 'repos', highlightLines: [10, 11] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Tu código (líneas 56-59) + Hibernate ORM (build.gradle:29)',
    triggerText:
      'Ahora sí escribe: save(producto) genera UPDATE en productos y save(reserva) genera INSERT en reservas dentro de la misma transacción @Transactional.',
    input: 'Producto actualizado + new Reserva(..., ACTIVA)',
    output: 'SQL UPDATE productos + SQL INSERT INTO reservas',
  },
  'req-db-commit': {
    role: 'FRAMEWORK',
    title: 'PostgreSQL persiste filas y genera ID autoincremental',
    snippetKey: 'flywayV1',
    highlightLines: [1, 4, 7, 8, 11, 13],
    related: [
      { label: 'Reserva.java (@GeneratedValue)', role: 'SOURCE', snippetKey: 'reservaEntity', highlightLines: [19, 25, 26] },
      { label: 'V2__seed_productos.sql', role: 'SOURCE', snippetKey: 'flywayV2', highlightLines: [1, 2, 3, 4] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'PostgreSQL Driver (build.gradle:37) + restricciones de V1 SQL',
    triggerText:
      'PostgreSQL valida los CHECK (>= 0, > 0) y la FK fk_reservas_producto, guarda la fila en reservas y devuelve el id BIGSERIAL generado.',
    input: 'Sentencias UPDATE + INSERT dentro de @Transactional',
    output: 'Stock actualizado + Reserva guardada con id generado',
  },
  'req-mapper': {
    role: 'EXECUTES',
    title: 'ReservaMapper convierte Entidad → ReservaResponseDTO',
    snippetKey: 'mapper',
    highlightLines: [8, 10, 11, 12, 13, 14, 15, 16],
    related: [
      { label: 'InventarioServicio.java:61 (quien lo llama)', role: 'EXECUTES', snippetKey: 'serviceCrear', highlightLines: [61] },
      { label: 'ReservaResponseDTO.java (salida)', role: 'SOURCE', snippetKey: 'responseDto', highlightLines: [11, 12, 13, 14, 15, 16, 17] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:61 → ReservaMapper.java:8',
    triggerText:
      'Justo antes de devolver al controlador, el servicio invoca ReservaMapper.toDTO(guardada) para aplanar la entidad y no exponer el modelo JPA.',
    input: 'Entidad Reserva (con id y referencia Producto LAZY)',
    output: 'ReservaResponseDTO plano (id, productoId, nombreProducto, estado)',
  },
  'req-controller-out': {
    role: 'EXECUTES',
    title: 'Controller responde HTTP 201 Created con JSON',
    snippetKey: 'controllerPost',
    highlightLines: [80, 83],
    related: [
      { label: 'ReservaResponseDTO.java (JSON)', role: 'SOURCE', snippetKey: 'responseDto', highlightLines: [11, 12, 13, 14, 15, 16, 17] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Tu código (línea 83) + Jackson (spring-boot-starter-web:28)',
    triggerText:
      'ResponseEntity.status(HttpStatus.CREATED).body(respuesta) fija HTTP 201 y Jackson serializa el ReservaResponseDTO a texto JSON.',
    input: 'ReservaResponseDTO devuelto por InventarioServicio',
    output: 'HTTP 201 Created + cuerpo JSON',
  },
  'req-err-404': {
    role: 'EXECUTES',
    title: 'Producto inexistente → RecursoNoEncontradoException',
    snippetKey: 'serviceCrear',
    highlightLines: [45, 46],
    related: [
      { label: 'GlobalExceptionHandler.java (404)', role: 'EXECUTES', snippetKey: 'exceptionHandler', highlightLines: [26, 27, 35] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu código en InventarioServicio.java:46 + rollback @Transactional',
    triggerText:
      'findById() devuelve Optional.empty(): orElseThrow lanza RecursoNoEncontradoException y Spring revierte la transacción sin escribir nada.',
    input: 'Optional.empty() desde ProductoRepositorio',
    output: 'throw RecursoNoEncontradoException',
  },
  'req-handler-404': {
    role: 'EXECUTES',
    title: 'GlobalExceptionHandler traduce la excepción a HTTP 404',
    snippetKey: 'exceptionHandler',
    highlightLines: [11, 26, 27, 35],
    related: [
      { label: 'ErrorDetalleDTO.java (cuerpo JSON)', role: 'SOURCE', snippetKey: 'errorDetalleDto', highlightLines: [12, 13, 14, 15, 16, 17] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@RestControllerAdvice + @ExceptionHandler (starter-web:28)',
    triggerText:
      'Spring intercepta RecursoNoEncontradoException y ejecuta manejarRecursoNoEncontrado() devolviendo 404 Not Found con ErrorDetalleDTO.',
    input: 'RecursoNoEncontradoException',
    output: 'HTTP 404 Not Found + ErrorDetalleDTO JSON',
  },
  'req-err-409': {
    role: 'EXECUTES',
    title: 'Stock insuficiente → StockInsuficienteException',
    snippetKey: 'serviceCrear',
    highlightLines: [48, 49, 50, 51],
    related: [
      { label: 'GlobalExceptionHandler.java (409)', role: 'EXECUTES', snippetKey: 'exceptionHandler', highlightLines: [14, 15, 23] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu validación en InventarioServicio.java:48-53 + rollback @Transactional',
    triggerText:
      'Como cantidadDisponible < cantidad, se corta la ejecución antes de llegar a save(). No se descuenta stock ni se crea reserva.',
    input: 'Stock leído < cantidad pedida',
    output: 'throw StockInsuficienteException',
  },
  'req-handler-409': {
    role: 'EXECUTES',
    title: 'GlobalExceptionHandler traduce el conflicto a HTTP 409',
    snippetKey: 'exceptionHandler',
    highlightLines: [11, 14, 15, 23],
    related: [
      { label: 'ErrorDetalleDTO.java (cuerpo JSON)', role: 'SOURCE', snippetKey: 'errorDetalleDto', highlightLines: [12, 13, 14, 15, 16, 17] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: '@RestControllerAdvice + @ExceptionHandler (starter-web:28)',
    triggerText:
      'Spring captura StockInsuficienteException y responde 409 Conflict con un ErrorDetalleDTO claro para el cliente.',
    input: 'StockInsuficienteException',
    output: 'HTTP 409 Conflict + ErrorDetalleDTO JSON',
  },
};
