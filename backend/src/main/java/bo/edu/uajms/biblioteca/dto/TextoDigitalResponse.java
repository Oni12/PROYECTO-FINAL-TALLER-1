package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record TextoDigitalResponse(
        Integer codt,
        String titulo,
        String areaNombre,
        String editorialNombre,
        List<FormatoDigitalResponse> formatos
) {
}
