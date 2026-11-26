package bo.edu.uajms.biblioteca.dto;

import java.util.List;

/** Pagina de ejemplares digitales de la pantalla B-20 (10 por pagina). */
public record PaginaEjemplaresDigitalesResponse(
        List<EjemplarDigitalResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
