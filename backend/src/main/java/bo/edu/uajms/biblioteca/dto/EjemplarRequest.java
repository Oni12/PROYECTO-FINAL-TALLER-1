package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotNull;

public record EjemplarRequest(
        @NotNull Integer codt
) {
}
