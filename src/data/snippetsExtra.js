/**
 * Fragmentos verbatim de entidades y repositorios adicionales
 * (Producto.java, ProductoRepositorio.java, ErrorDetalleDTO.java).
 */

export const EXTRA_SNIPPETS = {
  productoEntity: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/modelos/Producto.java',
    language: 'java',
    startLine: 18,
    code: `@Entity
// Indica exactamente qué tabla de PostgreSQL le corresponde (la que creó Flyway en V1: CREATE TABLE productos)
@Table(name = "productos")
// Lombok genera automáticamente getId(), getNombre(), getCantidadDisponible()
@Getter
// Lombok genera automáticamente setId(...), setNombre(...), setCantidadDisponible(...)
@Setter
// Lombok genera un constructor vacío "public Producto() {}" — ES OBLIGATORIO para JPA,
// porque cuando Hibernate lee una fila de la BD primero crea el objeto vacío y después le carga los datos
@NoArgsConstructor
public class Producto {

    // Marca este atributo como la clave primaria (PRIMARY KEY) de la tabla "productos"
    @Id
    // Le dice a JPA que el ID lo genera automáticamente la base de datos (el BIGSERIAL de PostgreSQL en V1)
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    // Se usa Long (objeto) y no long (primitivo) para que pueda valer null antes de guardarse en la BD
    private Long id;

    // Mapea a la columna "nombre" (como se llama igual en Java y en SQL no hace falta poner name=...)
    // nullable = false coincide con el NOT NULL de V1 (no permite guardar un producto sin nombre)
    @Column(nullable = false)
    private String nombre;

    // En Java se escribe en camelCase (cantidadDisponible), pero en PostgreSQL la columna se llama "cantidad_disponible" (snake_case).
    // Por eso se aclara name = "cantidad_disponible". nullable = false = NOT NULL en SQL.
    @Column(name = "cantidad_disponible", nullable = false)
    private Integer cantidadDisponible;`,
  },

  productoRepo: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/repositorio/ProductoRepositorio.java',
    language: 'java',
    startLine: 1,
    code: `package com.fube.inventario.repositorio;

import com.fube.inventario.modelos.Producto;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductoRepositorio extends JpaRepository<Producto, Long> {
}`,
  },

  errorDetalleDto: {
    filePath: 'servicio-inventario/src/main/java/com/fube/inventario/excepciones/ErrorDetalleDTO.java',
    language: 'java',
    startLine: 9,
    code: `@Data
@NoArgsConstructor
@AllArgsConstructor
public class ErrorDetalleDTO {
    private LocalDateTime timestamp;
    private int status;
    private String error;
    private String mensaje;
    private String path;
}`,
  },
};
