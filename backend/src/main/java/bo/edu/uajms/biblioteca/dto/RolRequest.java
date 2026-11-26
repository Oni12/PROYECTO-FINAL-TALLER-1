package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RolRequest(
        @NotBlank(message = "El nombre del rol es obligatorio.")
        @Size(max = 40, message = "El nombre del rol admite hasta 40 caracteres.")
        String nombre
) {
}
