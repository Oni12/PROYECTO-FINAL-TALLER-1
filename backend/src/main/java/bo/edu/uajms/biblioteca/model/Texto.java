package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Entity
@Table(name = "textos")
@Getter
@Setter
public class Texto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codt")
    private Integer codt;

    @Column(name = "titulo", nullable = false, length = 150)
    private String titulo;

    @Column(name = "resumen", length = 1000)
    private String resumen;

    @Column(name = "isbn", length = 20)
    private String isbn;

    @Column(name = "edicion")
    private Integer edicion;

    @Column(name = "fechapub", length = 8)
    private String fechapub;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "coda", nullable = false)
    private Area area;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "code", nullable = false)
    private Editorial editorial;

    @OneToMany(mappedBy = "texto", fetch = FetchType.LAZY)
    private List<TextoTipo> tipos;

    @OneToMany(mappedBy = "texto", fetch = FetchType.LAZY)
    private List<Escribe> autores;
}
