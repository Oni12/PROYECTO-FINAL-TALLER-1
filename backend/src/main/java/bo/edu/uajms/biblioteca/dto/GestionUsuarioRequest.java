package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.List;

public record GestionUsuarioRequest(
        @NotBlank @Size(max = 60) String nombre,
        @Size(max = 40) String apellidoPaterno,
        @Size(max = 40) String apellidoMaterno,
        @NotNull @Positive Integer ci,
        @NotBlank @Pattern(regexp = "(?i)[FM]", message = "El género debe ser F o M") String genero,
        @NotBlank @Pattern(regexp = "(?i)[AP]", message = "El tipo debe ser A o P") String tipoPersonal,
        List<@NotBlank @Size(max = 20) String> telefonos
) {
    @AssertTrue(message = "Registra al menos un apellido (paterno o materno).")
    public boolean isAlMenosUnApellido() {
        return (apellidoPaterno != null && !apellidoPaterno.isBlank())
                || (apellidoMaterno != null && !apellidoMaterno.isBlank());
    }
}
