package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "procesos")
@Getter
@Setter
public class Proceso {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codp")
    private Integer codp;

    @Column(nullable = false, length = 40)
    private String nombre;

    @Column(nullable = false, length = 60)
    private String enlace;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @ManyToMany(mappedBy = "procesos", fetch = FetchType.LAZY)
    private Set<Menu> menus = new LinkedHashSet<>();
}
