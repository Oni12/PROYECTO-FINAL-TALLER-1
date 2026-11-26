package bo.edu.uajms.biblioteca.dto;

public record DisponibilidadResponse(
        Integer codt,
        String titulo,
        long totalEjemplares,
        long disponibles
) {
}
