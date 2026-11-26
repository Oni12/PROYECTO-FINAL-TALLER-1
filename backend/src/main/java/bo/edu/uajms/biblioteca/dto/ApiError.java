package bo.edu.uajms.biblioteca.dto;

import java.time.Instant;
import java.util.Map;

public record ApiError(int status, String message, Instant timestamp, Map<String, String> errors) {
}
