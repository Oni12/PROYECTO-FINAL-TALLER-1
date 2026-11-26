package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Usuario;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Acceso a usuarios. El login es la clave primaria.
 *
 * <p>{@code buscarAsignables} alimenta la pantalla B-19 y busca por login o por
 * los nombres de la persona. {@code revokeAllSessions} y {@code updateCredentials}
 * suben la version de sesion para invalidar los JWT emitidos antes del cambio.</p>
 */
public interface UsuarioRepository extends JpaRepository<Usuario, String> {
    @EntityGraph(attributePaths = {"personal", "personal.datos", "roles"})
    Optional<Usuario> findByLoginIgnoreCase(String login);

    @EntityGraph(attributePaths = {"roles"})
    Optional<Usuario> findWithRolesByLoginIgnoreCase(String login);

    boolean existsByLoginIgnoreCase(String login);

    @EntityGraph(attributePaths = {"personal"})
    @Query(value = """
            select usuario from Usuario usuario
            where (:filtro is null
                   or lower(usuario.login) like :filtro
                   or lower(usuario.personal.nombre) like :filtro
                   or lower(coalesce(usuario.personal.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(usuario.personal.apellidoMaterno, '')) like :filtro)
              and (:estado is null or usuario.estado = :estado)
            """,
            countQuery = """
            select count(usuario) from Usuario usuario
            where (:filtro is null
                   or lower(usuario.login) like :filtro
                   or lower(usuario.personal.nombre) like :filtro
                   or lower(coalesce(usuario.personal.apellidoPaterno, '')) like :filtro
                   or lower(coalesce(usuario.personal.apellidoMaterno, '')) like :filtro)
              and (:estado is null or usuario.estado = :estado)
            """)
    Page<Usuario> buscarAsignables(@Param("filtro") String filtro,
                                   @Param("estado") Integer estado,
                                   Pageable pageable);

    @Modifying
    @Query("update Usuario usuario set usuario.sessionVersion = usuario.sessionVersion + 1 "
            + "where lower(usuario.login) = lower(:login)")
    int revokeAllSessions(@Param("login") String login);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "update usuarios set login = :newLogin, passwd = :encodedPassword, "
            + "session_version = coalesce(session_version, 0) + 1 where login = :currentLogin",
            nativeQuery = true)
    int updateCredentials(@Param("currentLogin") String currentLogin,
                          @Param("newLogin") String newLogin,
                          @Param("encodedPassword") String encodedPassword);
}
