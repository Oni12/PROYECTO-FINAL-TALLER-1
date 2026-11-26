package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaRolesResponse(
        List<RolResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
