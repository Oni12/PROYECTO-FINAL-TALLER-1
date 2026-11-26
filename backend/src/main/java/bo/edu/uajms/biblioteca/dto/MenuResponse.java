package bo.edu.uajms.biblioteca.dto;

import java.util.List;

public record MenuResponse(Integer codm, String nombreMenu, List<ProcessResponse> procesos) {
}
