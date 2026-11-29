/**
 * Fragmentos 100% verbatim (línea por línea exacta) del flujo HTTP -> Service -> BD
 * leídos de D:\Usuario\Desktop\Facultad\Desarrollo-de-backend\servicio-inventario.
 */

export const FLOW_SNIPPETS = {
  requestDto: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/dto/ReservaRequestDTO.java',
    language: 'java',
    startLine: 7,
    code: `@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReservaRequestDTO {
    private Long productoId;
    private Long pedidoId;
    private Integer cantidad;
}`,
  },

  responseDto: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/dto/ReservaResponseDTO.java',
    language: 'java',
    startLine: 8,
    code: `@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReservaResponseDTO {
    private Long id;
    private Long productoId;
    private String nombreProducto;
    private Long pedidoId;
    private Integer cantidad;
    private EstadoReserva estado;
}`,
  },

  controllerWiring: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 26,
    code: `@RestController
// Prefijo base de URL: todos los endpoints de abajo empiezan con
// /api/inventario
@RequestMapping("/api/inventario")
// Agrupa estos endpoints bajo la sección "Inventario" en Swagger UI
@Tag(name = "Inventario", description = "Endpoints para consulta de stock y gestión de reservas")
public class InventarioControlador {

    // Referencia al servicio donde está la lógica real (el controlador solo recibe
    // y responde HTTP)
    private final InventarioServicio servicio;

    // Inyección de dependencias por constructor: Spring pasa automáticamente la
    // instancia de InventarioServicio
    public InventarioControlador(InventarioServicio servicio) {
        this.servicio = servicio;
    }`,
  },

  controllerPost: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/controladores/InventarioControlador.java',
    language: 'java',
    startLine: 74,
    code: `    @PostMapping("/reservas")
    @Operation(summary = "Reservar unidades de stock para un pedido")
    // @RequestBody convierte el JSON del cuerpo de la petición en un objeto
    // ReservaRequestDTO
    public ResponseEntity<ReservaResponseDTO> crearReserva(@RequestBody ReservaRequestDTO request) {
        // Delega al servicio validar stock, descontarlo y guardar la reserva ACTIVA
        ReservaResponseDTO respuesta = servicio.crearReserva(request);
        // Responde HTTP 201 CREATED (recurso creado) con los datos de la reserva en
        // JSON
        return ResponseEntity.status(HttpStatus.CREATED).body(respuesta);
    }`,
  },

  serviceWiring: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java',
    language: 'java',
    startLine: 20,
    code: `@Service
public class InventarioServicio {

    private final ProductoRepositorio productoRepositorio;
    private final ReservaRepositorio reservaRepositorio;

    public InventarioServicio(ProductoRepositorio productoRepositorio, ReservaRepositorio reservaRepositorio) {
        this.productoRepositorio = productoRepositorio;
        this.reservaRepositorio = reservaRepositorio;
    }`,
  },

  serviceCrear: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/servicios/InventarioServicio.java',
    language: 'java',
    startLine: 43,
    code: `    @Transactional
    public ReservaResponseDTO crearReserva(ReservaRequestDTO request) {
        Producto producto = productoRepositorio.findById(request.getProductoId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Producto no encontrado con ID: " + request.getProductoId()));

        if (producto.getCantidadDisponible() < request.getCantidad()) {
            throw new StockInsuficienteException(
                    String.format("Stock insuficiente para el producto '%s'. Disponible: %d, Solicitado: %d",
                            producto.getNombre(), producto.getCantidadDisponible(), request.getCantidad())
            );
        }

        producto.setCantidadDisponible(producto.getCantidadDisponible() - request.getCantidad());
        productoRepositorio.save(producto);

        Reserva reserva = new Reserva(producto, request.getPedidoId(), request.getCantidad(), EstadoReserva.ACTIVA);
        Reserva guardada = reservaRepositorio.save(reserva);

        return ReservaMapper.toDTO(guardada);
    }`,
  },

  mapper: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/mapper/ReservaMapper.java',
    language: 'java',
    startLine: 6,
    code: `public class ReservaMapper {

    public static ReservaResponseDTO toDTO(Reserva reserva) {
        if (reserva == null) return null;
        return new ReservaResponseDTO(
                reserva.getId(),
                reserva.getProducto() != null ? reserva.getProducto().getId() : null,
                reserva.getProducto() != null ? reserva.getProducto().getNombre() : null,
                reserva.getPedidoId(),
                reserva.getCantidad(),
                reserva.getEstado()
        );
    }
}`,
  },

  reservaEntity: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Reserva.java',
    language: 'java',
    startLine: 18,
    code: `@Entity
@Table(name = "reservas")
@Getter
@Setter
@NoArgsConstructor
public class Reserva {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;

    @Column(name = "pedido_id", nullable = false)
    private Long pedidoId;

    @Column(nullable = false)
    private Integer cantidad;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstadoReserva estado;`,
  },

  repos: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ReservaRepositorio.java',
    language: 'java',
    startLine: 10,
    code: `@Repository
public interface ReservaRepositorio extends JpaRepository<Reserva, Long> {

    List<Reserva> findByPedidoId(Long pedidoId);

    List<Reserva> findByPedidoIdAndEstado(Long pedidoId, EstadoReserva estado);

    List<Reserva> findByProductoIdAndEstado(Long productoId, EstadoReserva estado);
}`,
  },
};
