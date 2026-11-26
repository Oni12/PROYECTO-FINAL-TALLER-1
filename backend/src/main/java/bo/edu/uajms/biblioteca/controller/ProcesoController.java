package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaProcesosResponse;
import bo.edu.uajms.biblioteca.service.ProcesoService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Consulta de procesos (opciones de menu) para las pantallas de seguridad.
 * El catalogo se mantiene con scripts de base de datos, por eso solo se expone
 * la lectura.
 */
@RestController
@RequestMapping("/api/procesos")
@RequiredArgsConstructor
public class ProcesoController {

    private final ProcesoService procesoService;

    /** Listado paginado: {@code ?filtro=&estado=ACTIVOS|BAJAS|TODOS&pagina=0}. */
    @GetMapping
    PaginaProcesosResponse listar(@RequestParam(required = false) String filtro,
                                  @RequestParam(defaultValue = "TODOS") String estado,
                                  @RequestParam(defaultValue = "0") int pagina) {
        return procesoService.listar(filtro, estado, pagina);
    }
}
