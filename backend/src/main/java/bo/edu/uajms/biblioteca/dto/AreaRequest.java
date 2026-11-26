package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AreaRequest(
        @NotBlank @Size(max = 40) String nombre
) {
}
