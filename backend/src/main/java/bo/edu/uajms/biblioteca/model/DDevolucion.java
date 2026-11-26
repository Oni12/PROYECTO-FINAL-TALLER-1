package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "ddevol")
@Getter
@Setter
public class DDevolucion {
    @EmbeddedId
    private DDevolucionId id;

    @MapsId("codd")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codd", nullable = false)
    private MDevolucion devolucion;

    @MapsId("codinv")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codinv", nullable = false)
    private Ejemplar ejemplar;
}
