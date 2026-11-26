package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.DPrestamo;
import bo.edu.uajms.biblioteca.model.DPrestamoId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DPrestamoRepository extends JpaRepository<DPrestamo, DPrestamoId> {
    List<DPrestamo> findByPrestamo_Copp(Integer copp);

    List<DPrestamo> findByPrestamo_CoppAndEstado(Integer copp, Integer estado);

    boolean existsByEjemplar_CodinvAndEstado(Integer codinv, Integer estado);

    Optional<DPrestamo> findByPrestamo_CoppAndEjemplar_Codinv(Integer copp, Integer codinv);
}
