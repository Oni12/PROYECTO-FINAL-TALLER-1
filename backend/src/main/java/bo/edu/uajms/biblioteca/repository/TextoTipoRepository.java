package bo.edu.uajms.biblioteca.repository;

import bo.edu.uajms.biblioteca.model.TextoTipo;
import bo.edu.uajms.biblioteca.model.TextoTipoId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TextoTipoRepository extends JpaRepository<TextoTipo, TextoTipoId> {
    List<TextoTipo> findByTexto_Codt(Integer codt);

    @Modifying(flushAutomatically = true)
    @Query("delete from TextoTipo tt where tt.texto.codt = :codt")
    int deleteByTexto(@Param("codt") Integer codt);
}
