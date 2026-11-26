package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Proceso;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProcesoRepository extends JpaRepository<Proceso, Integer> {
    Optional<Proceso> findByNombreIgnoreCase(String nombre);

    @Query(value = """
            select proceso from Proceso proceso
            where (:filtro is null or lower(proceso.nombre) like :filtro)
              and (:estado is null or proceso.estado = :estado)
            """,
            countQuery = """
            select count(proceso) from Proceso proceso
            where (:filtro is null or lower(proceso.nombre) like :filtro)
              and (:estado is null or proceso.estado = :estado)
            """)
    Page<Proceso> buscar(@Param("filtro") String filtro,
                         @Param("estado") Integer estado,
                         Pageable pageable);
}
