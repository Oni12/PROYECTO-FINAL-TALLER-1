package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.Objects;

@Embeddable
public class DDevolucionId {
    @Column(name = "codd", nullable = false)
    private Integer codd;

    @Column(name = "codinv", nullable = false)
    private Integer codinv;

    public DDevolucionId() {
    }

    public DDevolucionId(Integer codd, Integer codinv) {
        this.codd = codd;
        this.codinv = codinv;
    }

    public Integer getCodd() {
        return codd;
    }

    public void setCodd(Integer codd) {
        this.codd = codd;
    }

    public Integer getCodinv() {
        return codinv;
    }

    public void setCodinv(Integer codinv) {
        this.codinv = codinv;
    }

    @Override
    public boolean equals(Object otro) {
        if (this == otro) return true;
        if (!(otro instanceof DDevolucionId that)) return false;
        return Objects.equals(codd, that.codd) && Objects.equals(codinv, that.codinv);
    }

    @Override
    public int hashCode() {
        return Objects.hash(codd, codinv);
    }
}
