package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "roles")
@Getter
@Setter
public class Rol {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codr")
    private Integer codr;

    @Column(nullable = false, unique = true, length = 40)
    private String nombre;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @ManyToMany(mappedBy = "roles", fetch = FetchType.LAZY)
    private Set<Usuario> usuarios = new LinkedHashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "rolme",
            joinColumns = @JoinColumn(name = "codr", referencedColumnName = "codr"),
            inverseJoinColumns = @JoinColumn(name = "codm", referencedColumnName = "codm"))
    private Set<Menu> menus = new LinkedHashSet<>();
}
