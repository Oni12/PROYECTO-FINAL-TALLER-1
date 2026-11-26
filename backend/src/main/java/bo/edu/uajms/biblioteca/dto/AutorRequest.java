package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AutorRequest(
        @NotBlank @Size(max = 60) String nombre,
        @Size(max = 40) String apellidoPaterno,
        @Size(max = 40) String apellidoMaterno,
        @Pattern(regexp = "(?i)[FM]", message = "El género debe ser F o M") String genero
) {
    @AssertTrue(message = "Registra al menos un apellido (paterno o materno).")
    public boolean isAlMenosUnApellido() {
        return (apellidoPaterno != null && !apellidoPaterno.isBlank())
                || (apellidoMaterno != null && !apellidoMaterno.isBlank());
    }
}
