package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.PaginaTiposResponse;
import bo.edu.uajms.biblioteca.dto.TipoTextoRequest;
import bo.edu.uajms.biblioteca.dto.TipoTextoResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.TipoTexto;
import bo.edu.uajms.biblioteca.repository.TipoTextoRepository;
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
import java.util.Optional;

/**
 * CRUD de tipos de material (pantalla B-8). El campo {@code sw} marca los tipos
 * digitales ({@code 1}), que exigen un documento al registrar el texto.
 */
@Service
@RequiredArgsConstructor
public class TipoTextoService {
    private static final int PAGE_SIZE = 10;

    private final TipoTextoRepository tipos;

    @Transactional(readOnly = true)
    public PaginaTiposResponse listar(String filtro, String estado, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }

        String term = filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
        Integer normalizedState = normalizeState(estado);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE, Sort.by("nombre").ascending());

        Page<TipoTexto> page = tipos.buscar(term, normalizedState, pageable);
        return new PaginaTiposResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public TipoTextoResponse obtener(Integer codtipo) {
        return toResponse(findTipo(codtipo));
    }

    @Transactional
    public synchronized TipoTextoResponse crear(TipoTextoRequest request) {
        String nombre = request.nombre().trim();
        Optional<TipoTexto> existente = tipos.findByNombreIgnoreCase(nombre);
        if (existente.isPresent()) {
            // El nombre es unico incluso entre las bajas: si el registro dado de baja
            // existe, el alta no puede crearlo y el mensaje debe decir que se habilite.
            throw new DuplicateResourceException(existente.get().getEstado() == 1
                    ? "Ya existe un tipo de material con ese nombre."
                    : "Existe un tipo de material con ese nombre dado de baja. Habilítalo desde el filtro Bajas.");
        }

        TipoTexto tipo = new TipoTexto();
        tipo.setNombre(nombre);
        tipo.setSw(request.sw());
        tipo.setEstado(1);
        return toResponse(tipos.save(tipo));
    }

    @Transactional
    public TipoTextoResponse actualizar(Integer codtipo, TipoTextoRequest request) {
        TipoTexto tipo = findTipo(codtipo);
        String nombre = request.nombre().trim();
        if (tipos.existsByNombreIgnoreCaseAndCodtipoNot(nombre, codtipo)) {
            throw new DuplicateResourceException("Ya existe un tipo de texto con ese nombre.");
        }

        tipo.setNombre(nombre);
        tipo.setSw(request.sw());
        return toResponse(tipos.save(tipo));
    }

    @Transactional
    public TipoTextoResponse cambiarEstado(Integer codtipo, boolean activo) {
        TipoTexto tipo = findTipo(codtipo);
        tipo.setEstado(activo ? 1 : 0);
        return toResponse(tipos.save(tipo));
    }

    @Transactional
    public void eliminar(Integer codtipo) {
        TipoTexto tipo = findTipo(codtipo);
        tipos.deleteById(tipo.getCodtipo());
        tipos.flush();
    }

    private TipoTexto findTipo(Integer codtipo) {
        return tipos.findById(codtipo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Tipo de texto no encontrado."));
    }

    private Integer normalizeState(String state) {
        if (state == null || state.isBlank() || state.equalsIgnoreCase("TODOS")) return null;
        return switch (state.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    private TipoTextoResponse toResponse(TipoTexto tipo) {
        return new TipoTextoResponse(tipo.getCodtipo(), tipo.getNombre(), tipo.getEstado(), tipo.getSw());
    }
}
