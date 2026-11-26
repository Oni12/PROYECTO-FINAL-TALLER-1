package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GestionUsuarioAccesoRequest(
        @NotBlank @Size(max = 15) String login,
        @NotBlank @Size(min = 8, max = 128) String password
) {
}
