package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaTextosResponse(
        List<TextoResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
