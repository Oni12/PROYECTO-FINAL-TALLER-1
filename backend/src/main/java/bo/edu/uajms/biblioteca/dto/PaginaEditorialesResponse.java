package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaEditorialesResponse(
        List<EditorialResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
