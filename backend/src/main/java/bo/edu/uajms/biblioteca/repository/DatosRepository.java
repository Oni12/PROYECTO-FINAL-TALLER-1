package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Datos;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DatosRepository extends JpaRepository<Datos, Integer> {
    boolean existsByCiAndPersona_CodperNot(Integer ci, Integer codper);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE datos SET ci = :ci WHERE codper = :codper", nativeQuery = true)
    int updateCi(@Param("ci") Integer ci, @Param("codper") Integer codper);
}
