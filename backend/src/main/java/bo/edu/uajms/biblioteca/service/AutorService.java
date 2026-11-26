package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.AutorRequest;
import bo.edu.uajms.biblioteca.dto.AutorResponse;
import bo.edu.uajms.biblioteca.dto.PaginaAutoresResponse;
import bo.edu.uajms.biblioteca.model.Autor;
import bo.edu.uajms.biblioteca.repository.AutorRepository;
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
 * CRUD de autores (pantalla B-9). El nombre completo se arma con nombre y
 * apellidos; se exige al menos un apellido y la baja es logica.
 */
@Service
@RequiredArgsConstructor
public class AutorService {
    private static final int PAGE_SIZE = 15;

    private final AutorRepository autores;

    @Transactional(readOnly = true)
    public PaginaAutoresResponse listar(String filtro, String estado, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }

        String term = filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
        Integer normalizedState = normalizeState(estado);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE,
                Sort.by("apellidoPaterno").ascending()
                        .and(Sort.by("apellidoMaterno").ascending())
                        .and(Sort.by("nombre").ascending()));

        Page<Autor> page = autores.buscar(term, normalizedState, pageable);
        return new PaginaAutoresResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public AutorResponse obtener(Integer coda) {
        return toResponse(findAutor(coda));
    }

    @Transactional
    public AutorResponse crear(AutorRequest request) {
        Autor autor = new Autor();
        setFields(autor, request);
        autor.setEstado(1);
        return toResponse(autores.save(autor));
    }

    @Transactional
    public AutorResponse actualizar(Integer coda, AutorRequest request) {
        Autor autor = findAutor(coda);
        setFields(autor, request);
        return toResponse(autores.save(autor));
    }

    @Transactional
    public AutorResponse cambiarEstado(Integer coda, boolean activo) {
        Autor autor = findAutor(coda);
        autor.setEstado(activo ? 1 : 0);
        return toResponse(autores.save(autor));
    }

    @Transactional
    public void eliminar(Integer coda) {
        Autor autor = findAutor(coda);
        autores.delete(autor);
        autores.flush();
    }

    private Autor findAutor(Integer coda) {
        return autores.findById(coda)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Autor no encontrado."));
    }

    private void setFields(Autor autor, AutorRequest request) {
        autor.setNombre(request.nombre().trim());
        autor.setApellidoPaterno(blankToNull(request.apellidoPaterno()));
        autor.setApellidoMaterno(blankToNull(request.apellidoMaterno()));
        autor.setGenero(request.genero() == null || request.genero().isBlank()
                ? null
                : request.genero().trim().toUpperCase(Locale.ROOT));
    }

    private Integer normalizeState(String state) {
        if (state == null || state.isBlank() || state.equalsIgnoreCase("TODOS")) return null;
        return switch (state.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    private AutorResponse toResponse(Autor autor) {
        return new AutorResponse(
                autor.getCoda(), autor.getNombre(), autor.getApellidoPaterno(),
                autor.getApellidoMaterno(), autor.getGenero(), autor.getEstado(),
                autor.getNombreCompleto());
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
