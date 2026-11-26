package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaPrestamosResponse(
        List<PrestamoResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
