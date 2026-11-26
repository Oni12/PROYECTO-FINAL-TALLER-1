package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "menus")
@Getter
@Setter
public class Menu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codm")
    private Integer codm;

    @Column(name = "nombre", nullable = false, unique = true, length = 40)
    private String nombreMenu;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @ManyToMany(mappedBy = "menus", fetch = FetchType.LAZY)
    private Set<Rol> roles = new LinkedHashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "mepro",
            joinColumns = @JoinColumn(name = "codm", referencedColumnName = "codm"),
            inverseJoinColumns = @JoinColumn(name = "codp", referencedColumnName = "codp"))
    private Set<Proceso> procesos = new LinkedHashSet<>();
}
