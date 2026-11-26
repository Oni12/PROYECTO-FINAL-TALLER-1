package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.Objects;

@Embeddable
public class EscribeId {
    @Column(name = "coda", nullable = false)
    private Integer coda;

    @Column(name = "codt", nullable = false)
    private Integer codt;

    public EscribeId() {
    }

    public EscribeId(Integer coda, Integer codt) {
        this.coda = coda;
        this.codt = codt;
    }

    public Integer getCoda() {
        return coda;
    }

    public void setCoda(Integer coda) {
        this.coda = coda;
    }

    public Integer getCodt() {
        return codt;
    }

    public void setCodt(Integer codt) {
        this.codt = codt;
    }

    @Override
    public boolean equals(Object otro) {
        if (this == otro) return true;
        if (!(otro instanceof EscribeId that)) return false;
        return Objects.equals(coda, that.coda) && Objects.equals(codt, that.codt);
    }

    @Override
    public int hashCode() {
        return Objects.hash(coda, codt);
    }
}
