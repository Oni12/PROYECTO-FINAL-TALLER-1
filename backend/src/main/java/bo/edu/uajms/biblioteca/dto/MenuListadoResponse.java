package bo.edu.uajms.biblioteca.dto;

public record MenuListadoResponse(
        Integer codm,
        String nombre,
        Integer estado,
        long totalProcesos
) {
}
