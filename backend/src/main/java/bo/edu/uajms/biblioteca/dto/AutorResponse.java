package bo.edu.uajms.biblioteca.dto;

public record AutorResponse(
        Integer coda,
        String nombre,
        String apellidoPaterno,
        String apellidoMaterno,
        String genero,
        Integer estado,
        String nombreCompleto
) {
}
