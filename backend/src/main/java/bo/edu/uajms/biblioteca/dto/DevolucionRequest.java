package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record DevolucionRequest(
        @NotNull Integer copp,
        @NotEmpty List<Integer> ejemplares
) {
}
