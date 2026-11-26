package bo.edu.uajms.biblioteca.dto;

public record ProcesoListadoResponse(
        Integer codp,
        String nombre,
        String enlace,
        Integer estado
) {
}
