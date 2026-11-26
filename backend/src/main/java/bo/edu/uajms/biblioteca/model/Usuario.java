package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "usuarios")
@Getter
@Setter
public class Usuario {
    @Id
    @Column(name = "login", nullable = false, length = 15)
    private String login;

    @Column(name = "passwd", nullable = false, length = 200)
    private String password;

    @Column(name = "estado", nullable = false)
    private Integer estado = 1;

    @Column(name = "session_version", nullable = false)
    private Integer sessionVersion = 0;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codper", nullable = false, unique = true)
    private Personal personal;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "rolusu",
            joinColumns = @JoinColumn(name = "login", referencedColumnName = "login"),
            inverseJoinColumns = @JoinColumn(name = "codr", referencedColumnName = "codr"))
    private Set<Rol> roles = new LinkedHashSet<>();

    @Transient
    private Rol rolActivo;

    public boolean isEnabled() { return estado != null && estado == 1; }
    public void setEnabled(boolean enabled) { this.estado = enabled ? 1 : 0; }
}
