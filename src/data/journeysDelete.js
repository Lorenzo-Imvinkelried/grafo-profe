/**
 * Constructores de viaje para los 2 endpoints DELETE de InventarioControlador:
 * - DELETE /api/inventario/reservas/{id} (con idempotencia real)
 * - DELETE /api/inventario/pedidos/{pedidoId}/reservas (query derivada + bucle)
 */

export function buildDeleteOneJourney(form, dbProductos, dbReservas) {
  const id = Number(form.reservaId);
  const res = dbReservas.find((r) => r.id === id) || null;
  const prod = res ? dbProductos.find((p) => p.id === res.producto_id) : null;
  const steps = [
    {
      station: 'client', phase: 'IDA →', shape: 'HTTP DELETE',
      cardTitle: `DELETE /reservas/${id}`, cardLines: [`PathVariable id = ${id}`, 'Sin RequestDTO (vía Swagger)'],
      caption: 'Envía HTTP DELETE para liberar la reserva indicada.',
      execChip: `▶ Swagger UI / Cliente HTTP · DELETE /api/inventario/reservas/${id}`,
      originId: 'api-swagger-sender',
      liveData: { kind: 'PETICIÓN HTTP DELETE (sin RequestDTO)', note: 'Sin cuerpo JSON: el ID viaja en la URL', language: 'http', code: `DELETE /api/inventario/reservas/${id} HTTP/1.1\nHost: localhost:8081`, originId: 'api-swagger-sender' },
    },
    {
      station: 'controller', phase: 'IDA →', shape: '@PathVariable',
      cardTitle: `liberarReserva(${id}L)`, cardLines: [`@PathVariable Long id = ${id}L`, 'Delega al servicio'],
      caption: 'El controlador extrae el ID y llama a servicio.liberarReserva.',
      execChip: `▶ InventarioControlador.java:90-93 · servicio.liberarReserva(${id}L)`,
      originId: 'api-del-one-ctrl',
      liveData: { kind: 'PARÁMETRO JAVA · Long id', note: 'Extraído por @PathVariable("id")', language: 'java', code: `return ResponseEntity.ok(servicio.liberarReserva(${id}L));`, originId: 'api-del-one-ctrl' },
    },
    {
      station: 'service', phase: 'IDA → SERVICE', shape: '@Transactional',
      cardTitle: `liberarReserva(${id}L)`, cardLines: ['Abre transacción', `Busca reserva #${id} primero`],
      caption: 'Abre @Transactional y pide buscar la reserva por ID.',
      execChip: `▶ InventarioServicio.java:64-66 · reservaRepositorio.findById(${id}L)`,
      originId: 'api-del-one-svc',
      liveData: { kind: 'LLAMADA EN SERVICE (@Transactional)', note: 'Primero lee la reserva para verificar si existe y si está ACTIVA', language: 'java', code: `Reserva reserva = reservaRepositorio.findById(${id}L)\n    .orElseThrow(() -> new RecursoNoEncontradoException("Reserva no encontrada con ID: ${id}"));`, originId: 'api-del-one-svc' },
    },
    {
      station: 'repository', phase: '1° CONSULTA (SELECT)', shape: 'SELECT',
      cardTitle: `ReservaRepositorio.findById(${id})`, cardLines: ['SELECT * FROM reservas', `WHERE id = ${id}`],
      caption: 'Hibernate consulta la tabla reservas por clave primaria.',
      execChip: `▶ ReservaRepositorio → SELECT ... FROM reservas WHERE id = ${id}`,
      originId: 'req-repo-res',
      liveData: { kind: 'CONSULTA SQL · SELECT', note: 'Lee la fila de la reserva en PostgreSQL', language: 'sql', code: `SELECT * FROM reservas WHERE id = ${id};`, originId: 'req-repo-res' },
    },
    {
      station: 'database', phase: 'BD → @ENTITY', shape: res ? '@ENTITY' : '0 FILAS',
      cardTitle: res ? `PostgreSQL → @Entity Reserva #${res.id}` : 'PostgreSQL → 0 filas',
      cardLines: res ? [`estado=${res.estado} · cant=${res.cantidad}`, `producto_id=${res.producto_id}`] : [`No existe id=${id}`, 'Optional.empty()'],
      caption: res ? 'PostgreSQL devuelve la fila y Hibernate hidrata la entidad Reserva.' : 'PostgreSQL no encuentra esa reserva y devuelve Optional.empty().',
      execChip: res ? `▶ PostgreSQL → @Entity Reserva #${res.id} (${res.estado})` : '▶ PostgreSQL → 0 filas (Optional.empty)',
      originId: 'req-entity',
      liveData: {
        kind: res ? 'ENTIDAD JPA LEÍDA · @Entity Reserva' : 'RESULTADO VACÍO · Optional.empty()',
        note: res ? 'Vuelve al Service para decidir si repone stock o es idempotente' : 'El Service lanzará 404 en el siguiente paso',
        language: 'java',
        code: res ? `Reserva { id: ${res.id}L, productoId: ${res.producto_id}L, cantidad: ${res.cantidad}, estado: ${res.estado} }` : `Optional<Reserva> resultado = Optional.empty();`,
        originId: 'req-entity',
      },
    },
  ];

  if (!res) {
    const errJson = JSON.stringify({ status: 404, error: 'Not Found', mensaje: `Reserva no encontrada con ID: ${id}`, path: `/api/inventario/reservas/${id}` }, null, 2);
    steps.push(
      {
        station: 'service', phase: 'ERROR ✕', shape: 'EXCEPCIÓN', isError: true,
        cardTitle: 'RecursoNoEncontradoException', cardLines: [`No existe reserva #${id}`, 'Corta transacción'],
        caption: 'No existe esa reserva; lanza excepción y revierte.',
        execChip: '▶ InventarioServicio.java:67 · .orElseThrow(RecursoNoEncontradoException)',
        originId: 'api-del-one-svc',
        liveData: { kind: 'EXCEPCIÓN JAVA (404)', note: 'Sin reservas con ese ID en tabla reservas', language: 'java', code: `throw new RecursoNoEncontradoException("Reserva no encontrada con ID: ${id}");`, originId: 'api-del-one-svc' },
      },
      {
        station: 'error', phase: 'VUELTA ← 404', shape: 'HTTP 404', isError: true,
        cardTitle: '404 Not Found · ErrorDetalleDTO', cardLines: ['status: 404', `Reserva #${id} no encontrada`],
        caption: 'GlobalExceptionHandler responde 404 Not Found.',
        execChip: '▶ GlobalExceptionHandler.java:27 · manejarRecursoNoEncontrado()',
        originId: 'req-handler-404',
        liveData: { kind: 'JSON HTTP 404 · ErrorDetalleDTO', note: 'Tip: creá una reserva con POST o "+ Fila" en la tabla', language: 'http', code: `HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n${errJson}`, originId: 'req-handler-404' },
      },
    );
    return { outcome: '404', mapperLabel: 'ReservaMapper', dbPatch: null, steps };
  }

  const wasActive = res.estado === 'ACTIVA';
  const newStock = prod ? (wasActive ? prod.cantidad_disponible + res.cantidad : prod.cantidad_disponible) : 0;
  const respJson = JSON.stringify({
    id: res.id, productoId: res.producto_id, nombreProducto: prod?.nombre || 'Producto', pedidoId: res.pedido_id, cantidad: res.cantidad, estado: 'LIBERADA',
  }, null, 2);

  if (wasActive) {
    steps.push(
      {
        station: 'service', phase: 'REPONE STOCK', shape: '@ENTITY',
        cardTitle: 'ACTIVA → LIBERADA', cardLines: [`stock: ${prod?.cantidad_disponible} → ${newStock}`, 'Suma cantidad devuelta'],
        caption: 'Estaba ACTIVA: pasa a LIBERADA y suma las unidades al producto.',
        execChip: `▶ InventarioServicio.java:69-72 · estado=LIBERADA, stock + ${res.cantidad}`,
        originId: 'api-del-one-svc',
        liveData: { kind: 'ENTIDADES MODIFICADAS EN RAM', note: 'Repone stock en Producto y cambia estado a LIBERADA', language: 'java', code: `reserva.setEstado(EstadoReserva.LIBERADA);\nproducto.setCantidadDisponible(${prod?.cantidad_disponible} + ${res.cantidad}); // = ${newStock}`, originId: 'api-del-one-svc' },
      },
      {
        station: 'repository', phase: '2° GUARDA (UPDATE)', shape: 'SQL UPDATE',
        cardTitle: 'save(producto) + save(reserva)', cardLines: [`UPDATE productos SET stock=${newStock}`, `UPDATE reservas SET estado='LIBERADA'`],
        caption: 'Hibernate ejecuta ambos UPDATE dentro de la misma transacción.',
        execChip: '▶ InventarioServicio.java:73-74 · save(producto) + save(reserva)',
        originId: 'api-del-one-svc',
        liveData: { kind: 'SENTENCIAS SQL · 2 UPDATE', note: 'Actualiza ambas tablas atómicamente', language: 'sql', code: `UPDATE productos SET cantidad_disponible = ${newStock} WHERE id = ${res.producto_id};\nUPDATE reservas SET estado = 'LIBERADA' WHERE id = ${res.id};`, originId: 'api-del-one-svc' },
      },
      {
        station: 'database', phase: 'PERSISTE EN BD', shape: 'COMMIT', appliesDb: true,
        cardTitle: `Reserva #${res.id} LIBERADA`, cardLines: [`Stock producto #${res.producto_id}: ${newStock}`, 'Estado guardado: LIBERADA'],
        caption: 'PostgreSQL confirma la reposición de stock y el estado LIBERADA.',
        execChip: `▶ PostgreSQL · COMMIT (reserva #${res.id} = LIBERADA)`,
        originId: 'req-db-commit',
        liveData: { kind: 'FILAS ACTUALIZADAS EN POSTGRESQL', note: 'La fila NO se borra físicamente: queda auditada como LIBERADA', language: 'sql', code: `-- productos#${res.producto_id}: cantidad_disponible = ${newStock}\n-- reservas#${res.id}: estado = 'LIBERADA'`, originId: 'req-db-commit' },
      },
    );
  } else {
    steps.push({
      station: 'service', phase: 'IDEMPOTENTE ✓', shape: 'SIN CAMBIOS',
      cardTitle: 'Ya estaba LIBERADA', cardLines: ['if (estado == ACTIVA) → false', 'No suma stock dos veces'],
      caption: 'Ya estaba LIBERADA: por idempotencia no toca stock ni escribe SQL.',
      execChip: '▶ InventarioServicio.java:69 · if (ACTIVA) es false (idempotente)',
      originId: 'api-del-one-svc',
      liveData: { kind: 'CONTROL DE IDEMPOTENCIA', note: 'Reintentar DELETE no duplica la reposición de stock', language: 'java', code: `if (reserva.getEstado() == EstadoReserva.ACTIVA) { // false (ya es LIBERADA)\n    // Se salta todo el bloque: 0 UPDATE en PostgreSQL\n}`, originId: 'api-del-one-svc' },
    });
  }

  steps.push(
    {
      station: 'mapper', phase: 'VUELTA ← MAPEO', shape: 'MAPPER',
      cardTitle: 'ReservaMapper.toDTO(reserva)', cardLines: [`id=${res.id} · estado=LIBERADA`, 'Arma ReservaResponseDTO'],
      caption: 'ReservaMapper convierte la reserva en ReservaResponseDTO.',
      execChip: '▶ InventarioServicio.java:77 → ReservaMapper.java:8 · toDTO()',
      originId: 'req-mapper',
      liveData: { kind: 'DTO JAVA · ReservaResponseDTO', note: 'DTO plano con estado LIBERADA', language: 'java', code: `new ReservaResponseDTO(${res.id}L, ${res.producto_id}L, "${prod?.nombre || 'Producto'}", ${res.pedido_id}L, ${res.cantidad}, EstadoReserva.LIBERADA);`, originId: 'req-mapper' },
    },
    {
      station: 'controller', phase: 'VUELTA ← 200', shape: 'HTTP 200',
      cardTitle: '200 OK · JSON LIBERADA', cardLines: [`id: ${res.id}`, 'estado: "LIBERADA"'],
      caption: 'Devuelve HTTP 200 OK con la reserva liberada en JSON.',
      execChip: '▶ InventarioControlador.java:93 · ResponseEntity.ok(...)',
      originId: 'api-del-one-ctrl',
      liveData: { kind: 'TEXTO JSON (HTTP 200 OK)', note: 'Respuesta final serializada por Jackson', language: 'http', code: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n${respJson}`, originId: 'api-del-one-ctrl' },
    },
  );

  return {
    outcome: '200',
    mapperLabel: 'ReservaMapper',
    dbPatch: wasActive ? { type: 'RELEASE_LIST', reservaIds: [res.id] } : null,
    steps,
  };
}

export function buildDeletePedidoJourney(form, dbProductos, dbReservas) {
  const pedidoId = Number(form.deletePedidoId);
  const activas = dbReservas.filter((r) => r.pedido_id === pedidoId && r.estado === 'ACTIVA');
  const outList = activas.map((r) => ({
    id: r.id,
    productoId: r.producto_id,
    nombreProducto: dbProductos.find((p) => p.id === r.producto_id)?.nombre || 'Producto',
    pedidoId: r.pedido_id,
    cantidad: r.cantidad,
    estado: 'LIBERADA',
  }));
  const jsonOut = JSON.stringify(outList, null, 2);

  const steps = [
    {
      station: 'client', phase: 'IDA →', shape: 'HTTP DELETE',
      cardTitle: `DELETE /pedidos/${pedidoId}/reservas`, cardLines: [`pedidoId = ${pedidoId}`, 'Ej: pedido cancelado'],
      caption: 'Pide liberar todas las reservas activas de un pedido.',
      execChip: `▶ InventarioClient.java:61 · DELETE /pedidos/${pedidoId}/reservas`,
      originId: 'api-del-ped-sender',
      liveData: { kind: 'PETICIÓN HTTP DELETE', note: 'Llamada típica de servicio-pedidos al cancelar un pedido', language: 'http', code: `DELETE /api/inventario/pedidos/${pedidoId}/reservas HTTP/1.1\nHost: localhost:8081`, originId: 'api-del-ped-sender' },
    },
    {
      station: 'controller', phase: 'IDA →', shape: '@PathVariable',
      cardTitle: `liberarReservasPorPedido(${pedidoId}L)`, cardLines: [`@PathVariable pedidoId = ${pedidoId}L`, 'Delega al servicio'],
      caption: 'Extrae pedidoId de la URL y llama al servicio.',
      execChip: `▶ InventarioControlador.java:100-103 · liberarReservasPorPedido(${pedidoId}L)`,
      originId: 'api-del-ped-ctrl',
      liveData: { kind: 'PARÁMETRO JAVA · Long pedidoId', note: 'Extraído por @PathVariable("pedidoId")', language: 'java', code: `return ResponseEntity.ok(servicio.liberarReservasPorPedido(${pedidoId}L));`, originId: 'api-del-ped-ctrl' },
    },
    {
      station: 'service', phase: 'IDA → SERVICE', shape: '@Transactional',
      cardTitle: `findByPedidoIdAndEstado(${pedidoId}, ACTIVA)`, cardLines: ['Abre transacción', 'Usa query derivada JPA'],
      caption: 'Abre @Transactional y pide solo las reservas ACTIVAS del pedido.',
      execChip: `▶ InventarioServicio.java:82 · findByPedidoIdAndEstado(${pedidoId}L, ACTIVA)`,
      originId: 'api-del-ped-svc',
      liveData: { kind: 'QUERY DERIVADA EN SERVICE', note: 'Spring Data JPA deduce el WHERE del nombre del método', language: 'java', code: `List<Reserva> reservasActivas =\n    reservaRepositorio.findByPedidoIdAndEstado(${pedidoId}L, EstadoReserva.ACTIVA);`, originId: 'api-del-ped-svc' },
    },
    {
      station: 'repository', phase: '1° CONSULTA (SELECT)', shape: 'SELECT WHERE',
      cardTitle: `findByPedidoIdAndEstado(${pedidoId})`, cardLines: ['Usa índice idx_reservas_pedido', 'Filtra estado = ACTIVA'],
      caption: 'Hibernate ejecuta SELECT filtrando por pedido_id y estado ACTIVA.',
      execChip: `▶ ReservaRepositorio.java:15 → SELECT WHERE pedido_id=${pedidoId} AND estado='ACTIVA'`,
      originId: 'req-repo-res',
      liveData: { kind: 'CONSULTA SQL · SELECT DERIVADO', note: 'Aprovecha el índice idx_reservas_pedido creado en V1', language: 'sql', code: `SELECT * FROM reservas\nWHERE pedido_id = ${pedidoId} AND estado = 'ACTIVA';`, originId: 'req-repo-res' },
    },
    {
      station: 'database', phase: 'BD → @ENTITY', shape: `${activas.length} @ENTITY`,
      cardTitle: `PostgreSQL → ${activas.length} activa(s)`, cardLines: [`List<Reserva> (${activas.length})`, 'Vuelve al Service'],
      caption: `PostgreSQL devuelve ${activas.length} reserva(s) activa(s) como entidades Reserva.`,
      execChip: `▶ PostgreSQL → List<@Entity Reserva> (${activas.length} fila/s)`,
      originId: 'req-entity',
      liveData: {
        kind: `ENTIDADES LEÍDAS · List<Reserva> (${activas.length})`,
        note: 'Entidades JPA activas que el Service recorrerá en el bucle for',
        language: 'java',
        code: activas.length > 0 ? activas.map((r) => `Reserva { id=${r.id}L, prod=${r.producto_id}L, cant=${r.cantidad}, estado=ACTIVA }`).join('\n') : 'List<Reserva> [] // 0 filas activas',
        originId: 'req-entity',
      },
    },
  ];

  if (activas.length > 0) {
    steps.push(
      {
        station: 'service', phase: 'BUCLE FOR', shape: `${activas.length} @ENTITY`,
        cardTitle: `Libera ${activas.length} reserva(s)`, cardLines: ['Pasa cada una a LIBERADA', 'Repone stock en cada producto'],
        caption: 'Recorre cada reserva activa, la libera y suma el stock.',
        execChip: `▶ InventarioServicio.java:84-87 · for (${activas.length} reservas) libera y suma stock`,
        originId: 'api-del-ped-svc',
        liveData: { kind: `BUCLE EN RAM (${activas.length} reservas)`, note: 'Todas comparten la misma transacción @Transactional', language: 'java', code: activas.map((r) => `// Reserva #${r.id}: estado -> LIBERADA, Producto #${r.producto_id} stock + ${r.cantidad}`).join('\n'), originId: 'api-del-ped-svc' },
      },
      {
        station: 'repository', phase: '2° GUARDA (UPDATE)', shape: 'SQL UPDATE',
        cardTitle: 'save(producto) + save(reserva)', cardLines: [`${activas.length}x UPDATE productos`, `${activas.length}x UPDATE reservas`],
        caption: 'Hibernate genera los UPDATE de stock y estado para cada fila.',
        execChip: '▶ InventarioServicio.java:88-89 · save(producto) + save(reserva)',
        originId: 'req-repo-res',
        liveData: { kind: 'SENTENCIAS SQL · UPDATE', note: 'Ejecutadas dentro de la misma transacción @Transactional', language: 'sql', code: activas.map((r) => `UPDATE reservas SET estado = 'LIBERADA' WHERE id = ${r.id}; -- stock prod #${r.producto_id} + ${r.cantidad}`).join('\n'), originId: 'req-repo-res' },
      },
      {
        station: 'database', phase: 'PERSISTE EN BD', shape: 'COMMIT', appliesDb: true,
        cardTitle: `${activas.length} reserva(s) LIBERADAS`, cardLines: ['Stock repuesto en productos', 'COMMIT atómico'],
        caption: 'PostgreSQL guarda todos los UPDATE y confirma la transacción.',
        execChip: `▶ PostgreSQL · COMMIT (${activas.length} reservas → LIBERADA)`,
        originId: 'req-db-commit',
        liveData: { kind: 'COMMIT EN POSTGRESQL', note: 'Si fallara una, se revierten todas por @Transactional', language: 'sql', code: activas.map((r) => `-- COMMIT: reserva #${r.id} LIBERADA, producto #${r.producto_id} +${r.cantidad} stock`).join('\n'), originId: 'req-db-commit' },
      },
    );
  } else {
    steps.push({
      station: 'service', phase: 'VACÍO (0 ACTIVAS)', shape: 'List[]',
      cardTitle: '0 reservas activas', cardLines: [`Pedido #${pedidoId} sin activas`, 'No ejecuta ningún UPDATE'],
      caption: 'No hay reservas activas para ese pedido; devuelve lista vacía.',
      execChip: '▶ InventarioServicio.java:84 · bucle for con 0 iteraciones',
      originId: 'api-del-ped-svc',
      liveData: { kind: 'LISTA VACÍA · List.of()', note: 'Comportamiento limpio e idempotente (HTTP 200 con [])', language: 'java', code: 'List<Reserva> reservasActivas = List.of(); // 0 cambios en BD', originId: 'api-del-ped-svc' },
    });
  }

  steps.push(
    {
      station: 'mapper', phase: 'VUELTA ← MAPEO', shape: 'MAPPER',
      cardTitle: 'ReservaMapper::toDTO', cardLines: [`Mapea ${outList.length} ítem(s)`, 'List<Reserva> → List<DTO>'],
      caption: 'ReservaMapper transforma la lista liberada en DTOs de respuesta.',
      execChip: '▶ InventarioServicio.java:92-94 → ReservaMapper.java:8',
      originId: 'req-mapper',
      liveData: { kind: `LISTA DE DTOs · ${outList.length} elemento(s)`, note: 'Proyección lista para JSON', language: 'json', code: jsonOut, originId: 'req-mapper' },
    },
    {
      station: 'controller', phase: 'VUELTA ← 200', shape: 'HTTP 200',
      cardTitle: `200 OK · ${outList.length} liberada(s)`, cardLines: ['Array JSON final', 'Serializado por Jackson'],
      caption: 'Devuelve HTTP 200 OK con las reservas liberadas en JSON.',
      execChip: '▶ InventarioControlador.java:103 · ResponseEntity.ok(...)',
      originId: 'api-del-ped-ctrl',
      liveData: { kind: 'TEXTO JSON (HTTP 200 OK)', note: 'Array JSON de respuesta', language: 'http', code: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n${jsonOut}`, originId: 'api-del-ped-ctrl' },
    },
  );

  return {
    outcome: '200',
    mapperLabel: 'ReservaMapper',
    dbPatch: activas.length > 0 ? { type: 'RELEASE_LIST', reservaIds: activas.map((r) => r.id) } : null,
    steps,
  };
}
