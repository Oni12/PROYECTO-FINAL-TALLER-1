package bo.edu.uajms.biblioteca.dto;

import jakarta.validation.constraints.NotNull;

public record GestionUsuarioEstadoRequest(@NotNull Boolean activo) {
}
