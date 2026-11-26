package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.EjemplarRequest;
import bo.edu.uajms.biblioteca.dto.EjemplarResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEjemplaresResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Ejemplar;
import bo.edu.uajms.biblioteca.model.Texto;
import jakarta.persistence.EntityManager;
import bo.edu.uajms.biblioteca.repository.DPrestamoRepository;
import bo.edu.uajms.biblioteca.repository.EjemplarRepository;
import bo.edu.uajms.biblioteca.repository.TextoRepository;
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
 * CRUD de ejemplares (pantalla B-11). Un ejemplar pertenece a un texto y
 * registra quien lo creo ({@code per_resp}) y quien lo dio de baja
 * ({@code per_anula}). La disponibilidad se calcula con los prestamos activos.
 */
@Service
@RequiredArgsConstructor
public class EjemplarService {
    private static final int PAGE_SIZE = 10;

    private final EjemplarRepository ejemplares;
    private final TextoRepository textos;
    private final DPrestamoRepository prestamosDetalle;
    private final EntityManager entityManager;

    @Transactional(readOnly = true)
    public PaginaEjemplaresResponse listar(String filtro, String estado, Integer codt, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página no puede ser negativa.");
        }

        String term = filtro == null || filtro.isBlank()
                ? null
                : "%" + filtro.trim().toLowerCase(Locale.ROOT) + "%";
        Integer normalizedState = normalizeState(estado);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE, Sort.by("codinv").ascending());

        Page<Ejemplar> page = ejemplares.buscar(term, normalizedState, codt, pageable);
        return new PaginaEjemplaresResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public EjemplarResponse obtener(Integer codinv) {
        return toResponse(findEjemplar(codinv));
    }

    @Transactional
    public EjemplarResponse crear(EjemplarRequest request, String login) {
        Texto texto = findTexto(request.codt());

        Ejemplar ejemplar = new Ejemplar();
        ejemplar.setEstado(1);
        ejemplar.setTexto(texto);
        ejemplar.setPerResp(login);
        return toResponse(ejemplares.save(ejemplar));
    }

    @Transactional
    public EjemplarResponse actualizar(Integer codinv, EjemplarRequest request) {
        Ejemplar ejemplar = findEjemplar(codinv);
        ejemplar.setTexto(findTexto(request.codt()));
        return toResponse(ejemplares.save(ejemplar));
    }

    /**
     * Cambia el numero de inventario. La PK se actualiza con SQL nativo porque
     * JPA no permite modificar el identificador de una entidad; las claves
     * foraneas de dprestamo y ddevol tienen ON UPDATE CASCADE.
     */
    @Transactional
    public EjemplarResponse cambiarNumero(Integer codinv, Integer nuevoCodinv) {
        if (!ejemplares.existsById(codinv)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ejemplar no encontrado.");
        }
        if (nuevoCodinv == null || nuevoCodinv < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El número de inventario debe ser mayor o igual a 1.");
        }
        if (nuevoCodinv.equals(codinv)) {
            return toResponse(findEjemplar(codinv));
        }
        if (ejemplares.existsById(nuevoCodinv)) {
            throw new DuplicateResourceException(
                    "El número de inventario " + nuevoCodinv + " ya está registrado.");
        }

        entityManager.createNativeQuery("""
                update ejemplares set codinv = :nuevo where codinv = :actual
                """)
                .setParameter("nuevo", nuevoCodinv)
                .setParameter("actual", codinv)
                .executeUpdate();
        entityManager.clear();

        return toResponse(findEjemplar(nuevoCodinv));
    }

    @Transactional
    public EjemplarResponse cambiarEstado(Integer codinv, boolean activo, String login) {
        Ejemplar ejemplar = findEjemplar(codinv);

        if (!activo) {
            ejemplar.setEstado(0);
            ejemplar.setPerAnula(login);
        } else {
            ejemplar.setEstado(1);
            ejemplar.setPerAnula(null);
        }
        return toResponse(ejemplares.save(ejemplar));
    }

    private Ejemplar findEjemplar(Integer codinv) {
        return ejemplares.findById(codinv)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ejemplar no encontrado."));
    }

    private Texto findTexto(Integer codt) {
        return textos.findById(codt)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El texto indicado no existe."));
    }

    private Integer normalizeState(String state) {
        if (state == null || state.isBlank() || state.equalsIgnoreCase("TODOS")) return null;
        return switch (state.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVOS" -> 1;
            case "BAJAS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Estado no válido.");
        };
    }

    private EjemplarResponse toResponse(Ejemplar ejemplar) {
        Texto texto = ejemplar.getTexto();
        boolean disponible = ejemplar.getEstado() != null && ejemplar.getEstado() == 1
                && !prestamosDetalle.existsByEjemplar_CodinvAndEstado(ejemplar.getCodinv(), 1);
        return new EjemplarResponse(
                ejemplar.getCodinv(),
                ejemplar.getEstado(),
                disponible,
                texto == null ? null : texto.getCodt(),
                texto == null ? null : texto.getTitulo(),
                ejemplar.getPerResp(),
                ejemplar.getPerAnula());
    }
}
