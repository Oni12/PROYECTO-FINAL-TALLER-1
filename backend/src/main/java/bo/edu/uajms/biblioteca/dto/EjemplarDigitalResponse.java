package bo.edu.uajms.biblioteca.dto;

/**
 * Fila de la tabla "Ejemplares encontrados" de la pantalla B-20.
 *
 * <p>Cada ejemplar digital es la pareja texto + tipo de material digital
 * ({@code tipotex.docum}), porque un mismo texto puede tener mas de un formato
 * y cada uno abre el visor B-20.1 por separado.</p>
 */
public record EjemplarDigitalResponse(
        Integer codt,
        Integer codtipo,
        String titulo,
        String autores,
        String areaNombre,
        String editorialNombre,
        String fechapub,
        String tipoNombre,
        String docum
) {
}
