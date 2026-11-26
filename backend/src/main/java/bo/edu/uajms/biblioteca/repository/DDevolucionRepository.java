package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.DDevolucion;
import bo.edu.uajms.biblioteca.model.DDevolucionId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DDevolucionRepository extends JpaRepository<DDevolucion, DDevolucionId> {
    List<DDevolucion> findByDevolucion_Codd(Integer codd);

    boolean existsByEjemplar_Codinv(Integer codinv);

    boolean existsByDevolucion_CoddAndEjemplar_Codinv(Integer codd, Integer codinv);
}
