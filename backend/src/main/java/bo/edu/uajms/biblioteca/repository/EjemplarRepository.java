package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Ejemplar;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EjemplarRepository extends JpaRepository<Ejemplar, Integer> {
    @EntityGraph(attributePaths = {"texto"})
    @Query(value = """
            select e from Ejemplar e
            where (:filtro is null or lower(e.texto.titulo) like :filtro
                   or lower(coalesce(e.perResp, '')) like :filtro)
              and (:estado is null or e.estado = :estado)
              and (:codt is null or e.texto.codt = :codt)
            """,
            countQuery = """
            select count(e) from Ejemplar e
            where (:filtro is null or lower(e.texto.titulo) like :filtro
                   or lower(coalesce(e.perResp, '')) like :filtro)
              and (:estado is null or e.estado = :estado)
              and (:codt is null or e.texto.codt = :codt)
            """)
    Page<Ejemplar> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            @Param("codt") Integer codt,
            Pageable pageable);
}
