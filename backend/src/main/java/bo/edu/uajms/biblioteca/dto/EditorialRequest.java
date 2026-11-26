package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EditorialRequest(
        @NotBlank @Size(max = 40) String nombre
) {
}
