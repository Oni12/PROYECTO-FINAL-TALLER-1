package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record HistorialUsuarioResponse(
        Integer codper,
        String nombreCompleto,
        Integer ci,
        List<PrestamoResponse> prestamos
) {
}
