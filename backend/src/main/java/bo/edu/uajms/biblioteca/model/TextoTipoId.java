package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.Objects;

@Embeddable
public class TextoTipoId {
    @Column(name = "codt", nullable = false)
    private Integer codt;

    @Column(name = "codtipo", nullable = false)
    private Integer codtipo;

    public TextoTipoId() {
    }

    public TextoTipoId(Integer codt, Integer codtipo) {
        this.codt = codt;
        this.codtipo = codtipo;
    }

    public Integer getCodt() {
        return codt;
    }

    public void setCodt(Integer codt) {
        this.codt = codt;
    }

    public Integer getCodtipo() {
        return codtipo;
    }

    public void setCodtipo(Integer codtipo) {
        this.codtipo = codtipo;
    }

    @Override
    public boolean equals(Object otro) {
        if (this == otro) return true;
        if (!(otro instanceof TextoTipoId that)) return false;
        return Objects.equals(codt, that.codt) && Objects.equals(codtipo, that.codtipo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(codt, codtipo);
    }
}
