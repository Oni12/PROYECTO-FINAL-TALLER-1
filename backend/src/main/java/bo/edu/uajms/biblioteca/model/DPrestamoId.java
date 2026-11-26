package bo.edu.uajms.biblioteca.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.util.Objects;

@Embeddable
public class DPrestamoId {
    @Column(name = "copp", nullable = false)
    private Integer copp;

    @Column(name = "codinv", nullable = false)
    private Integer codinv;

    public DPrestamoId() {
    }

    public DPrestamoId(Integer copp, Integer codinv) {
        this.copp = copp;
        this.codinv = codinv;
    }

    public Integer getCopp() {
        return copp;
    }

    public void setCopp(Integer copp) {
        this.copp = copp;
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
        if (!(otro instanceof DPrestamoId that)) return false;
        return Objects.equals(copp, that.copp) && Objects.equals(codinv, that.codinv);
    }

    @Override
    public int hashCode() {
        return Objects.hash(copp, codinv);
    }
}
