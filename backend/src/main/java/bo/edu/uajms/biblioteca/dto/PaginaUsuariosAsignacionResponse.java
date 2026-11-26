package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record PaginaUsuariosAsignacionResponse(
        List<UsuarioAsignacionResponse> contenido,
        long totalElementos,
        int totalPaginas,
        int pagina,
        int tamano
) {
}
