package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Autor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AutorRepository extends JpaRepository<Autor, Integer> {
    @Query(value = """
            select autor from Autor autor
            where (:filtro is null or
                lower(autor.nombre) like :filtro or
                lower(coalesce(autor.apellidoPaterno, '')) like :filtro or
                lower(coalesce(autor.apellidoMaterno, '')) like :filtro)
              and (:estado is null or autor.estado = :estado)
            """,
            countQuery = """
            select count(autor) from Autor autor
            where (:filtro is null or
                lower(autor.nombre) like :filtro or
                lower(coalesce(autor.apellidoPaterno, '')) like :filtro or
                lower(coalesce(autor.apellidoMaterno, '')) like :filtro)
              and (:estado is null or autor.estado = :estado)
            """)
    Page<Autor> buscar(
            @Param("filtro") String filtro,
            @Param("estado") Integer estado,
            Pageable pageable);
}
