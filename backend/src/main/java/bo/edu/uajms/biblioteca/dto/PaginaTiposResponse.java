package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaTiposResponse(
        List<TipoTextoResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
