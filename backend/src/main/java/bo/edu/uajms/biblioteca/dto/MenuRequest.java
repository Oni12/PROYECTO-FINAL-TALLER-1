package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MenuRequest(
        @NotBlank(message = "El nombre del menú es obligatorio.")
        @Size(max = 40, message = "El nombre del menú admite hasta 40 caracteres.")
        String nombre
) {
}
