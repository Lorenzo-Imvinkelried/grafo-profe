/**
 * Fragmentos verbatim de infraestructura, configuración y cliente HTTP
 * leídos directamente de D:\Usuario\Desktop\Facultad\Desarrollo-de-backend.
 */

export const CORE_SNIPPETS = {
  buildGradle: {
    filePath: 'servicio-inventario/build.gradle',
    language: 'groovy',
    startLine: 27,
    code: `dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    implementation 'org.springdoc:springdoc-openapi-starter-webmvc-ui:2.5.0'
    implementation 'org.flywaydb:flyway-core'
    implementation 'org.flywaydb:flyway-database-postgresql'

    compileOnly 'org.projectlombok:lombok:1.18.38'
    annotationProcessor 'org.projectlombok:lombok:1.18.38'

    runtimeOnly 'org.postgresql:postgresql'

    testImplementation 'org.springframework.boot:spring-boot-starter-test'
    testImplementation 'net.bytebuddy:byte-buddy:1.15.11'
    testImplementation 'net.bytebuddy:byte-buddy-agent:1.15.11'
    testRuntimeOnly 'com.h2database:h2'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}`,
  },

  appMain: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/InventarioApplication.java',
    language: 'java',
    startLine: 1,
    code: `package com.fube.inventario;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class InventarioApplication {

    public static void main(String[] args) {
        SpringApplication.run(InventarioApplication.class, args);
    }
}`,
  },

  appProperties: {
    filePath: 'servicio-inventario/src/main/resources/application.properties',
    language: 'properties',
    startLine: 1,
    code: `server.port=8081

spring.datasource.url=jdbc:postgresql://localhost:5432/inventariodb
spring.datasource.driver-class-name=org.postgresql.Driver
spring.datasource.username=postgres
spring.datasource.password=postgres

spring.jpa.hibernate.ddl-auto=validate
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect

spring.flyway.enabled=true

# Observabilidad: Formato de log con traceId
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss} [%thread] [traceId=%X{traceId:-}] %-5level %logger{36} - %msg%n`,
  },

  flywayV1: {
    filePath: 'servicio-inventario/src/main/resources/db/migration/V1__create_inventario_tables.sql',
    language: 'sql',
    startLine: 1,
    code: `CREATE TABLE productos (
    id                  BIGSERIAL PRIMARY KEY,
    nombre              VARCHAR(255) NOT NULL,
    cantidad_disponible INT NOT NULL CHECK (cantidad_disponible >= 0)
);

CREATE TABLE reservas (
    id          BIGSERIAL PRIMARY KEY,
    producto_id BIGINT NOT NULL,
    pedido_id   BIGINT NOT NULL,
    cantidad    INT NOT NULL CHECK (cantidad > 0),
    estado      VARCHAR(50) NOT NULL,
    CONSTRAINT fk_reservas_producto FOREIGN KEY (producto_id) REFERENCES productos (id)
);

CREATE INDEX idx_reservas_pedido ON reservas (pedido_id);
CREATE INDEX idx_reservas_producto ON reservas (producto_id);`,
  },

  flywayV2: {
    filePath: 'servicio-inventario/src/main/resources/db/migration/V2__seed_productos.sql',
    language: 'sql',
    startLine: 1,
    code: `INSERT INTO productos (nombre, cantidad_disponible) VALUES
('Notebook Lenovo ThinkPad E14', 15),
('Monitor Samsung 24" IPS FHD', 25),
('Teclado Mecánico Redragon Kumara', 40),
('Mouse Inalámbrico Logitech G305', 50),
('Auriculares HyperX Cloud Flight', 20),
('Silla Gamer Ergonomica', 10),
('Webcam Logitech C920 Pro HD', 30),
('Disco SSD NVMe 1TB Kingston', 45),
('Memoria RAM 16GB DDR4 Corsair', 60),
('Pad Mouse Gamer XL', 80);`,
  },

  openApiConfig: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/config/OpenApiConfig.java',
    language: 'java',
    startLine: 9,
    code: `@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Servicio de Inventario API")
                        .version("1.0")
                        .description("API REST para la gestión de productos, consulta de disponibilidad y reservas de stock.")
                        .contact(new Contact().name("Equipo Backend UTN FRSF")));
    }
}`,
  },

  inventarioClient: {
    filePath: 'servicio-pedidos/src/main/java/com/fube/pedidos/clientes/InventarioClient.java',
    language: 'java',
    startLine: 33,
    code: `    public boolean reservarItem(Long pedidoId, Long productoId, Integer cantidad) {
        if (pedidoId == null || productoId == null || cantidad == null || cantidad <= 0) {
            return false;
        }
        try {
            Map<String, Object> request = Map.of(
                    "pedidoId", pedidoId,
                    "productoId", productoId,
                    "cantidad", cantidad
            );
            return Boolean.TRUE.equals(restClient.post()
                    .uri("/api/inventario/reservas")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .exchange((req, response) -> response.getStatusCode().is2xxSuccessful()));
        } catch (Exception e) {
            return false;
        }
    }`,
  },

  traceFilter: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/config/TraceFilter.java',
    language: 'java',
    startLine: 14,
    code: `@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class TraceFilter implements Filter {

    public static final String TRACE_HEADER = "X-Trace-Id";
    public static final String MDC_KEY = "traceId";

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String traceId = httpRequest.getHeader(TRACE_HEADER);
        if (traceId == null || traceId.isBlank()) {
            traceId = UUID.randomUUID().toString().substring(0, 8);
        }

        MDC.put(MDC_KEY, traceId);
        httpResponse.setHeader(TRACE_HEADER, traceId);

        try {
            chain.doFilter(request, response);
        } finally {
            MDC.remove(MDC_KEY);
        }
    }
}`,
  },
};
