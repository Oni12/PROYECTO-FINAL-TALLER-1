package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Menu;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Acceso a menus. {@code buscar} alimenta la tabla B-16 y
 * {@code findWithProcesosByCodm} la pantalla B-17 (procesos del menu).
 */
public interface MenuRepository extends JpaRepository<Menu, Integer> {
    Optional<Menu> findByNombreMenuIgnoreCase(String nombreMenu);

    boolean existsByNombreMenuIgnoreCase(String nombreMenu);

    boolean existsByNombreMenuIgnoreCaseAndCodmNot(String nombreMenu, Integer codm);

    @EntityGraph(attributePaths = {"procesos"})
    Optional<Menu> findWithProcesosByCodm(Integer codm);

    @Query(value = """
            select menu from Menu menu
            where (:filtro is null or lower(menu.nombreMenu) like :filtro)
              and (:estado is null or menu.estado = :estado)
            """,
            countQuery = """
            select count(menu) from Menu menu
            where (:filtro is null or lower(menu.nombreMenu) like :filtro)
              and (:estado is null or menu.estado = :estado)
            """)
    Page<Menu> buscar(@Param("filtro") String filtro,
                      @Param("estado") Integer estado,
                      Pageable pageable);
}
