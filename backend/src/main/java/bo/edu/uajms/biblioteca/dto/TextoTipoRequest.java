package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TextoTipoRequest(
        @NotNull Integer codtipo,
        @Size(max = 200) String docum
) {
}
