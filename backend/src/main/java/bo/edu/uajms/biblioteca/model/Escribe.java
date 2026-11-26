package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

@Entity
@Table(name = "escriben")
@Getter
@Setter
public class Escribe {
    @EmbeddedId
    private EscribeId id;

    @MapsId("coda")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "coda", nullable = false)
    private Autor autor;

    @MapsId("codt")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "codt", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Texto texto;
}
