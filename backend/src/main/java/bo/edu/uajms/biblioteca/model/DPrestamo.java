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

@Entity
@Table(name = "dprestamo")
@Getter
@Setter
public class DPrestamo {
    @EmbeddedId
    private DPrestamoId id;

    @MapsId("copp")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "copp", nullable = false)
    private MPrestamo prestamo;

    @MapsId("codinv")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codinv", nullable = false)
    private Ejemplar ejemplar;

    @Column(name = "estado", nullable = false)
    private Integer estado;
}
