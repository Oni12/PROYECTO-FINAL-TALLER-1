package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.TipoTexto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TipoTextoRepository extends JpaRepository<TipoTexto, Integer> {
    Optional<TipoTexto> findByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndCodtipoNot(String nombre, Integer codtipo);

    @Query(value = """
            select t from TipoTexto t
            where (:filtro is null or lower(t.nombre) like :filtro)
              and (:estado is null or t.estado = :estado)
            """,
            countQuery = """
            select count(t) from TipoTexto t
            where (:filtro is null or lower(t.nombre) like :filtro)
              and (:estado is null or t.estado = :estado)
            """)
    Page<TipoTexto> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            Pageable pageable);
}
