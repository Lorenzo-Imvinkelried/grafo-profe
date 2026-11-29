/**
 * Fragmentos 100% verbatim para los endpoints GET y DELETE de InventarioControlador,
 * InventarioServicio, ProductoDTO, ProductoMapper e InventarioClient.
 */

export const API_SNIPPETS = {
  controllerGetList: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 45,
    code: `    @GetMapping("/productos")
    // Descripción corta que aparece al lado del endpoint en Swagger
    @Operation(summary = "Listar todos los productos")
    public ResponseEntity<List<ProductoDTO>> listarProductos() {
        // ResponseEntity -> es la respuesta HTTP completa, codigo estados 200OK,
        // headers y cuerpo
        // <List> -> indica el cuerpo de la respuesta es una lista (que despues es un
        // array json)
        // tipo cada elemento de la lista que es ProductoDTO.java
        // este método devuelve una respuesta HTTP cuyo contenido es una lista de
        // productos
        // Pide la lista al servicio y responde HTTP 200 OK con el JSON de productos
        return ResponseEntity.ok(servicio.listarProductos());
    }`,
  },

  controllerGetDisp: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 62,
    code: `    @GetMapping("/productos/{id}/disponibilidad")
    @Operation(summary = "Consultar disponibilidad de stock de un producto")
    // @PathVariable("id") extrae el número {id} de la URL y lo mete en la variable
    // Long id
    public ResponseEntity<ProductoDTO> consultarDisponibilidad(@PathVariable("id") Long id) {
        // Consulta el producto en el servicio y devuelve HTTP 200 OK (si no existe, el
        // handler devuelve 404)
        return ResponseEntity.ok(servicio.consultarDisponibilidad(id));
    }`,
  },

  controllerDeleteOne: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 88,
    code: `    @DeleteMapping("/reservas/{id}")
    @Operation(summary = "Liberar una reserva existente por su ID")
    public ResponseEntity<ReservaResponseDTO> liberarReserva(@PathVariable("id") Long id) {
        // Pasa la reserva a LIBERADA, devuelve el stock y responde HTTP 200 OK con el
        // resultado
        return ResponseEntity.ok(servicio.liberarReserva(id));
    }`,
  },

  controllerDeletePedido: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 98,
    code: `    @DeleteMapping("/pedidos/{pedidoId}/reservas")
    @Operation(summary = "Liberar todas las reservas asociadas a un pedido")
    public ResponseEntity<List<ReservaResponseDTO>> liberarReservasPorPedido(@PathVariable("pedidoId") Long pedidoId) {
        // Libera todas las reservas activas de ese pedido, repone el stock y responde
        // HTTP 200 OK con la lista
        return ResponseEntity.ok(servicio.liberarReservasPorPedido(pedidoId));
    }`,
  },

  serviceGetMethods: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java',
    language: 'java',
    startLine: 31,
    code: `    public ProductoDTO consultarDisponibilidad(Long productoId) {
        Producto producto = productoRepositorio.findById(productoId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado con ID: " + productoId));
        return ProductoMapper.toDTO(producto);
    }

    public List<ProductoDTO> listarProductos() {
        return productoRepositorio.findAll().stream()
                .map(ProductoMapper::toDTO)
                .toList();
    }`,
  },

  serviceDeleteMethods: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java',
    language: 'java',
    startLine: 64,
    code: `    @Transactional
    public ReservaResponseDTO liberarReserva(Long reservaId) {
        Reserva reserva = reservaRepositorio.findById(reservaId)
                .orElseThrow(() -> new RecursoNoEncontradoException("Reserva no encontrada con ID: " + reservaId));

        if (reserva.getEstado() == EstadoReserva.ACTIVA) {
            reserva.setEstado(EstadoReserva.LIBERADA);
            Producto producto = reserva.getProducto();
            producto.setCantidadDisponible(producto.getCantidadDisponible() + reserva.getCantidad());
            productoRepositorio.save(producto);
            reservaRepositorio.save(reserva);
        }

        return ReservaMapper.toDTO(reserva);
    }

    @Transactional
    public List<ReservaResponseDTO> liberarReservasPorPedido(Long pedidoId) {
        List<Reserva> reservasActivas = reservaRepositorio.findByPedidoIdAndEstado(pedidoId, EstadoReserva.ACTIVA);

        for (Reserva reserva : reservasActivas) {
            reserva.setEstado(EstadoReserva.LIBERADA);
            Producto producto = reserva.getProducto();
            producto.setCantidadDisponible(producto.getCantidadDisponible() + reserva.getCantidad());
            productoRepositorio.save(producto);
            reservaRepositorio.save(reserva);
        }

        return reservasActivas.stream()
                .map(ReservaMapper::toDTO)
                .toList();
    }`,
  },

  productoDto: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/dto/ProductoDTO.java',
    language: 'java',
    startLine: 7,
    code: `@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductoDTO {
    private Long id;
    private String nombre;
    private Integer cantidadDisponible;
}`,
  },

  productoMapper: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/mapper/ProductoMapper.java',
    language: 'java',
    startLine: 6,
    code: `public class ProductoMapper {

    public static ProductoDTO toDTO(Producto producto) {
        if (producto == null) return null;
        return new ProductoDTO(
                producto.getId(),
                producto.getNombre(),
                producto.getCantidadDisponible()
        );
    }`,
  },

  clientDeletePedido: {
    filePath: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java',
    language: 'java',
    startLine: 56,
    code: `    public boolean liberarReservasPorPedido(Long pedidoId) {
        if (pedidoId == null) {
            return false;
        }
        try {
            return Boolean.TRUE.equals(restClient.delete()
                    .uri("/api/inventario/pedidos/{pedidoId}/reservas", pedidoId)
                    .exchange((req, response) -> response.getStatusCode().is2xxSuccessful()));
        } catch (Exception e) {
            return false;
        }
    }`,
  },
};
