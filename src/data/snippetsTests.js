/**
 * Fragmentos 100% verbatim (línea por línea exacta) de GlobalExceptionHandler,
 * InventarioServicioTest (Mockito) y ReservaRepositorioTest (@DataJpaTest + H2).
 */

export const TEST_AND_ERROR_SNIPPETS = {
  exceptionHandler: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/excepciones/GlobalExceptionHandler.java',
    language: 'java',
    startLine: 11,
    code: `@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(StockInsuficienteException.class)
    public ResponseEntity<ErrorDetalleDTO> manejarStockInsuficiente(StockInsuficienteException ex, HttpServletRequest request) {
        ErrorDetalleDTO error = new ErrorDetalleDTO(
                LocalDateTime.now(),
                HttpStatus.CONFLICT.value(),
                HttpStatus.CONFLICT.getReasonPhrase(),
                ex.getMessage(),
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
    }

    @ExceptionHandler(RecursoNoEncontradoException.class)
    public ResponseEntity<ErrorDetalleDTO> manejarRecursoNoEncontrado(RecursoNoEncontradoException ex, HttpServletRequest request) {
        ErrorDetalleDTO error = new ErrorDetalleDTO(
                LocalDateTime.now(),
                HttpStatus.NOT_FOUND.value(),
                HttpStatus.NOT_FOUND.getReasonPhrase(),
                ex.getMessage(),
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(error);
    }`,
  },

  serviceTestOk: {
    filePath: 'servicio-inventario/src/test/java/com/fube/inventario/servicios/InventarioServicioTest.java',
    language: 'java',
    startLine: 33,
    code: `@ExtendWith(MockitoExtension.class)
class InventarioServicioTest {

    @Mock
    private ProductoRepositorio productoRepositorio;

    @Mock
    private ReservaRepositorio reservaRepositorio;

    @InjectMocks
    private InventarioServicio inventarioServicio;

    private Producto productoPrueba;

    @BeforeEach
    void setUp() {
        productoPrueba = new Producto("Notebook Lenovo", 10);
        productoPrueba.setId(1L);
    }

    @Test
    @DisplayName("Debe crear una reserva exitosamente y descontar stock disponible")
    void crearReserva_conStockSuficiente_descuentaStockYGuardaReserva() {
        ReservaRequestDTO request = new ReservaRequestDTO(1L, 100L, 3);

        when(productoRepositorio.findById(1L)).thenReturn(Optional.of(productoPrueba));
        when(reservaRepositorio.save(any(Reserva.class))).thenAnswer(invocation -> {
            Reserva r = invocation.getArgument(0);
            r.setId(1L);
            return r;
        });

        ReservaResponseDTO respuesta = inventarioServicio.crearReserva(request);

        assertNotNull(respuesta);
        assertEquals(EstadoReserva.ACTIVA, respuesta.getEstado());
        assertEquals(3, respuesta.getCantidad());
        assertEquals(7, productoPrueba.getCantidadDisponible());

        verify(productoRepositorio).save(productoPrueba);
        verify(reservaRepositorio).save(any(Reserva.class));
    }`,
  },

  serviceTestErr: {
    filePath: 'servicio-inventario/src/test/java/com/fube/inventario/servicios/InventarioServicioTest.java',
    language: 'java',
    startLine: 76,
    code: `    @Test
    @DisplayName("Debe lanzar StockInsuficienteException cuando la cantidad solicitada supera el stock")
    void crearReserva_conStockInsuficiente_lanzaExcepcion() {
        ReservaRequestDTO request = new ReservaRequestDTO(1L, 100L, 15);

        when(productoRepositorio.findById(1L)).thenReturn(Optional.of(productoPrueba));

        assertThrows(StockInsuficienteException.class, () -> inventarioServicio.crearReserva(request));

        assertEquals(10, productoPrueba.getCantidadDisponible());
        verify(productoRepositorio, never()).save(any());
        verify(reservaRepositorio, never()).save(any());
    }`,
  },

  controladorTestMvc: {
    filePath: 'servicio-inventario/src/test/java/com/fube/inventario/controladores/InventarioControladorTest.java',
    language: 'java',
    startLine: 44,
    code: `    @Test
    @DisplayName("GET /api/inventario/productos retorna 200 y la lista de productos")
    void listarProductos_retornaOk() throws Exception {
        when(servicio.listarProductos()).thenReturn(List.of(new ProductoDTO(1L, "Mouse", 15)));

        mockMvc.perform(get("/api/inventario/productos"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1L))
                .andExpect(jsonPath("$[0].nombre").value("Mouse"))
                .andExpect(jsonPath("$[0].cantidadDisponible").value(15));
    }

    @Test
    @DisplayName("GET /api/inventario/productos/{id}/disponibilidad retorna 404 cuando el producto no existe")
    void consultarDisponibilidad_cuandoNoExiste_retornaNotFound() throws Exception {
        when(servicio.consultarDisponibilidad(99L))
                .thenThrow(new RecursoNoEncontradoException("Producto no encontrado con ID: 99"));

        mockMvc.perform(get("/api/inventario/productos/{id}/disponibilidad", 99L))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }`,
  },

  repoTestH2: {
    filePath: 'servicio-inventario/src/test/java/com/fube/inventario/repositorio/ReservaRepositorioTest.java',
    language: 'java',
    startLine: 15,
    code: `@DataJpaTest(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect"
})
class ReservaRepositorioTest {

    @Autowired
    private ProductoRepositorio productoRepositorio;

    @Autowired
    private ReservaRepositorio reservaRepositorio;

    @Test
    @DisplayName("findByPedidoIdAndEstado devuelve solo reservas del pedido en el estado indicado")
    void findByPedidoIdAndEstado_filtraCorrectamente() {
        // GIVEN
        Producto producto = productoRepositorio.save(new Producto("Teclado", 20));
        reservaRepositorio.save(new Reserva(producto, 100L, 2, EstadoReserva.ACTIVA));
        reservaRepositorio.save(new Reserva(producto, 100L, 1, EstadoReserva.LIBERADA));
        reservaRepositorio.save(new Reserva(producto, 200L, 3, EstadoReserva.ACTIVA));

        // WHEN
        List<Reserva> activasPedido100 = reservaRepositorio.findByPedidoIdAndEstado(100L, EstadoReserva.ACTIVA);
        List<Reserva> todasPedido100 = reservaRepositorio.findByPedidoId(100L);
        List<Reserva> activasProducto = reservaRepositorio.findByProductoIdAndEstado(producto.getId(), EstadoReserva.ACTIVA);

        // THEN
        assertEquals(1, activasPedido100.size());
        assertEquals(2, todasPedido100.size());
        assertEquals(2, activasProducto.size());
    }
}`,
  },
};
