package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Texto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TextoRepository extends JpaRepository<Texto, Integer> {
    boolean existsByTituloIgnoreCase(String titulo);

    @EntityGraph(attributePaths = {"area", "editorial"})
    @Query(value = """
            select t from Texto t
            where (:filtro is null or
                lower(t.titulo) like :filtro or
                lower(coalesce(t.isbn, '')) like :filtro or
                lower(t.area.nombre) like :filtro or
                lower(t.editorial.nombre) like :filtro or
                exists (select 1 from Escribe e where e.texto = t and (
                    lower(e.autor.nombre) like :filtro or
                    lower(coalesce(e.autor.apellidoPaterno, '')) like :filtro or
                    lower(coalesce(e.autor.apellidoMaterno, '')) like :filtro or
                    lower(concat(concat(concat(e.autor.nombre, ' '),
                        coalesce(e.autor.apellidoPaterno, '')),
                        concat(' ', coalesce(e.autor.apellidoMaterno, '')))) like :filtro)))
              and (:coda is null or t.area.coda = :coda)
              and (:code is null or t.editorial.code = :code)
              and (:codtipo is null or exists (select 1 from TextoTipo tt
                    where tt.texto = t and tt.tipo.codtipo = :codtipo))
              and (:estado is null or t.estado = :estado)
            """,
            countQuery = """
            select count(t) from Texto t
            where (:filtro is null or
                lower(t.titulo) like :filtro or
                lower(coalesce(t.isbn, '')) like :filtro or
                lower(t.area.nombre) like :filtro or
                lower(t.editorial.nombre) like :filtro or
                exists (select 1 from Escribe e where e.texto = t and (
                    lower(e.autor.nombre) like :filtro or
                    lower(coalesce(e.autor.apellidoPaterno, '')) like :filtro or
                    lower(coalesce(e.autor.apellidoMaterno, '')) like :filtro or
                    lower(concat(concat(concat(e.autor.nombre, ' '),
                        coalesce(e.autor.apellidoPaterno, '')),
                        concat(' ', coalesce(e.autor.apellidoMaterno, '')))) like :filtro)))
              and (:coda is null or t.area.coda = :coda)
              and (:code is null or t.editorial.code = :code)
              and (:codtipo is null or exists (select 1 from TextoTipo tt
                    where tt.texto = t and tt.tipo.codtipo = :codtipo))
              and (:estado is null or t.estado = :estado)
            """)
    Page<Texto> buscar(
            @Param("filtro") String filtro,
            @Param("coda") Integer coda,
            @Param("code") Integer code,
            @Param("codtipo") Integer codtipo,
            @Param("estado") Integer estado,
            Pageable pageable);
}
