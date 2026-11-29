/**
 * Constructor puro del viaje paso a paso de POST /api/inventario/reservas (201, 404 y 409).
 * Respeta el orden real de llamadas (Controller -> Service -> Repository -> Service -> Repository -> BD -> Mapper -> Controller)
 * e incluye la representación en vivo del dato (JSON, DTO, SQL, Entity, Fila BD, ResponseDTO).
 */

export function buildRequestJourney(form, dbProductos, nextReservaId) {
  const productoId = Number(form.productoId);
  const pedidoId = Number(form.pedidoId) || 10;
  const cantidad = Math.max(1, Number(form.cantidad) || 1);
  const found = dbProductos.find((p) => p.id === productoId) || null;
  const reqJson = JSON.stringify({ productoId, pedidoId, cantidad }, null, 2);

  const steps = [
    {
      station: 'client',
      phase: 'IDA →',
      shape: 'JSON',
      cardTitle: 'POST /api/inventario/reservas',
      cardLines: [`productoId: ${productoId}`, `pedidoId: ${pedidoId} · cant: ${cantidad}`],
      caption: 'Envía el JSON por POST al endpoint de reservas.',
      execChip: '▶ InventarioClient.java:43 · restClient.post("/api/inventario/reservas")',
      originId: 'req-sender',
      liveData: {
        kind: 'TEXTO JSON (HTTP)',
        note: 'Texto plano viajando por red con Content-Type: application/json',
        language: 'http',
        code: `POST /api/inventario/reservas HTTP/1.1\nContent-Type: application/json\n\n${reqJson}`,
        originId: 'req-sender',
      },
      runtimeIO: { input: `Formulario: producto=${productoId}, pedido=${pedidoId}, cant=${cantidad}`, output: reqJson },
    },
    {
      station: 'controller',
      phase: 'IDA →',
      shape: 'DTO',
      cardTitle: 'ReservaRequestDTO',
      cardLines: [`Long productoId = ${productoId}L`, `Long pedidoId = ${pedidoId}L · cant = ${cantidad}`],
      caption: 'Jackson arma ReservaRequestDTO y el controlador llama al servicio.',
      execChip: '▶ InventarioControlador.java:78-80 · servicio.crearReserva(request)',
      originId: 'req-controller-in',
      liveData: {
        kind: 'DTO JAVA · ReservaRequestDTO',
        note: 'Objeto Java en RAM creado por Jackson desde el JSON (@RequestBody)',
        language: 'java',
        code: `ReservaRequestDTO request = new ReservaRequestDTO(\n    ${productoId}L,   // Long productoId\n    ${pedidoId}L,   // Long pedidoId\n    ${cantidad}      // Integer cantidad\n);`,
        originId: 'req-dto-field',
      },
      runtimeIO: { input: reqJson, output: `ReservaRequestDTO(${productoId}L, ${pedidoId}L, ${cantidad})` },
    },
    {
      station: 'service',
      phase: 'IDA → SERVICE',
      shape: 'DTO + TX',
      cardTitle: 'crearReserva(request)',
      cardLines: ['Abre @Transactional', `Pide findById(${productoId}) al repo`],
      caption: 'Entra a InventarioServicio, abre transacción y pide buscar el producto.',
      execChip: `▶ InventarioServicio.java:43-45 · crearReserva() → findById(${productoId}L)`,
      originId: 'req-service-enter',
      liveData: {
        kind: 'DTO JAVA EN SERVICE (@Transactional)',
        note: 'Antes de crear, el Service necesita saber si el producto existe y su stock real',
        language: 'java',
        code: `// InventarioServicio.java:45\nProducto producto = productoRepositorio\n    .findById(${productoId}L) // viene de request.getProductoId()\n    .orElseThrow(() -> new RecursoNoEncontradoException(...));`,
        originId: 'req-service-enter',
      },
      runtimeIO: { input: `ReservaRequestDTO(${productoId}L, ${pedidoId}L, ${cantidad})`, output: `Invoca productoRepositorio.findById(${productoId}L)` },
    },
    {
      station: 'repository',
      phase: '1° CONSULTA (SELECT)',
      shape: 'SELECT',
      cardTitle: `ProductoRepositorio.findById(${productoId})`,
      cardLines: ['¿Por qué SELECT en un POST?', 'Consulta stock real en BD'],
      caption: 'Hibernate ejecuta SELECT en PostgreSQL para leer el stock real.',
      execChip: `▶ ProductoRepositorio → Hibernate SELECT WHERE id = ${productoId}`,
      originId: 'req-select-find',
      liveData: {
        kind: 'CONSULTA SQL · SELECT',
        note: 'SQL generado por Hibernate para leer la tabla productos (sin modificar nada aún)',
        language: 'sql',
        code: `SELECT p.id, p.nombre, p.cantidad_disponible\nFROM productos p\nWHERE p.id = ${productoId};`,
        originId: 'req-select-find',
      },
      runtimeIO: {
        input: `productoRepositorio.findById(${productoId}L)`,
        output: `SQL SELECT sobre productos WHERE id = ${productoId}`,
      },
    },
    {
      station: 'database',
      phase: 'BD → @ENTITY',
      shape: found ? '@ENTITY' : '0 FILAS',
      cardTitle: found ? `PostgreSQL → @Entity Producto #${found.id}` : 'PostgreSQL → 0 filas',
      cardLines: found ? [`"${found.nombre}"`, `stock real = ${found.cantidad_disponible}`] : [`No existe id=${productoId}`, 'Devuelve Optional.empty()'],
      caption: found ? 'PostgreSQL devuelve la fila y Hibernate hidrata la entidad Producto.' : 'PostgreSQL no encuentra ese ID y devuelve Optional.empty().',
      execChip: found ? `▶ PostgreSQL → Optional.of(@Entity Producto stock=${found.cantidad_disponible})` : '▶ PostgreSQL → 0 filas (Optional.empty)',
      originId: 'boot-flyway-v2',
      liveData: {
        kind: found ? 'ENTIDAD JPA LEÍDA · @Entity Producto' : 'RESULTADO VACÍO · Optional.empty()',
        note: found ? 'Entidad devuelta al Service para validar si el stock alcanza' : 'Al estar vacío, el Service lanzará 404 en el siguiente paso',
        language: 'java',
        code: found
          ? `Producto producto = Producto { id: ${found.id}L, nombre: "${found.nombre}", cantidadDisponible: ${found.cantidad_disponible} };`
          : `Optional<Producto> resultado = Optional.empty();`,
        originId: 'boot-flyway-v1',
      },
      runtimeIO: {
        input: `SELECT WHERE id = ${productoId}`,
        output: found ? `Optional.of(Producto("${found.nombre}", stock=${found.cantidad_disponible}))` : 'Optional.empty()',
      },
    },
  ];

  if (!found) {
    const errJson = JSON.stringify({ status: 404, error: 'Not Found', mensaje: `Producto no encontrado con ID: ${productoId}`, path: '/api/inventario/reservas' }, null, 2);
    steps.push(
      {
        station: 'service',
        phase: 'ERROR ✕',
        shape: 'EXCEPCIÓN',
        isError: true,
        cardTitle: 'RecursoNoEncontradoException',
        cardLines: ['Optional.empty() en línea 46', 'Corta antes de guardar'],
        caption: 'No existe ese productoId; el servicio corta la transacción.',
        execChip: '▶ InventarioServicio.java:46 · .orElseThrow(RecursoNoEncontradoException)',
        originId: 'req-err-404',
        liveData: {
          kind: 'EXCEPCIÓN JAVA (RuntimeException)',
          note: 'Al ser RuntimeException, Spring hace rollback automático y salta al Handler',
          language: 'java',
          code: `throw new RecursoNoEncontradoException(\n    "Producto no encontrado con ID: ${productoId}"\n);`,
          originId: 'req-err-404',
        },
        runtimeIO: { input: 'Optional.empty()', output: `throw RecursoNoEncontradoException("Producto no encontrado con ID: ${productoId}")` },
      },
      {
        station: 'error',
        phase: 'VUELTA ← 404',
        shape: 'HTTP 404',
        isError: true,
        cardTitle: '404 Not Found · ErrorDetalleDTO',
        cardLines: ['status: 404', `Producto no encontrado con ID: ${productoId}`],
        caption: 'GlobalExceptionHandler responde 404 sin tocar las tablas.',
        execChip: '▶ GlobalExceptionHandler.java:27 · manejarRecursoNoEncontrado()',
        originId: 'req-handler-404',
        liveData: {
          kind: 'JSON HTTP 404 · ErrorDetalleDTO',
          note: 'DTO de error serializado a JSON por Jackson',
          language: 'http',
          code: `HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n${errJson}`,
          originId: 'req-handler-404',
        },
        runtimeIO: { input: 'RecursoNoEncontradoException', output: errJson },
      },
    );
    return { outcome: '404', steps, dbPatch: null };
  }

  if (found.cantidad_disponible < cantidad) {
    const errJson = JSON.stringify({
      status: 409,
      error: 'Conflict',
      mensaje: `Stock insuficiente para el producto '${found.nombre}'. Disponible: ${found.cantidad_disponible}, Solicitado: ${cantidad}`,
      path: '/api/inventario/reservas',
    }, null, 2);
    steps.push(
      {
        station: 'service',
        phase: 'ERROR ✕',
        shape: 'EXCEPCIÓN',
        isError: true,
        cardTitle: 'StockInsuficienteException',
        cardLines: [`Stock: ${found.cantidad_disponible} < Pedido: ${cantidad}`, 'No llama a save()'],
        caption: 'Falta stock; lanza excepción y revierte la transacción.',
        execChip: `▶ InventarioServicio.java:48-49 · if (${found.cantidad_disponible} < ${cantidad}) throw`,
        originId: 'req-err-409',
        liveData: {
          kind: 'ENTIDAD Producto → EXCEPCIÓN JAVA',
          note: 'Compara el stock real de la entidad contra request.getCantidad()',
          language: 'java',
          code: `// Producto leído: "${found.nombre}" (cantidadDisponible = ${found.cantidad_disponible})\nif (${found.cantidad_disponible} < ${cantidad}) { // true!\n    throw new StockInsuficienteException("Disponible: ${found.cantidad_disponible}, Solicitado: ${cantidad}");\n}`,
          originId: 'req-err-409',
        },
        runtimeIO: { input: `${found.nombre} (stock=${found.cantidad_disponible}) vs cant=${cantidad}`, output: `throw StockInsuficienteException` },
      },
      {
        station: 'error',
        phase: 'VUELTA ← 409',
        shape: 'HTTP 409',
        isError: true,
        cardTitle: '409 Conflict · ErrorDetalleDTO',
        cardLines: ['status: 409 Conflict', `Disponible: ${found.cantidad_disponible} · Pedido: ${cantidad}`],
        caption: 'GlobalExceptionHandler responde 409 Conflict y el stock queda intacto.',
        execChip: '▶ GlobalExceptionHandler.java:15 · manejarStockInsuficiente()',
        originId: 'req-handler-409',
        liveData: {
          kind: 'JSON HTTP 409 · ErrorDetalleDTO',
          note: 'ErrorDetalleDTO serializado a JSON (las tablas no sufrieron cambios)',
          language: 'http',
          code: `HTTP/1.1 409 Conflict\nContent-Type: application/json\n\n${errJson}`,
          originId: 'req-handler-409',
        },
        runtimeIO: { input: 'StockInsuficienteException', output: errJson },
      },
    );
    return { outcome: '409', steps, dbPatch: null };
  }

  const newStock = found.cantidad_disponible - cantidad;
  const respJson = JSON.stringify({
    id: nextReservaId,
    productoId: found.id,
    nombreProducto: found.nombre,
    pedidoId,
    cantidad,
    estado: 'ACTIVA',
  }, null, 2);

  steps.push(
    {
      station: 'service',
      phase: 'VALIDA ✓',
      shape: '@ENTITY',
      cardTitle: 'Entidad Producto + nueva Reserva',
      cardLines: [`${found.cantidad_disponible} >= ${cantidad} ✓`, `stock: ${found.cantidad_disponible} → ${newStock}`],
      caption: 'Comprueba stock, descuenta en RAM e instancia la entidad Reserva.',
      execChip: `▶ InventarioServicio.java:48, :55 y :58 · setCantidadDisponible(${newStock}) + new Reserva()`,
      originId: 'req-service-check',
      liveData: {
        kind: 'ENTIDADES JPA EN RAM (Producto + Reserva)',
        note: 'Objetos @Entity en memoria Java antes de enviarlos al repositorio',
        language: 'java',
        code: `Producto { id: ${found.id}L, nombre: "${found.nombre}", cantidadDisponible: ${newStock} } // era ${found.cantidad_disponible}\nReserva  { id: null, producto: Producto#${found.id}, pedidoId: ${pedidoId}L, cantidad: ${cantidad}, estado: ACTIVA }`,
        originId: 'req-service-check',
      },
      runtimeIO: { input: `Producto #${found.id} (stock=${found.cantidad_disponible})`, output: `Producto(stock=${newStock}) + Reserva(id=null, ACTIVA)` },
    },
    {
      station: 'repository',
      phase: '2° GUARDA (WRITE)',
      shape: 'SQL WRITE',
      cardTitle: 'save(producto) + save(reserva)',
      cardLines: [`UPDATE productos SET stock=${newStock}`, `INSERT INTO reservas (prod=${found.id}, cant=${cantidad})`],
      caption: 'Ahora sí guarda: UPDATE del stock e INSERT de la reserva.',
      execChip: '▶ InventarioServicio.java:56 y :59 · save(producto) + save(reserva)',
      originId: 'req-save-sql',
      liveData: {
        kind: 'SENTENCIAS SQL · UPDATE + INSERT',
        note: 'Hibernate traduce ambos save() a SQL real dentro de la misma transacción',
        language: 'sql',
        code: `UPDATE productos SET cantidad_disponible = ${newStock} WHERE id = ${found.id};\nINSERT INTO reservas (producto_id, pedido_id, cantidad, estado)\nVALUES (${found.id}, ${pedidoId}, ${cantidad}, 'ACTIVA');`,
        originId: 'req-save-sql',
      },
      runtimeIO: { input: `Producto(stock=${newStock}) + new Reserva(ACTIVA)`, output: 'SQL UPDATE productos + INSERT INTO reservas' },
    },
    {
      station: 'database',
      phase: 'PERSISTE EN BD',
      shape: 'FILA BD',
      appliesDb: true,
      cardTitle: `Fila reservas #${nextReservaId}`,
      cardLines: [`id=${nextReservaId} · prod=${found.id} · cant=${cantidad}`, `estado=ACTIVA · stock ahora=${newStock}`],
      caption: 'PostgreSQL guarda ambas operaciones y asigna el ID autoincremental.',
      execChip: `▶ PostgreSQL inventariodb · COMMIT + id=${nextReservaId} (BIGSERIAL)`,
      originId: 'req-db-commit',
      liveData: {
        kind: 'FILA EN DISCO (PostgreSQL inventariodb)',
        note: 'BIGSERIAL asigna la clave primaria y Hibernate la rellena en la entidad guardada',
        language: 'sql',
        code: `-- tabla productos -> fila id=${found.id} ahora tiene cantidad_disponible = ${newStock}\n-- tabla reservas  -> nueva fila insertada:\n(id=${nextReservaId}, producto_id=${found.id}, pedido_id=${pedidoId}, cantidad=${cantidad}, estado='ACTIVA')`,
        originId: 'req-db-commit',
      },
      runtimeIO: { input: 'UPDATE productos + INSERT INTO reservas', output: `Reserva guardada con id=${nextReservaId} en inventariodb` },
    },
    {
      station: 'mapper',
      phase: 'VUELTA ← MAPEO',
      shape: 'MAPPER',
      cardTitle: 'ReservaMapper.toDTO(guardada)',
      cardLines: [`Entidad Reserva → ReservaResponseDTO`, `id=${nextReservaId} · "${found.nombre}"`],
      caption: 'ReservaMapper convierte la entidad guardada en ReservaResponseDTO plano.',
      execChip: '▶ InventarioServicio.java:61 → ReservaMapper.java:8 · toDTO(guardada)',
      originId: 'req-mapper',
      liveData: {
        kind: 'DTO JAVA · ReservaResponseDTO',
        note: 'Objeto plano de salida (ya no es @Entity ni tiene relaciones @ManyToOne LAZY)',
        language: 'java',
        code: `ReservaResponseDTO respuesta = new ReservaResponseDTO(\n    ${nextReservaId}L, // id\n    ${found.id}L, // productoId\n    "${found.nombre}", // nombreProducto\n    ${pedidoId}L, // pedidoId\n    ${cantidad}, // cantidad\n    EstadoReserva.ACTIVA\n);`,
        originId: 'req-mapper',
      },
      runtimeIO: { input: `Reserva(id=${nextReservaId}, Producto LAZY, ACTIVA)`, output: `ReservaResponseDTO(id=${nextReservaId}, nombreProducto="${found.nombre}", ACTIVA)` },
    },
    {
      station: 'controller',
      phase: 'VUELTA ← 201',
      shape: 'HTTP 201',
      cardTitle: '201 Created · JSON final',
      cardLines: [`id: ${nextReservaId} · cantidad: ${cantidad}`, `estado: "ACTIVA"`],
      caption: 'El controlador devuelve HTTP 201 Created con el JSON final.',
      execChip: '▶ InventarioControlador.java:83 · ResponseEntity.status(CREATED)',
      originId: 'req-controller-out',
      liveData: {
        kind: 'TEXTO JSON (HTTP 201 Created)',
        note: 'Jackson serializa ReservaResponseDTO a texto JSON y lo envía al cliente',
        language: 'http',
        code: `HTTP/1.1 201 Created\nContent-Type: application/json\n\n${respJson}`,
        originId: 'req-controller-out',
      },
      runtimeIO: { input: `ReservaResponseDTO(id=${nextReservaId})`, output: respJson },
    },
  );

  return {
    outcome: '201',
    mapperLabel: 'ReservaMapper',
    steps,
    dbPatch: {
      type: 'CREATE_RESERVA',
      productoId: found.id,
      newStock,
      newReserva: { id: nextReservaId, producto_id: found.id, pedido_id: pedidoId, cantidad, estado: 'ACTIVA' },
    },
  };
}
