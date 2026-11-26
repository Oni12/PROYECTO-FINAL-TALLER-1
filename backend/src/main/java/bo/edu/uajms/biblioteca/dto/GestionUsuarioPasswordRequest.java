package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GestionUsuarioPasswordRequest(
        @NotBlank @Size(min = 8, max = 128) String password
) {
}
