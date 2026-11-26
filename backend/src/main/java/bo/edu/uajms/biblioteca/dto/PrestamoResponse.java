package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PrestamoResponse(
        Integer copp,
        String fecha,
        String fini,
        String ffin,
        Integer tipopres,
        Integer estado,
        Integer ci,
        String nombrePersona,
        String login,
        boolean pendiente,
        boolean vencido,
        List<PrestamoDetalleResponse> ejemplares,
        List<DevolucionResumenResponse> devoluciones
) {
}
