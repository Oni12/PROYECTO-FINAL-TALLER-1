package bo.edu.uajms.biblioteca.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

/**
 * Helpers compartidos por los servicios que exponen listados paginados.
 *
 * <p>Todos los listados del sistema usan el mismo contrato: reciben un texto de
 * filtro opcional, un estado ({@code ACTIVOS}, {@code BAJAS} o {@code TODOS}) y
 * un numero de pagina que empieza en cero. Centralizar estas conversiones evita
 * que cada servicio repita la misma validacion y mantiene respuestas coherentes.</p>
 */
public final class Filtros {

    private Filtros() {
        // Clase de utilidades: no se instancia.
    }

    /**
     * Convierte el texto escrito por el usuario en un patron {@code LIKE}.
     *
     * @return {@code null} cuando no hay filtro, para que la consulta lo ignore.
     */
    public static String termino(String filtro) {
        return filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
    }

    /**
     * Traduce el filtro de estado de la interfaz al valor almacenado en la base
     * ({@code 1} activo, {@code 0} dado de baja).
     *
     * @return {@code null} para "TODOS", es decir, sin restriccion de estado.
     */
    public static Integer estado(String estado) {
        if (estado == null || estado.isBlank() || estado.equalsIgnoreCase("TODOS")) {
            return null;
        }
        return switch (estado.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    /** Evita que un parametro manipulado llegue a Spring Data como pagina negativa. */
    public static void validarPagina(int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }
    }
}
