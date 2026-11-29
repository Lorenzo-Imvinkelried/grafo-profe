/**
 * Mapa rápido de transformaciones (Ida y Vuelta) para el panel izquierdo de cada API.
 * Cada bloque indica forma del dato, archivo real y "por qué es esto y no otra cosa".
 */

export const ENDPOINT_QUICK_MAPS = {
  'get-list': {
    ida: [
      {
        label: 'HTTP GET',
        file: 'Swagger / URL',
        station: 'client',
        originId: 'api-swagger-sender',
        whyThis: 'Es un GET de lectura sin body JSON: HTTP (RFC 9110) desaconseja enviar body en GET y los navegadores (fetch) lo bloquean.',
      },
      {
        label: 'Controller (sin DTO)',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-get-list-ctrl',
        whyThis: 'No crea ningún RequestDTO porque la petición no trae parámetros de entrada: solo invoca servicio.listarProductos().',
      },
      {
        label: 'SQL SELECT *',
        file: 'ProductoRepositorio.java',
        station: 'repository',
        originId: 'req-repo-prod',
        whyThis: 'JpaRepository.findAll() evita escribir SQL manual y genera SELECT sobre la tabla productos automáticamente.',
      },
      {
        label: 'List<@Entity>',
        file: 'Producto.java',
        station: 'database',
        originId: 'boot-flyway-v2',
        whyThis: 'Hibernate hidrata objetos @Entity Producto porque son los que mapean columna por columna contra PostgreSQL.',
      },
    ],
    vuelta: [
      {
        label: 'List<ProductoDTO>',
        file: 'ProductoMapper.java',
        station: 'mapper',
        originId: 'api-prod-mapper',
        whyThis: 'Se convierte @Entity → ProductoDTO en vez de devolver la entidad directo para desacoplar tu JSON público de las tablas de BD.',
      },
      {
        label: 'HTTP 200 JSON',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-get-list-ctrl',
        whyThis: 'Los objetos Java no viajan por red: Jackson serializa List<ProductoDTO> a un array JSON con código HTTP 200 OK.',
      },
    ],
  },

  'get-disp': {
    ida: [
      {
        label: 'HTTP GET + {id}',
        file: 'Swagger / URL',
        station: 'client',
        originId: 'api-swagger-sender',
        whyThis: 'En GET no se usa body JSON: cuando solo enviás un identificador, va incrustado en la ruta URL (/productos/{id}/disponibilidad).',
      },
      {
        label: '@PathVariable Long',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-get-disp-ctrl',
        whyThis: 'Es un Long suelto y NO un RequestDTO porque solo entra un único dato desde la URL; crear una clase DTO para un solo número sería innecesario.',
      },
      {
        label: 'SQL SELECT id',
        file: 'ProductoRepositorio.java',
        station: 'repository',
        originId: 'req-repo-prod',
        whyThis: 'Usa findById(id) que busca por clave primaria (PRIMARY KEY) en PostgreSQL devolviendo Optional<Producto> para manejar el caso inexistente.',
      },
      {
        label: '@Entity Producto',
        file: 'Producto.java',
        station: 'database',
        originId: 'boot-flyway-v2',
        whyThis: 'Hibernate reconstruye la entidad Producto desde la fila de PostgreSQL; recién después se decide si mapearla o lanzar 404.',
      },
    ],
    vuelta: [
      {
        label: 'DTO salida',
        file: 'ProductoMapper.java',
        station: 'mapper',
        originId: 'api-prod-mapper',
        whyThis: 'ProductoMapper crea ProductoDTO recién a la vuelta para exponer solo id, nombre y cantidadDisponible sin acoplar la API a JPA.',
      },
      {
        label: 'HTTP 200 / 404',
        file: 'Controlador / Handler',
        station: 'controller',
        originId: 'api-get-disp-ctrl',
        whyThis: 'Si existe responde 200 OK con ProductoDTO; si falta, GlobalExceptionHandler devuelve 404 Not Found con ErrorDetalleDTO (en vez de un 500).',
      },
    ],
  },

  'post-reserva': {
    ida: [
      {
        label: 'HTTP POST JSON',
        file: 'InventarioClient.java',
        station: 'client',
        originId: 'req-sender',
        whyThis: 'POST sí está diseñado para llevar body JSON porque crea un recurso nuevo enviando varios campos juntos (productoId, pedidoId, cantidad).',
      },
      {
        label: 'DTO entrada',
        file: 'ReservaRequestDTO.java',
        station: 'controller',
        originId: 'req-dto-field',
        whyThis: 'Se usa un RequestDTO y NO la @Entity Reserva para que nadie pueda inyectar un id o estado falso desde el JSON externo.',
      },
      {
        label: 'Service @Transactional',
        file: 'InventarioServicio.java',
        station: 'service',
        originId: 'req-service-enter',
        whyThis: 'El controlador nunca tiene lógica de negocio: delega al Service para abrir @Transactional y asegurar que todo se guarde o todo se revierta.',
      },
      {
        label: '1° SELECT (lee stock)',
        file: 'ProductoRepositorio.java',
        station: 'repository',
        originId: 'req-select-find',
        whyThis: 'Aunque sea POST, primero hace SELECT (findById) porque debe verificar en PostgreSQL si el producto existe y si el stock real alcanza.',
      },
      {
        label: '@Entity + 2° WRITE',
        file: 'Producto / Reserva.java',
        station: 'database',
        originId: 'req-save-sql',
        whyThis: 'Recién tras validar stock descuenta en @Entity Producto, crea @Entity Reserva ACTIVA y persiste UPDATE + INSERT atómicamente.',
      },
    ],
    vuelta: [
      {
        label: 'DTO salida',
        file: 'ReservaMapper.java',
        station: 'mapper',
        originId: 'req-mapper',
        whyThis: 'Reserva tiene @ManyToOne(LAZY) hacia Producto: ReservaMapper la aplana en ReservaResponseDTO para evitar errores de Jackson con proxies LAZY.',
      },
      {
        label: 'HTTP 201 / 404 / 409',
        file: 'Controlador / Handler',
        station: 'controller',
        originId: 'req-controller-out',
        whyThis: 'Devuelve 201 Created (recurso creado, no 200), 404 si falta el producto o 409 Conflict si falta stock (no 400 porque el JSON era válido).',
      },
    ],
  },

  'delete-one': {
    ida: [
      {
        label: 'HTTP DELETE + {id}',
        file: 'Swagger / URL',
        station: 'client',
        originId: 'api-swagger-sender',
        whyThis: 'En DELETE el recurso a liberar se identifica en la URL (/reservas/{id}) sin body JSON ni RequestDTO.',
      },
      {
        label: '@PathVariable Long',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-del-one-ctrl',
        whyThis: 'Solo hace falta el ID de la reserva; Spring lo extrae directo como Long id con @PathVariable("id").',
      },
      {
        label: '1° SELECT + Chequeo',
        file: 'InventarioServicio.java',
        station: 'service',
        originId: 'api-del-one-svc',
        whyThis: 'Lee primero la reserva para garantizar idempotencia: SOLO si está ACTIVA suma stock; si ya estaba LIBERADA no duplica la reposición.',
      },
      {
        label: '2° UPDATE (no DROP)',
        file: 'ReservaRepositorio.java',
        station: 'database',
        originId: 'req-db-commit',
        whyThis: 'No hace DELETE SQL físico: actualiza estado a LIBERADA y suma el stock en productos para conservar historial auditable.',
      },
    ],
    vuelta: [
      {
        label: 'DTO salida',
        file: 'ReservaMapper.java',
        station: 'mapper',
        originId: 'req-mapper',
        whyThis: 'Convierte la entidad Reserva (ya LIBERADA) en ReservaResponseDTO plano para devolver la confirmación al cliente.',
      },
      {
        label: 'HTTP 200 / 404',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-del-one-ctrl',
        whyThis: 'Responde 200 OK con el JSON de la reserva liberada (o 404 si ese ID de reserva no existía).',
      },
    ],
  },

  'delete-pedido': {
    ida: [
      {
        label: 'HTTP DELETE + {pedidoId}',
        file: 'InventarioClient.java',
        station: 'client',
        originId: 'api-del-ped-sender',
        whyThis: 'Lo dispara servicio-pedidos cuando un pedido se cancela o expira; pasa pedidoId en la URL sin necesidad de body JSON.',
      },
      {
        label: '@PathVariable Long',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-del-ped-ctrl',
        whyThis: 'Extrae pedidoId como Long con @PathVariable y delega al servicio sin crear ningún RequestDTO.',
      },
      {
        label: 'SELECT derivado',
        file: 'ReservaRepositorio.java',
        station: 'repository',
        originId: 'req-repo-res',
        whyThis: 'findByPedidoIdAndEstado(pedidoId, ACTIVA) deja que Spring Data JPA arme el WHERE aprovechando el índice idx_reservas_pedido.',
      },
      {
        label: 'Bucle + COMMIT',
        file: 'InventarioServicio.java',
        station: 'database',
        originId: 'api-del-ped-svc',
        whyThis: 'Todas las liberaciones corren dentro de @Transactional: o se liberan y reponen todas juntas, o ante un fallo se revierten todas.',
      },
    ],
    vuelta: [
      {
        label: 'List<ResponseDTO>',
        file: 'ReservaMapper.java',
        station: 'mapper',
        originId: 'req-mapper',
        whyThis: 'Mapea cada Reserva liberada a ReservaResponseDTO usando stream().map(ReservaMapper::toDTO).',
      },
      {
        label: 'HTTP 200 JSON []',
        file: 'InventarioControlador.java',
        station: 'controller',
        originId: 'api-del-ped-ctrl',
        whyThis: 'Devuelve 200 OK con el array de reservas liberadas (o [] vacío si no había activas, siendo 100% idempotente).',
      },
    ],
  },
};
