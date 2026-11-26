package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "datos")
@Getter
@Setter
public class Datos {
    @Id
    @Column(name = "ci", nullable = false)
    private Integer ci;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codper", nullable = false, unique = true)
    private Personal persona;
}
