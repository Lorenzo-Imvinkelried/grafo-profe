/**
 * Constructores de viaje para los 2 endpoints GET de InventarioControlador:
 * - GET /api/inventario/productos
 * - GET /api/inventario/productos/{id}/disponibilidad
 * Garantizan secuencia completa sin saltos: client -> controller -> service -> repository -> database -> mapper -> controller.
 */

export function buildGetListJourney(dbProductos) {
  const sample = dbProductos.slice(0, 3).map((p) => ({
    id: p.id, nombre: p.nombre, cantidadDisponible: p.cantidad_disponible,
  }));
  const jsonOut = JSON.stringify(sample, null, 2) + (dbProductos.length > 3 ? `\n// ... (${dbProductos.length} productos en total)` : '');
  return {
    outcome: '200',
    mapperLabel: 'ProductoMapper',
    dbPatch: null,
    steps: [
      {
        station: 'client', phase: 'IDA →', shape: 'HTTP GET',
        cardTitle: 'GET /api/inventario/productos', cardLines: ['Sin RequestDTO ni body', 'Invocado vía Swagger / Postman'],
        caption: 'El cliente pide la lista completa de productos por HTTP GET.',
        execChip: '▶ Swagger UI / Cliente HTTP · GET /api/inventario/productos',
        originId: 'api-swagger-sender',
        liveData: { kind: 'PETICIÓN HTTP GET (sin RequestDTO)', note: 'Un GET de catálogo no envía JSON ni usa RequestDTO', language: 'http', code: 'GET /api/inventario/productos HTTP/1.1\nHost: localhost:8081\nAccept: application/json', originId: 'api-swagger-sender' },
      },
      {
        station: 'controller', phase: 'IDA →', shape: 'CALL',
        cardTitle: 'listarProductos()', cardLines: ['Llama servicio.listarProductos()', 'Sin parámetros'],
        caption: 'El controlador recibe el GET y delega directamente al servicio.',
        execChip: '▶ InventarioControlador.java:48-57 · servicio.listarProductos()',
        originId: 'api-get-list-ctrl',
        liveData: { kind: 'INVOCACIÓN EN CONTROLLER', note: 'Sin @RequestBody ni @PathVariable', language: 'java', code: 'return ResponseEntity.ok(servicio.listarProductos());', originId: 'api-get-list-ctrl' },
      },
      {
        station: 'service', phase: 'IDA → SERVICE', shape: 'CALL',
        cardTitle: 'servicio.listarProductos()', cardLines: ['Pide findAll() al repo', 'Solo lectura'],
        caption: 'El servicio solicita todas las entidades Producto al repositorio.',
        execChip: '▶ InventarioServicio.java:38 · productoRepositorio.findAll()',
        originId: 'api-get-list-svc',
        liveData: { kind: 'LLAMADA EN SERVICE', note: 'Invoca JpaRepository.findAll()', language: 'java', code: 'productoRepositorio.findAll().stream().map(ProductoMapper::toDTO).toList();', originId: 'api-get-list-svc' },
      },
      {
        station: 'repository', phase: 'CONSULTA (SELECT)', shape: 'SELECT *',
        cardTitle: 'ProductoRepositorio.findAll()', cardLines: ['SELECT * FROM productos', `Lee ${dbProductos.length} fila(s)`],
        caption: 'Hibernate ejecuta SELECT * sobre la tabla productos en PostgreSQL.',
        execChip: '▶ ProductoRepositorio → SELECT id, nombre, cantidad_disponible FROM productos',
        originId: 'req-repo-prod',
        liveData: { kind: 'CONSULTA SQL · SELECT', note: 'Generada por Hibernate al invocar findAll()', language: 'sql', code: `SELECT p.id, p.nombre, p.cantidad_disponible FROM productos p;\n-- Devuelve ${dbProductos.length} fila(s) actuales`, originId: 'req-repo-prod' },
      },
      {
        station: 'database', phase: 'BD → @ENTITY', shape: `${dbProductos.length} @ENTITY`,
        cardTitle: `PostgreSQL → List<Producto>`, cardLines: [`${dbProductos.length} filas leídas`, 'Hibernate hidrata @Entity Producto'],
        caption: 'PostgreSQL devuelve las filas y Hibernate crea entidades Producto.',
        execChip: `▶ PostgreSQL inventariodb → ${dbProductos.length} entidades @Entity Producto`,
        originId: 'boot-flyway-v2',
        liveData: { kind: `ENTIDADES JPA EN RAM · List<Producto> (${dbProductos.length})`, note: 'Todavía son @Entity (no DTO): pasan al Mapper en el paso siguiente', language: 'java', code: dbProductos.slice(0, 3).map((p) => `Producto { id=${p.id}L, nombre="${p.nombre}", cantidadDisponible=${p.cantidad_disponible} }`).join('\n'), originId: 'boot-flyway-v1' },
      },
      {
        station: 'mapper', phase: 'VUELTA ← MAPEO', shape: 'DTO',
        cardTitle: 'ProductoMapper::toDTO', cardLines: [`@Entity Producto → ProductoDTO`, `${dbProductos.length} objetos planos`],
        caption: 'ProductoMapper convierte cada entidad Producto en un ProductoDTO plano.',
        execChip: '▶ InventarioServicio.java:39 → ProductoMapper.java:8 · toDTO()',
        originId: 'api-prod-mapper',
        liveData: { kind: 'LISTA DE DTOs · List<ProductoDTO>', note: 'Aquí nace el DTO de salida (listo para serializar a JSON)', language: 'java', code: `List<ProductoDTO> [\n  ${sample.map((p) => `new ProductoDTO(${p.id}L, "${p.nombre}", ${p.cantidadDisponible})`).join(',\n  ')}\n]`, originId: 'api-prod-mapper' },
      },
      {
        station: 'controller', phase: 'VUELTA ← 200', shape: 'HTTP 200',
        cardTitle: '200 OK · JSON Array', cardLines: [`${dbProductos.length} producto(s)`, 'Serializado por Jackson'],
        caption: 'El controlador devuelve HTTP 200 OK con el array JSON.',
        execChip: '▶ InventarioControlador.java:57 · ResponseEntity.ok(...)',
        originId: 'api-get-list-ctrl',
        liveData: { kind: 'TEXTO JSON (HTTP 200 OK)', note: 'Jackson convierte List<ProductoDTO> a texto JSON', language: 'http', code: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n${jsonOut}`, originId: 'api-get-list-ctrl' },
      },
    ],
  };
}

export function buildGetDispJourney(form, dbProductos) {
  const id = Number(form.consultaProductoId);
  const found = dbProductos.find((p) => p.id === id) || null;
  const steps = [
    {
      station: 'client', phase: 'IDA →', shape: 'HTTP GET',
      cardTitle: `GET /productos/${id}/disponibilidad`, cardLines: [`PathVariable id = ${id}`, 'Sin RequestDTO (solo URL)'],
      caption: 'Envía GET con el ID en la URL (sin body JSON).',
      execChip: `▶ Swagger UI / Cliente HTTP · GET /productos/${id}/disponibilidad`,
      originId: 'api-swagger-sender',
      liveData: { kind: 'PETICIÓN HTTP GET (sin RequestDTO)', note: 'A diferencia de POST, este GET no usa RequestDTO: solo envía el ID en la ruta', language: 'http', code: `GET /api/inventario/productos/${id}/disponibilidad HTTP/1.1\nHost: localhost:8081`, originId: 'api-swagger-sender' },
    },
    {
      station: 'controller', phase: 'IDA →', shape: '@PathVariable',
      cardTitle: `consultarDisponibilidad(${id}L)`, cardLines: [`@PathVariable Long id = ${id}L`, 'Delega al servicio'],
      caption: 'Spring extrae el ID de la URL y llama al servicio.',
      execChip: `▶ InventarioControlador.java:66-69 · consultarDisponibilidad(${id}L)`,
      originId: 'api-get-disp-ctrl',
      liveData: { kind: 'PARÁMETRO JAVA · Long id (sin RequestDTO)', note: 'Extraído automáticamente por @PathVariable("id") desde la URL', language: 'java', code: `Long id = ${id}L;\nreturn ResponseEntity.ok(servicio.consultarDisponibilidad(id));`, originId: 'api-get-disp-ctrl' },
    },
    {
      station: 'service', phase: 'IDA → SERVICE', shape: 'CALL',
      cardTitle: `findById(${id}L)`, cardLines: ['Busca el producto en BD', 'Si falta → 404'],
      caption: 'El servicio pide el producto al repositorio por su ID.',
      execChip: `▶ InventarioServicio.java:32 · productoRepositorio.findById(${id}L)`,
      originId: 'api-get-disp-svc',
      liveData: { kind: 'LLAMADA EN SERVICE', note: 'Invoca ProductoRepositorio.findById(id)', language: 'java', code: `Producto producto = productoRepositorio.findById(${id}L)\n    .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado con ID: ${id}"));`, originId: 'api-get-disp-svc' },
    },
    {
      station: 'repository', phase: 'CONSULTA (SELECT)', shape: 'SELECT',
      cardTitle: `ProductoRepositorio.findById(${id})`, cardLines: ['SELECT ... WHERE id = ?', 'Consulta tabla productos'],
      caption: 'Hibernate ejecuta SELECT por clave primaria en PostgreSQL.',
      execChip: `▶ ProductoRepositorio → SELECT ... WHERE id = ${id}`,
      originId: 'req-repo-prod',
      liveData: { kind: 'CONSULTA SQL · SELECT', note: 'Búsqueda por PRIMARY KEY en tabla productos', language: 'sql', code: `SELECT id, nombre, cantidad_disponible\nFROM productos\nWHERE id = ${id};`, originId: 'req-repo-prod' },
    },
    {
      station: 'database', phase: 'BD → @ENTITY', shape: found ? '@ENTITY' : '0 FILAS',
      cardTitle: found ? `PostgreSQL → @Entity Producto #${found.id}` : `PostgreSQL → 0 filas`,
      cardLines: found ? [`"${found.nombre}"`, `stock = ${found.cantidad_disponible} (aún @Entity)`] : [`No existe id=${id}`, 'Devuelve Optional.empty()'],
      caption: found ? 'PostgreSQL devuelve la fila y Hibernate hidrata la entidad Producto.' : 'PostgreSQL no encuentra ninguna fila y devuelve Optional.empty().',
      execChip: found ? `▶ PostgreSQL → Optional.of(@Entity Producto #${found.id})` : `▶ PostgreSQL → 0 filas (Optional.empty)`,
      originId: 'boot-flyway-v2',
      liveData: {
        kind: found ? 'ENTIDAD JPA EN RAM · @Entity Producto' : 'RESULTADO VACÍO · Optional.empty()',
        note: found ? 'Todavía es una @Entity JPA; recién en el siguiente paso se convierte a ProductoDTO' : 'Al estar vacío, el servicio lanzará RecursoNoEncontradoException',
        language: 'java',
        code: found
          ? `// Entidad JPA devuelta por Hibernate (aún NO es DTO):\nProducto producto = Producto {\n    id: ${found.id}L,\n    nombre: "${found.nombre}",\n    cantidadDisponible: ${found.cantidad_disponible}\n};`
          : `Optional<Producto> resultado = Optional.empty(); // id=${id} no existe en tabla productos`,
        originId: 'boot-flyway-v1',
      },
    },
  ];

  if (!found) {
    const errJson = JSON.stringify({ status: 404, error: 'Not Found', mensaje: `Producto no encontrado con ID: ${id}`, path: `/api/inventario/productos/${id}/disponibilidad` }, null, 2);
    steps.push(
      {
        station: 'service', phase: 'ERROR ✕', shape: 'EXCEPCIÓN', isError: true,
        cardTitle: 'RecursoNoEncontradoException', cardLines: [`No existe producto #${id}`, 'Lanza excepción en línea 33'],
        caption: 'No existe ese producto; el servicio lanza RecursoNoEncontradoException.',
        execChip: '▶ InventarioServicio.java:33 · .orElseThrow(RecursoNoEncontradoException)',
        originId: 'api-get-disp-svc',
        liveData: { kind: 'EXCEPCIÓN JAVA (404)', note: 'Capturada automáticamente por @RestControllerAdvice', language: 'java', code: `throw new RecursoNoEncontradoException("Producto no encontrado con ID: ${id}");`, originId: 'api-get-disp-svc' },
      },
      {
        station: 'error', phase: 'VUELTA ← 404', shape: 'HTTP 404', isError: true,
        cardTitle: '404 Not Found · ErrorDetalleDTO', cardLines: ['status: 404', `Producto #${id} inexistente`],
        caption: 'GlobalExceptionHandler responde 404 Not Found en JSON.',
        execChip: '▶ GlobalExceptionHandler.java:27 · manejarRecursoNoEncontrado()',
        originId: 'req-handler-404',
        liveData: { kind: 'JSON HTTP 404 · ErrorDetalleDTO', note: 'Respuesta estándar de error', language: 'http', code: `HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n${errJson}`, originId: 'req-handler-404' },
      },
    );
    return { outcome: '404', mapperLabel: 'ProductoMapper', dbPatch: null, steps };
  }

  const outJson = JSON.stringify({ id: found.id, nombre: found.nombre, cantidadDisponible: found.cantidad_disponible }, null, 2);
  steps.push(
    {
      station: 'mapper', phase: 'VUELTA ← MAPEO', shape: 'DTO',
      cardTitle: 'ProductoMapper.toDTO(producto)', cardLines: ['@Entity Producto → ProductoDTO', `stock = ${found.cantidad_disponible}`],
      caption: 'ProductoMapper convierte la entidad Producto en el DTO de salida.',
      execChip: '▶ InventarioServicio.java:34 → ProductoMapper.java:8 · toDTO()',
      originId: 'api-prod-mapper',
      liveData: { kind: 'DTO JAVA DE SALIDA · ProductoDTO', note: 'Recién acá se crea el DTO (ProductoDTO) a partir de la entidad Producto', language: 'java', code: `ProductoDTO dto = new ProductoDTO(\n    ${found.id}L, // id\n    "${found.nombre}", // nombre\n    ${found.cantidad_disponible} // cantidadDisponible\n);`, originId: 'api-prod-mapper' },
    },
    {
      station: 'controller', phase: 'VUELTA ← 200', shape: 'HTTP 200',
      cardTitle: '200 OK · ProductoDTO JSON', cardLines: [`stock: ${found.cantidad_disponible}`, 'Serializado por Jackson'],
      caption: 'Devuelve HTTP 200 OK con el ProductoDTO serializado a JSON.',
      execChip: '▶ InventarioControlador.java:69 · ResponseEntity.ok(...)',
      originId: 'api-get-disp-ctrl',
      liveData: { kind: 'TEXTO JSON (HTTP 200 OK)', note: 'Jackson serializa ProductoDTO a texto JSON', language: 'http', code: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n${outJson}`, originId: 'api-get-disp-ctrl' },
    },
  );
  return { outcome: '200', mapperLabel: 'ProductoMapper', dbPatch: null, steps };
}
