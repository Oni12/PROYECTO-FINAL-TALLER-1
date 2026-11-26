package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Area;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AreaRepository extends JpaRepository<Area, Integer> {
    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndCodaNot(String nombre, Integer coda);

    @Query(value = """
            select a from Area a
            where (:filtro is null or lower(a.nombre) like :filtro)
              and (:estado is null or a.estado = :estado)
            """,
            countQuery = """
            select count(a) from Area a
            where (:filtro is null or lower(a.nombre) like :filtro)
              and (:estado is null or a.estado = :estado)
            """)
    Page<Area> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            Pageable pageable);
}
