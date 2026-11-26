package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.Escribe;
import bo.edu.uajms.biblioteca.model.EscribeId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EscribeRepository extends JpaRepository<Escribe, EscribeId> {
    List<Escribe> findByTexto_Codt(Integer codt);

    @Modifying(flushAutomatically = true)
    @Query("delete from Escribe e where e.texto.codt = :codt")
    int deleteByTexto(@Param("codt") Integer codt);
}
