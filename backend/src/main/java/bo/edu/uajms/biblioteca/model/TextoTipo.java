package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "tipotex")
@Getter
@Setter
public class TextoTipo {
    @EmbeddedId
    private TextoTipoId id;

    @MapsId("codt")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codt", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Texto texto;

    @MapsId("codtipo")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codtipo", nullable = false)
    private TipoTexto tipo;

    @Column(name = "docum", length = 200)
    private String docum;
}
