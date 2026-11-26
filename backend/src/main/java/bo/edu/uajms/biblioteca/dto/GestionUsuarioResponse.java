package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record GestionUsuarioResponse(
        Integer codper,
        String nombre,
        String apellidoPaterno,
        String apellidoMaterno,
        String nombreCompleto,
        Integer ci,
        String genero,
        String tipoPersonal,
        Integer estado,
        String foto,
        String login,
        boolean tieneAcceso,
        List<String> telefonos
) {
}
