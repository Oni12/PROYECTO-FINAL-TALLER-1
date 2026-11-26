package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaAutoresResponse(
        List<AutorResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
