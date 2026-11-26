package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record TextoRequest(
        @NotBlank @Size(max = 150) String titulo,
        @Size(max = 1000) String resumen,
        @Size(max = 20) String isbn,
        @Min(1) Integer edicion,
        @Pattern(regexp = "\\d{8}", message = "La fecha de publicación debe tener formato YYYYMMDD") String fechapub,
        @NotNull Integer coda,
        @NotNull Integer code,
        List<Integer> autores,
        List<@Valid TextoTipoRequest> tipos
) {
}
