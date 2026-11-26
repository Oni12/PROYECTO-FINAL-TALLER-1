package bo.edu.uajms.biblioteca.dto;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import java.time.LocalDate;


@JsonPropertyOrder({"fecha", "cedula", "user", "token", "username"})
public record LoginResponse(
        String token,
        String username,
        String user,
        String cedula,
        LocalDate fecha
) {
}
