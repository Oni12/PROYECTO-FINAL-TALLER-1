package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "autores")
@Getter
@Setter
public class Autor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "coda")
    private Integer coda;

    @Column(name = "nombre", nullable = false, length = 60)
    private String nombre;

    @Column(name = "ap", length = 40)
    private String apellidoPaterno;

    @Column(name = "am", length = 40)
    private String apellidoMaterno;

    @Column(name = "genero", length = 1)
    private String genero;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    public String getNombreCompleto() {
        return String.join(" ", nombre, nullToEmpty(apellidoPaterno), nullToEmpty(apellidoMaterno))
                .replaceAll("\\s+", " ").trim();
    }

    private String nullToEmpty(String value) { return value == null ? "" : value; }
}
