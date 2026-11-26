package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "personas")
@Getter
@Setter
public class Personal {
    @Id
    @Column(name = "codper", nullable = false)
    private Integer codper;

    @Column(nullable = false, length = 60)
    private String nombre;

    @Column(name = "ap", length = 40)
    private String apellidoPaterno;

    @Column(name = "am", length = 40)
    private String apellidoMaterno;

    @Column(name = "genero", nullable = false, length = 1)
    private String genero;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @Column(name = "tipoper", nullable = false, length = 1)
    private String tipoPersonal;

    @Column(name = "foto", length = 40)
    private String foto;

    @OneToOne(mappedBy = "persona", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    private Datos datos;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "telefonos", joinColumns = @JoinColumn(name = "codper", nullable = false))
    @Column(name = "numero", nullable = false, length = 20)
    private Set<String> telefonos = new LinkedHashSet<>();

    @OneToOne(mappedBy = "personal", fetch = FetchType.LAZY)
    private Usuario usuario;

    public String getNombreCompleto() {
        return String.join(" ", nombre, nullToEmpty(apellidoPaterno), nullToEmpty(apellidoMaterno))
                .replaceAll("\\s+", " ").trim();
    }

    private String nullToEmpty(String value) { return value == null ? "" : value; }
}
