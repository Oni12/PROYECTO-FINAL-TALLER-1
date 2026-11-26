package bo.edu.uajms.biblioteca.dto;

public record ProfileResponse(
        Integer codper,
        String nombre,
        String apellidoPaterno,
        String apellidoMaterno,
        String nombreCompleto,
        String tipoPersonal,
        String foto
) {
}
