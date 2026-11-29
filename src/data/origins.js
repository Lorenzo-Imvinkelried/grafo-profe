/**
 * Registro unificado del Cajón de Origen (Arranque, Petición y Tests).
 * Cada entrada indica si el archivo SE EJECUTA en ese paso (EXECUTES),
 * si es la DEFINICIÓN de origen (SOURCE) o si lo dispara el FRAMEWORK.
 */

import { API_ORIGINS } from './originsApi.js';
import { REQUEST_ORIGINS } from './originsRequest.js';
import { API_SNIPPETS } from './snippetsApi.js';
import { CORE_SNIPPETS } from './snippetsCore.js';
import { EXTRA_SNIPPETS } from './snippetsExtra.js';
import { FLOW_SNIPPETS } from './snippetsFlow.js';
import { TEST_AND_ERROR_SNIPPETS } from './snippetsTests.js';

export const SNIPPETS = {
  ...CORE_SNIPPETS,
  ...FLOW_SNIPPETS,
  ...EXTRA_SNIPPETS,
  ...API_SNIPPETS,
  ...TEST_AND_ERROR_SNIPPETS,
};

export const ORIGINS = {
  'boot-gradle': {
    role: 'SOURCE',
    title: 'Dependencias reales en build.gradle',
    snippetKey: 'buildGradle',
    highlightLines: [28, 29, 30, 31, 32, 37, 39, 42],
    triggerKind: 'CODE',
    triggerTitle: 'Archivo real servicio-inventario/build.gradle',
    triggerText:
      'Declara Spring Web, JPA, Swagger UI, Flyway y PostgreSQL para ejecución real; Mockito y H2 (testRuntimeOnly) solo existen al correr tests.',
    input: 'Configuración de dependencias Gradle',
    output: 'Classpath de runtime (PostgreSQL) y test (Mockito + H2)',
  },
  'boot-main': {
    role: 'EXECUTES',
    title: 'Arranque en InventarioApplication',
    snippetKey: 'appMain',
    highlightLines: [6, 9, 10],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Spring Boot Starter (build.gradle:4 y :28)',
    triggerText:
      '@SpringBootApplication (línea 6) ordena a Spring Boot escanear com.fube.inventario y levantar Tomcat embebido.',
    input: 'String[] args (JVM)',
    output: 'ApplicationContext iniciándose',
  },
  'boot-props': {
    role: 'SOURCE',
    title: 'Configuración de PostgreSQL y puerto 8081',
    snippetKey: 'appProperties',
    highlightLines: [1, 3, 8, 12],
    related: [
      { label: 'build.gradle (PostgreSQL vs H2)', role: 'SOURCE', snippetKey: 'buildGradle', highlightLines: [37, 42] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'PostgreSQL Driver + Spring JPA (build.gradle:29 y :37)',
    triggerText:
      'Spring Boot lee application.properties al arrancar, abre JDBC a PostgreSQL (inventariodb) y fija Hibernate en ddl-auto=validate.',
    input: 'classpath:application.properties',
    output: 'DataSource → jdbc:postgresql://localhost:5432/inventariodb',
  },
  'boot-flyway-v1': {
    role: 'EXECUTES',
    title: 'Flyway crea tablas productos y reservas (V1)',
    snippetKey: 'flywayV1',
    highlightLines: [1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13],
    related: [
      { label: 'Producto.java (mapeo JPA)', role: 'SOURCE', snippetKey: 'productoEntity', highlightLines: [18, 20, 35, 45] },
      { label: 'Reserva.java (mapeo JPA)', role: 'SOURCE', snippetKey: 'reservaEntity', highlightLines: [18, 19, 29, 30] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'flyway-core + flyway-database-postgresql (build.gradle:31-32)',
    triggerText:
      'Con spring.flyway.enabled=true (application.properties:12), Flyway corre V1 antes de que Hibernate valide las entidades.',
    input: 'Base inventariodb vacía (0 tablas)',
    output: 'Tablas productos y reservas con CHECK y FK fk_reservas_producto',
  },
  'boot-flyway-v2': {
    role: 'EXECUTES',
    title: 'Flyway inserta 10 productos iniciales (V2)',
    snippetKey: 'flywayV2',
    highlightLines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    triggerKind: 'CODE',
    triggerTitle: 'Script SQL real V2__seed_productos.sql',
    triggerText:
      'Flyway ejecuta V2 una sola vez tras V1 y guarda su checksum en flyway_schema_history para no duplicar filas al reiniciar.',
    input: 'Tabla productos vacía (0 filas)',
    output: '10 productos reales con stock inicial (15..80) · reservas vacía',
  },
  'boot-beans': {
    role: 'FRAMEWORK',
    title: 'Inyección de dependencias por constructor',
    snippetKey: 'serviceWiring',
    highlightLines: [20, 23, 24, 26, 27, 28],
    related: [
      { label: 'ProductoRepositorio.java', role: 'SOURCE', snippetKey: 'productoRepo', highlightLines: [7, 8] },
      { label: 'ReservaRepositorio.java', role: 'SOURCE', snippetKey: 'repos', highlightLines: [10, 11] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Contenedor IoC de Spring (build.gradle:28-29)',
    triggerText:
      'Spring detecta @Repository, @Service (línea 20) y @RestController, crea los beans e inyecta sus dependencias por constructor.',
    input: 'Proxies JPA de ProductoRepositorio y ReservaRepositorio',
    output: 'InventarioControlador → InventarioServicio → Repositorios',
  },
  'boot-controller-wiring': {
    role: 'FRAMEWORK',
    title: 'InventarioControlador recibe InventarioServicio',
    snippetKey: 'controllerWiring',
    highlightLines: [26, 29, 36, 40, 41],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'spring-boot-starter-web (build.gradle:28)',
    triggerText:
      '@RestController y @RequestMapping("/api/inventario") registran los 5 endpoints HTTP e inyectan InventarioServicio en línea 40.',
    input: 'Bean InventarioServicio',
    output: 'Controlador REST escuchando en :8081/api/inventario/*',
  },
  'req-repo': {
    role: 'SOURCE',
    title: 'Repositorios Spring Data JPA (sin SQL manual)',
    snippetKey: 'productoRepo',
    highlightLines: [7, 8],
    related: [
      { label: 'ReservaRepositorio.java', role: 'SOURCE', snippetKey: 'repos', highlightLines: [10, 11] },
      { label: 'InventarioServicio.java (llamadas)', role: 'EXECUTES', snippetKey: 'serviceCrear', highlightLines: [45, 56, 59] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'spring-boot-starter-data-jpa (build.gradle:29)',
    triggerText:
      'Ambas interfaces extienden JpaRepository: Spring genera en memoria sus implementaciones reales para findById() y save().',
    input: 'Llamadas findById() y save() desde InventarioServicio',
    output: 'SELECT, UPDATE e INSERT SQL generados por Hibernate',
  },
  'req-entity': {
    role: 'SOURCE',
    title: 'Entidad JPA Reserva mapeada a tabla reservas',
    snippetKey: 'reservaEntity',
    highlightLines: [18, 19, 25, 26, 29, 30, 39],
    related: [
      { label: 'V1__create_inventario_tables.sql', role: 'SOURCE', snippetKey: 'flywayV1', highlightLines: [7, 8, 9, 10, 11, 12, 13] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'Hibernate ORM vía spring-boot-starter-data-jpa (build.gradle:29)',
    triggerText:
      '@Entity + @Table("reservas") y @GeneratedValue(IDENTITY) indican a Hibernate cómo mapear la clase Java a la tabla creada por Flyway.',
    input: 'new Reserva(producto, pedidoId, cantidad, ACTIVA)',
    output: 'Fila SQL en tabla reservas con id autoincremental',
  },
  'mock-ok': {
    role: 'EXECUTES',
    title: 'Test unitario con Mockito (caso éxito)',
    snippetKey: 'serviceTestOk',
    highlightLines: [33, 36, 39, 42, 58, 59, 65, 72, 73],
    related: [
      { label: 'InventarioServicio.java (código probado)', role: 'EXECUTES', snippetKey: 'serviceCrear', highlightLines: [45, 48, 55, 56, 59, 61] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'JUnit 5 + Mockito (spring-boot-starter-test, build.gradle:39)',
    triggerText:
      '@ExtendWith(MockitoExtension.class) crea proxies falsos para @Mock e inyecta ambos en @InjectMocks InventarioServicio sin iniciar Spring ni BD.',
    input: 'when(findById(1L)) → stock 10 · request cantidad=3',
    output: 'stock 10→7 · estado ACTIVA · verify(save) OK',
  },
  'mock-err': {
    role: 'EXECUTES',
    title: 'Test unitario con Mockito (stock insuficiente)',
    snippetKey: 'serviceTestErr',
    highlightLines: [78, 79, 81, 83, 85, 86, 87],
    related: [
      { label: 'InventarioServicio.java:48-53', role: 'EXECUTES', snippetKey: 'serviceCrear', highlightLines: [48, 49, 50, 51] },
    ],
    triggerKind: 'CODE',
    triggerTitle: 'Tu test en InventarioServicioTest.java:78-88',
    triggerText:
      'Simula stock=10 y pide 15: assertThrows confirma StockInsuficienteException y verify(..., never()).save() garantiza que nunca se guardó.',
    input: 'when(findById(1L)) → stock 10 · request cantidad=15',
    output: 'StockInsuficienteException · stock intacto (10) · 0 llamadas a save()',
  },
  'h2-truth': {
    role: 'SOURCE',
    title: 'Dónde se usa realmente H2 en este repositorio',
    snippetKey: 'repoTestH2',
    highlightLines: [15, 16, 17, 18, 32, 33, 38, 43],
    related: [
      { label: 'build.gradle:42 (testRuntimeOnly)', role: 'SOURCE', snippetKey: 'buildGradle', highlightLines: [37, 42] },
    ],
    triggerKind: 'FRAMEWORK',
    triggerTitle: 'com.h2database:h2 (testRuntimeOnly, build.gradle:42) + @DataJpaTest',
    triggerText:
      'En ejecución real el servicio usa PostgreSQL. H2 solo existe en tests: @DataJpaTest levanta H2 en RAM con flyway=false y ddl-auto=create-drop.',
    input: 'Fixture de 1 producto y 3 reservas en H2 en memoria',
    output: 'Queries derivadas de ReservaRepositorio validadas sin tocar PostgreSQL',
  },
  ...REQUEST_ORIGINS,
  ...API_ORIGINS,
};
