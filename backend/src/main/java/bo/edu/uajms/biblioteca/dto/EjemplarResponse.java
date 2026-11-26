package bo.edu.uajms.biblioteca.dto;

public record EjemplarResponse(
        Integer codinv,
        Integer estado,
        boolean disponible,
        Integer codt,
        String titulo,
        String perResp,
        String perAnula
) {
}
