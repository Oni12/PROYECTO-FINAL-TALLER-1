package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Editorial;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EditorialRepository extends JpaRepository<Editorial, Integer> {
    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndCodeNot(String nombre, Integer code);

    @Query(value = """
            select e from Editorial e
            where (:filtro is null or lower(e.nombre) like :filtro)
              and (:estado is null or e.estado = :estado)
            """,
            countQuery = """
            select count(e) from Editorial e
            where (:filtro is null or lower(e.nombre) like :filtro)
              and (:estado is null or e.estado = :estado)
            """)
    Page<Editorial> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            Pageable pageable);
}
