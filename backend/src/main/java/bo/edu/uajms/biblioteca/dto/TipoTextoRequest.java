package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TipoTextoRequest(
        @NotBlank @Size(max = 40) String nombre,
        @NotNull @Min(0) @Max(1) Integer sw
) {
}
