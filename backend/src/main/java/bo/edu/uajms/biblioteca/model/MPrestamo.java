package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "mprestamo")
@Getter
@Setter
public class MPrestamo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "copp")
    private Integer copp;

    @Column(name = "fecha", nullable = false, length = 8)
    private String fecha;

    @Column(name = "fini", nullable = false, length = 8)
    private String fini;

    @Column(name = "ffin", nullable = false, length = 8)
    private String ffin;

    @Column(name = "tipopres", nullable = false)
    private Integer tipopres;

    @Column(name = "estado", nullable = false)
    private Integer estado;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ci", nullable = false)
    private Datos datos;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "login", nullable = false)
    private Usuario usuario;
}
