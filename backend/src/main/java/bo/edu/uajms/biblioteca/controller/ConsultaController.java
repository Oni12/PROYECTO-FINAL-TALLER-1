package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.DisponibilidadResponse;
import bo.edu.uajms.biblioteca.dto.HistorialUsuarioResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEjemplaresDigitalesResponse;
import bo.edu.uajms.biblioteca.dto.PrestamoResponse;
import bo.edu.uajms.biblioteca.dto.TextoDigitalResponse;
import bo.edu.uajms.biblioteca.service.ConsultaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * API de consultas de la pantalla B-20: textos digitales, disponibilidad,
 * prestamos vencidos e historial de una persona.
 */
@RestController
@RequestMapping("/api/consultas")
@RequiredArgsConstructor
public class ConsultaController {
    private final ConsultaService consultaService;

    @GetMapping("/textos-digitales")
    List<TextoDigitalResponse> textosDigitales(@RequestParam(required = false) String filtro,
                                               @RequestParam(required = false) Integer coda,
                                               @RequestParam(required = false) Integer code,
                                               @RequestParam(required = false) Integer codtipo) {
        return consultaService.textosDigitales(filtro, coda, code, codtipo);
    }

    /**
     * Busqueda paginada de la pantalla B-20. Todos los parametros son opcionales:
     * {@code titulo}, {@code autor}, {@code coda}, {@code code}, {@code codtipo}.
     */
    @GetMapping("/ejemplares-digitales")
    PaginaEjemplaresDigitalesResponse ejemplaresDigitales(
            @RequestParam(required = false) String titulo,
            @RequestParam(required = false) String autor,
            @RequestParam(required = false) Integer coda,
            @RequestParam(required = false) Integer code,
            @RequestParam(required = false) Integer codtipo,
            @RequestParam(defaultValue = "0") int pagina) {
        return consultaService.ejemplaresDigitales(titulo, autor, coda, code, codtipo, pagina);
    }

    @GetMapping("/disponibilidad")
    DisponibilidadResponse disponibilidad(@RequestParam Integer codt) {
        return consultaService.disponibilidad(codt);
    }

    @GetMapping("/prestamos-vencidos")
    List<PrestamoResponse> prestamosVencidos() {
        return consultaService.prestamosVencidos();
    }

    @GetMapping("/prestamos-por-usuario/{codper}")
    HistorialUsuarioResponse prestamosPorUsuario(@PathVariable Integer codper) {
        return consultaService.historialPorUsuario(codper);
    }
}
