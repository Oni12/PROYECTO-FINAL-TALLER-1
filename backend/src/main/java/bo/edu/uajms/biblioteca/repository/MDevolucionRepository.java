package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.MDevolucion;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * Acceso a devoluciones. {@code buscar} filtra por prestamo y estado para las
 * pantallas B-13/B-14; los metodos {@code existsBy...} validan reglas de negocio.
 */
public interface MDevolucionRepository extends JpaRepository<MDevolucion, Integer> {
    @EntityGraph(attributePaths = {"usuario", "prestamo", "prestamo.datos", "prestamo.datos.persona"})
    @Query(value = """
            select d from MDevolucion d
            where (:filtro is null
                   or lower(d.prestamo.datos.persona.nombre) like :filtro
                   or lower(coalesce(d.prestamo.datos.persona.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(d.prestamo.datos.persona.apellidoMaterno, '')) like :filtro)
              and (:copp is null or d.prestamo.copp = :copp)
              and (:desde is null or d.fecha >= :desde)
              and (:hasta is null or d.fecha <= :hasta)
              and (:estado is null or d.estado = :estado)
            """,
            countQuery = """
            select count(d) from MDevolucion d
            where (:filtro is null
                   or lower(d.prestamo.datos.persona.nombre) like :filtro
                   or lower(coalesce(d.prestamo.datos.persona.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(d.prestamo.datos.persona.apellidoMaterno, '')) like :filtro)
              and (:copp is null or d.prestamo.copp = :copp)
              and (:desde is null or d.fecha >= :desde)
              and (:hasta is null or d.fecha <= :hasta)
              and (:estado is null or d.estado = :estado)
            """)
    Page<MDevolucion> buscar(
            @Param("filtro") String filtro,
            @Param("copp") Integer copp,
            @Param("desde") String desde,
            @Param("hasta") String hasta,
            @Param("estado") Integer estado,
            Pageable pageable);

    boolean existsByPrestamo_CoppAndEstado(Integer copp, Integer estado);

    List<MDevolucion> findByPrestamo_CoppAndEstado(Integer copp, Integer estado);

    List<MDevolucion> findByPrestamo_CoppOrderByCoddDesc(Integer copp);
}
