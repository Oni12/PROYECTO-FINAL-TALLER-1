package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Rol;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Acceso a roles. Las consultas paginadas usan un filtro opcional y el estado
 * como parametros; los metodos {@code findWith...} cargan las relaciones que la
 * pantalla necesita para evitar consultas N+1.
 */
public interface RolRepository extends JpaRepository<Rol, Integer> {
    Optional<Rol> findByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCase(String nombre);

    boolean existsByNombreIgnoreCaseAndCodrNot(String nombre, Integer codr);

    @Query(value = """
            select rol from Rol rol
            where (:filtro is null or lower(rol.nombre) like :filtro)
              and (:estado is null or rol.estado = :estado)
            """,
            countQuery = """
            select count(rol) from Rol rol
            where (:filtro is null or lower(rol.nombre) like :filtro)
              and (:estado is null or rol.estado = :estado)
            """)
    Page<Rol> buscar(@Param("filtro") String filtro,
                     @Param("estado") Integer estado,
                     Pageable pageable);

    @EntityGraph(attributePaths = {"menus", "menus.procesos"})
    @Query("""
            select distinct rol
            from Rol rol
            join rol.usuarios usuario
            where lower(usuario.login) = lower(:login)
              and rol.codr = :codr
              and rol.estado = 1
            """)
    Optional<Rol> findAssignedActiveRoleWithMenus(
            @Param("login") String login,
            @Param("codr") Integer codr);

    @EntityGraph(attributePaths = {"menus"})
    Optional<Rol> findWithMenusByCodr(Integer codr);
}
