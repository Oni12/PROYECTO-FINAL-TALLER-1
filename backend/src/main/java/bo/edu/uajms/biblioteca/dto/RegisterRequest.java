package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank @Size(max = 15) String login,
        @NotBlank @Size(min = 8, max = 128) String password,
        @NotBlank @Size(max = 60) String nombre,
        @Size(max = 40) String apellidoPaterno,
        @Size(max = 40) String apellidoMaterno,
        @NotNull @Positive Integer ci,
        @NotBlank @Pattern(regexp = "[FM]", message = "El género debe ser F o M") String genero,
        @NotBlank @Pattern(regexp = "[AP]", message = "El tipo debe ser A o P") String tipoPersonal,
        @Size(max = 40) String foto
) {
}
