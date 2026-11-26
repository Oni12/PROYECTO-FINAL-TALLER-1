package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaAreasResponse(
        List<AreaResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
