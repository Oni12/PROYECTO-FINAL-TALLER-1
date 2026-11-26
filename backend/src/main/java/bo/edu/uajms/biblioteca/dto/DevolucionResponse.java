package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record DevolucionResponse(
        Integer codd,
        String fecha,
        Integer estado,
        String login,
        Integer copp,
        String nombrePersona,
        List<DevolucionDetalleResponse> ejemplares
) {
}
