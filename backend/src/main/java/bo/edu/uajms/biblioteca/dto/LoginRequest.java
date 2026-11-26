package bo.edu.uajms.biblioteca.dto;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;



public record LoginRequest(
        @JsonAlias({"username", "login"})
        @NotBlank(message = "El usuario es obligatorio")
        @Size(max = 15, message = "El usuario no puede superar los 15 caracteres")
        String username,
        @NotBlank(message = "La contraseña es obligatoria")
        @Size(max = 128, message = "La contraseña no puede superar los 128 caracteres")
        String password
) {
}
