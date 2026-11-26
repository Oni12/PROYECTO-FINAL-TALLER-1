package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PrestamoRequest(
        @NotNull Integer ci,
        @NotBlank @Size(max = 15) String login,
        @NotNull @Min(1) @Max(2) Integer tipopres,
        @Pattern(regexp = "\\d{8}") String fecha,
        @NotBlank @Pattern(regexp = "\\d{8}") String fini,
        @NotBlank @Pattern(regexp = "\\d{8}") String ffin,
        @NotEmpty List<Integer> ejemplares
) {
}
