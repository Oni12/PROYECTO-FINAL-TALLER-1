package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaEjemplaresResponse(
        List<EjemplarResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
