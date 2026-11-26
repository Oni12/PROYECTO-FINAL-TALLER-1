package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record TextoResponse(
        Integer codt,
        String titulo,
        String resumen,
        String isbn,
        Integer edicion,
        String fechapub,
        Integer estado,
        Integer coda,
        String areaNombre,
        Integer code,
        String editorialNombre,
        List<TextoAutorResponse> autores,
        List<TextoTipoResponse> tipos
) {
}
