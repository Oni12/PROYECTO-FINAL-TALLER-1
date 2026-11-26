package bo.edu.uajms.biblioteca.dto;

public record RolResponse(
        Integer codr,
        String nombre,
        Integer estado,
        long totalMenus,
        long totalUsuarios
) {
}
