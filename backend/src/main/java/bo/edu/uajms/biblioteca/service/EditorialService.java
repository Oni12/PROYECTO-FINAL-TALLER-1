package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.EditorialRequest;
import bo.edu.uajms.biblioteca.dto.EditorialResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEditorialesResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Editorial;
import bo.edu.uajms.biblioteca.repository.EditorialRepository;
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
 * CRUD de editoriales (pantalla B-7). La baja es logica porque los textos
 * guardan la editorial a la que pertenecen.
 */
@Service
@RequiredArgsConstructor
public class EditorialService {
    private static final int PAGE_SIZE = 10;

    private final EditorialRepository editoriales;

    @Transactional(readOnly = true)
    public PaginaEditorialesResponse listar(String filtro, String estado, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }

        String term = filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
        Integer normalizedState = normalizeState(estado);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE, Sort.by("nombre").ascending());

        Page<Editorial> page = editoriales.buscar(term, normalizedState, pageable);
        return new PaginaEditorialesResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public EditorialResponse obtener(Integer code) {
        return toResponse(findEditorial(code));
    }

    @Transactional
    public EditorialResponse crear(EditorialRequest request) {
        String nombre = request.nombre().trim();
        if (editoriales.existsByNombreIgnoreCase(nombre)) {
            throw new DuplicateResourceException("Ya existe una editorial con ese nombre.");
        }

        Editorial editorial = new Editorial();
        editorial.setNombre(nombre);
        editorial.setEstado(1);
        return toResponse(editoriales.save(editorial));
    }

    @Transactional
    public EditorialResponse actualizar(Integer code, EditorialRequest request) {
        Editorial editorial = findEditorial(code);
        String nombre = request.nombre().trim();
        if (editoriales.existsByNombreIgnoreCaseAndCodeNot(nombre, code)) {
            throw new DuplicateResourceException("Ya existe una editorial con ese nombre.");
        }

        editorial.setNombre(nombre);
        return toResponse(editoriales.save(editorial));
    }

    @Transactional
    public EditorialResponse cambiarEstado(Integer code, boolean activo) {
        Editorial editorial = findEditorial(code);
        editorial.setEstado(activo ? 1 : 0);
        return toResponse(editoriales.save(editorial));
    }

    @Transactional
    public void eliminar(Integer code) {
        findEditorial(code);
        editoriales.deleteById(code);
        editoriales.flush();
    }

    private Editorial findEditorial(Integer code) {
        return editoriales.findById(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Editorial no encontrada."));
    }

    private Integer normalizeState(String estado) {
        if (estado == null || estado.isBlank() || estado.equalsIgnoreCase("TODOS")) return null;
        return switch (estado.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    private EditorialResponse toResponse(Editorial editorial) {
        return new EditorialResponse(editorial.getCode(), editorial.getNombre(), editorial.getEstado());
    }
}
