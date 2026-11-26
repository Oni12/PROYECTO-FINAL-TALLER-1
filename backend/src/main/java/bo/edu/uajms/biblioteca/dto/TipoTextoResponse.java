package bo.edu.uajms.biblioteca.dto;

public record TipoTextoResponse(
        Integer codtipo,
        String nombre,
        Integer estado,
        Integer sw
) {
}
