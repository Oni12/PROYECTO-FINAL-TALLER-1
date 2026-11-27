package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.AreaRequest;
import bo.edu.uajms.biblioteca.dto.AreaResponse;
import bo.edu.uajms.biblioteca.dto.PaginaAreasResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Area;
import bo.edu.uajms.biblioteca.repository.AreaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

/**
 * CRUD de areas (pantalla B-6). La baja es logica para no romper los textos
 * que referencian el area.
 */

@Service
@RequiredArgsConstructor
public class AreaService {
    private static final int PAGE_SIZE = 10;

    private final AreaRepository areas;

    @Transactional(readOnly = true)
    public PaginaAreasResponse listar(String filtro, String estado, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }

        String term = filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
        Integer normalizedState = normalizeState(estado);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE, Sort.by("nombre").ascending());

        Page<Area> page = areas.buscar(term, normalizedState, pageable);
        return new PaginaAreasResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public AreaResponse obtener(Integer coda) {
        return toResponse(findArea(coda));
    }

    @Transactional
    public AreaResponse crear(AreaRequest request) {
        String nombre = request.nombre().trim();
        if (areas.existsByNombreIgnoreCase(nombre)) {
            throw new DuplicateResourceException("Ya existe un área con ese nombre.");
        }

        Area area = new Area();
        area.setNombre(nombre);
        area.setEstado(1);
        return toResponse(areas.save(area));
        
        
    }

    @Transactional
    public AreaResponse actualizar(Integer coda, AreaRequest request) {
        Area area = findArea(coda);
        String nombre = request.nombre().trim();
        if (areas.existsByNombreIgnoreCaseAndCodaNot(nombre, coda)) {
            throw new DuplicateResourceException("Ya existe un área con ese nombre.");
        }

        area.setNombre(nombre);
        return toResponse(areas.save(area));
    }

    @Transactional
    public AreaResponse cambiarEstado(Integer coda, boolean activo) {
        Area area = findArea(coda);
        area.setEstado(activo ? 1 : 0);
        return toResponse(areas.save(area));
    }

    @Transactional
    public void eliminar(Integer coda) {
        findArea(coda);
        areas.deleteById(coda);
        areas.flush();
    }

    private Area findArea(Integer coda) {
        return areas.findById(coda)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Área no encontrada."));
    }

    private Integer normalizeState(String state) {
        if (state == null || state.isBlank() || state.equalsIgnoreCase("TODOS")) return null;
        return switch (state.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    private AreaResponse toResponse(Area area) {
        return new AreaResponse(
                area.getCoda(),
                area.getNombre(),
                area.getEstado());
    }
}
