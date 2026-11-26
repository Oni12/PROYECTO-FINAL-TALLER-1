package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Personal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PersonalRepository extends JpaRepository<Personal, Integer> {
    Personal findTopByOrderByCodperDesc();

    @EntityGraph(attributePaths = {"datos", "usuario"})
    @Query(value = """
            select persona from Personal persona
            where (:filtro is null or
                lower(persona.nombre) like :filtro or
                lower(coalesce(persona.apellidoPaterno, '')) like :filtro or
                lower(coalesce(persona.apellidoMaterno, '')) like :filtro or
                lower(concat(concat(concat(persona.nombre, ' '), coalesce(persona.apellidoPaterno, '')),
                    concat(' ', coalesce(persona.apellidoMaterno, '')))) like :filtro)
              and (:tipo is null or upper(persona.tipoPersonal) = :tipo)
              and (:estado is null or persona.estado = :estado)
            """,
            countQuery = """
            select count(persona) from Personal persona
            where (:filtro is null or
                lower(persona.nombre) like :filtro or
                lower(coalesce(persona.apellidoPaterno, '')) like :filtro or
                lower(coalesce(persona.apellidoMaterno, '')) like :filtro or
                lower(concat(concat(concat(persona.nombre, ' '), coalesce(persona.apellidoPaterno, '')),
                    concat(' ', coalesce(persona.apellidoMaterno, '')))) like :filtro)
              and (:tipo is null or upper(persona.tipoPersonal) = :tipo)
              and (:estado is null or persona.estado = :estado)
            """)
    Page<Personal> buscarAdministracion(
            @Param("filtro") String filtro,
            @Param("tipo") String tipo,
            @Param("estado") Integer estado,
            Pageable pageable);
}
