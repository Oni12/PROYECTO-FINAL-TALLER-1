package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaMenusResponse(
        List<MenuListadoResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
