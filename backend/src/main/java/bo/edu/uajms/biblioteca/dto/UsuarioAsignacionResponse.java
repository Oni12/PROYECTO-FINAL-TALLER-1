package bo.edu.uajms.biblioteca.dto;

public record UsuarioAsignacionResponse(
        String login,
        String nombreCompleto,
        Integer estado,
        long totalRoles
) {
}
