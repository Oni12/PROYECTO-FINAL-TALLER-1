package bo.edu.uajms.biblioteca.dto;

public record PrestamoDetalleResponse(
        Integer codinv,
        Integer codt,
        String titulo,
        Integer estado,
        boolean devuelto
) {
}
