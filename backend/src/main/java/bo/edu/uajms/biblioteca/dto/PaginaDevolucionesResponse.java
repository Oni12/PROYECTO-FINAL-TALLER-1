package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaDevolucionesResponse(
        List<DevolucionResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
