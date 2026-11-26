package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaGestionUsuariosResponse(
        List<GestionUsuarioResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
