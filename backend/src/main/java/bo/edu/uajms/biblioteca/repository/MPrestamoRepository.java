package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.MPrestamo;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Acceso a prestamos. El listado carga la persona y el usuario que atendio el
 * prestamo para que la tabla B-12 no dispare consultas adicionales.
 */
public interface MPrestamoRepository extends JpaRepository<MPrestamo, Integer> {
    @EntityGraph(attributePaths = {"datos", "datos.persona", "usuario"})
    @Query(value = """
            select m from MPrestamo m
            where (:filtro is null
                   or lower(m.datos.persona.nombre) like :filtro
                   or lower(coalesce(m.datos.persona.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(m.datos.persona.apellidoMaterno, '')) like :filtro)
              and (:estado is null or m.estado = :estado)
              and (:ci is null or m.datos.ci = :ci)
              and (:copp is null or m.copp = :copp)
              and (:desde is null or m.fecha >= :desde)
              and (:hasta is null or m.fecha <= :hasta)
              and (:devuelto is null
                   or (:devuelto = 1 and not exists (
                        select d from DPrestamo d
                        where d.prestamo = m and d.estado = 1))
                   or (:devuelto = 0 and exists (
                        select d from DPrestamo d
                        where d.prestamo = m and d.estado = 1)))
            """,
            countQuery = """
            select count(m) from MPrestamo m
            where (:filtro is null
                   or lower(m.datos.persona.nombre) like :filtro
                   or lower(coalesce(m.datos.persona.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(m.datos.persona.apellidoMaterno, '')) like :filtro)
              and (:estado is null or m.estado = :estado)
              and (:ci is null or m.datos.ci = :ci)
              and (:copp is null or m.copp = :copp)
              and (:desde is null or m.fecha >= :desde)
              and (:hasta is null or m.fecha <= :hasta)
              and (:devuelto is null
                   or (:devuelto = 1 and not exists (
                        select d from DPrestamo d
                        where d.prestamo = m and d.estado = 1))
                   or (:devuelto = 0 and exists (
                        select d from DPrestamo d
                        where d.prestamo = m and d.estado = 1)))
            """)
    Page<MPrestamo> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            @Param("ci") Integer ci,
            @Param("copp") Integer copp,
            @Param("desde") String desde,
            @Param("hasta") String hasta,
            @Param("devuelto") Integer devuelto,
            Pageable pageable);
}
