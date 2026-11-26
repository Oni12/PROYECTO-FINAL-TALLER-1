package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.PaginaProcesosResponse;
import bo.edu.uajms.biblioteca.dto.ProcesoListadoResponse;
import bo.edu.uajms.biblioteca.model.Proceso;
import bo.edu.uajms.biblioteca.repository.ProcesoRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Consulta del catalogo de procesos (opciones de menu del sistema).
 *
 * <p>Esta pantalla solo lista procesos; las altas y bajas del catalogo se hacen
 * con los scripts de base de datos. La asignacion a menus vive en
 * {@link AsignacionService} (pantalla B-17).</p>
 */
@Service
@RequiredArgsConstructor
public class ProcesoService {

    /** Procesos por pagina: coincide con la tabla de la pantalla B-17. */
    private static final int PAGE_SIZE = 10;

    private final ProcesoRepository procesos;

    @Transactional(readOnly = true)
    public PaginaProcesosResponse listar(String filtro, String estado, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE, Sort.by("nombre").ascending());
        Page<Proceso> page = procesos.buscar(
                Filtros.termino(filtro), Filtros.estado(estado), pageable);

        return new PaginaProcesosResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize());
    }

    /** El enlace es la ruta de Angular que abre el proceso desde el menu. */
    private ProcesoListadoResponse toResponse(Proceso proceso) {
        return new ProcesoListadoResponse(
                proceso.getCodp(),
                proceso.getNombre(),
                proceso.getEnlace(),
                proceso.getEstado());
    }
}
