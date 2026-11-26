package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.DevolucionDetalleResponse;
import bo.edu.uajms.biblioteca.dto.DevolucionRequest;
import bo.edu.uajms.biblioteca.dto.DevolucionResponse;
import bo.edu.uajms.biblioteca.dto.PaginaDevolucionesResponse;
import bo.edu.uajms.biblioteca.model.DDevolucion;
import bo.edu.uajms.biblioteca.model.DDevolucionId;
import bo.edu.uajms.biblioteca.model.DPrestamo;
import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Ejemplar;
import bo.edu.uajms.biblioteca.model.MDevolucion;
import bo.edu.uajms.biblioteca.model.MPrestamo;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.DDevolucionRepository;
import bo.edu.uajms.biblioteca.repository.DPrestamoRepository;
import bo.edu.uajms.biblioteca.repository.MDevolucionRepository;
import bo.edu.uajms.biblioteca.repository.MPrestamoRepository;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;

/**
 * Registro y anulacion de devoluciones (pantallas B-13 y B-14).
 *
 * <p>Una devolucion ({@code mdevol}) agrupa los ejemplares devueltos
 * ({@code ddevol}) y, por cada uno, marca el detalle del prestamo
 * ({@code dprestamo.estado = 0}) para liberarlo. Anular la devolucion hace el
 * camino inverso: vuelve a poner los detalles en {@code 1} siempre que el
 * ejemplar no haya sido prestado de nuevo, porque en ese caso la anulacion
 * dejaria dos prestamos activos sobre el mismo ejemplar.</p>
 */
@Service
@RequiredArgsConstructor
public class DevolucionService {

    /** Devoluciones por pagina (pantallas B-13/B-14). */
    private static final int PAGE_SIZE = 15;

    /** Las fechas del modelo son VARCHAR(8) con formato YYYYMMDD. */
    private static final DateTimeFormatter BASIC_DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final MDevolucionRepository devoluciones;
    private final DDevolucionRepository detalles;
    private final MPrestamoRepository prestamos;
    private final DPrestamoRepository detallesPrestamo;
    private final UsuarioRepository usuarios;

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional(readOnly = true)
    public PaginaDevolucionesResponse listar(String filtro, Integer copp, String desde, String hasta,
                                             String estado, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE, Sort.by("codd").descending());

        String fechaDesde = parseFechaFiltro(desde, "La fecha inicial del filtro no es válida.");
        String fechaHasta = parseFechaFiltro(hasta, "La fecha final del filtro no es válida.");
        if (fechaDesde != null && fechaHasta != null && fechaDesde.compareTo(fechaHasta) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La fecha inicial del filtro no puede ser posterior a la final.");
        }

        Page<MDevolucion> page = devoluciones.buscar(
                Filtros.termino(filtro), copp, fechaDesde, fechaHasta,
                Filtros.estado(estado), pageable);

        return new PaginaDevolucionesResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public DevolucionResponse obtener(Integer codd) {
        return toResponse(findDevolucion(codd));
    }

    /**
     * Registra la devolucion de uno o varios ejemplares de un prestamo.
     *
     * @param loginAutenticado usuario que atiende el mostrador; queda como
     *                         responsable en {@code mdevol.login}.
     */
    @Transactional
    public DevolucionResponse crear(DevolucionRequest request, String loginAutenticado) {
        MPrestamo prestamo = prestamos.findById(request.copp())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Prestamo no encontrado."));
        if (!Objects.equals(prestamo.getEstado(), 1)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El prestamo esta anulado.");
        }

        List<Integer> codinvs = deduplicar(request.ejemplares());
        if (codinvs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Debe incluir al menos un ejemplar.");
        }

        // Cada ejemplar debe pertenecer al prestamo y seguir pendiente.
        List<DPrestamo> seleccionados = new ArrayList<>();
        for (Integer codinv : codinvs) {
            DPrestamo detalle = detallesPrestamo
                    .findByPrestamo_CoppAndEjemplar_Codinv(request.copp(), codinv)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "El ejemplar " + codinv + " no pertenece al prestamo."));
            if (!Objects.equals(detalle.getEstado(), 1)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El ejemplar " + codinv + " ya fue devuelto.");
            }
            seleccionados.add(detalle);
        }

        Usuario usuario = usuarios.findByLoginIgnoreCase(loginAutenticado)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Usuario no encontrado."));

        MDevolucion devolucion = new MDevolucion();
        devolucion.setFecha(LocalDate.now().format(BASIC_DATE));
        devolucion.setEstado(1);
        devolucion.setUsuario(usuario);
        devolucion.setPrestamo(prestamo);
        // saveAndFlush obtiene el CODD generado antes de crear los detalles.
        devoluciones.saveAndFlush(devolucion);

        for (DPrestamo detallePrestamo : seleccionados) {
            Ejemplar ejemplar = detallePrestamo.getEjemplar();
            DDevolucion detalle = new DDevolucion();
            detalle.setId(new DDevolucionId(devolucion.getCodd(), ejemplar.getCodinv()));
            detalle.setDevolucion(devolucion);
            detalle.setEjemplar(ejemplar);
            entityManager.persist(detalle);

            // El detalle del prestamo vuelve a 0: el ejemplar queda disponible.
            detallePrestamo.setEstado(0);
        }
        detalles.flush();

        return toResponse(devolucion);
    }

    /**
     * Anula una devolucion completa y devuelve los ejemplares al estado pendiente
     * del prestamo original.
     */
    @Transactional
    public DevolucionResponse anular(Integer codd) {
        MDevolucion devolucion = findDevolucion(codd);
        if (Objects.equals(devolucion.getEstado(), 0)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La devolucion ya esta anulada.");
        }

        Integer copp = devolucion.getPrestamo().getCopp();
        for (DDevolucion detalle : detalles.findByDevolucion_Codd(codd)) {
            Ejemplar ejemplar = detalle.getEjemplar();
            DPrestamo detallePrestamo = detallesPrestamo
                    .findByPrestamo_CoppAndEjemplar_Codinv(copp, ejemplar.getCodinv())
                    .orElse(null);

            // Si el ejemplar ya se presto otra vez (estado 1), reactivar el detalle
            // anterior dejaria dos prestamos activos sobre el mismo ejemplar.
            if (detallePrestamo != null && Objects.equals(detallePrestamo.getEstado(), 1)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El ejemplar " + ejemplar.getCodinv() + " ya fue prestado otra vez.");
            }
            if (detallePrestamo != null) {
                detallePrestamo.setEstado(1);
            }
        }

        devolucion.setEstado(0);
        detalles.flush();

        return toResponse(devolucion);
    }

    private MDevolucion findDevolucion(Integer codd) {
        return devoluciones.findById(codd)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Devolucion no encontrada."));
    }

    /**
     * Convierte un filtro de fecha opcional (acepta YYYYMMDD o YYYY-MM-DD,
     * como lo envia el input date del navegador) al formato del modelo.
     */
    private String parseFechaFiltro(String value, String mensaje) {
        if (value == null || value.isBlank()) return null;
        String limpio = value.trim().replace("-", "");
        if (limpio.length() != 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
        }
        try {
            return LocalDate.parse(limpio, BASIC_DATE).format(BASIC_DATE);
        } catch (java.time.format.DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
        }
    }

    private List<Integer> deduplicar(List<Integer> valores) {
        if (valores == null) return List.of();
        return new LinkedHashSet<>(valores).stream().filter(Objects::nonNull).toList();
    }

    /** Incluye los datos de la persona y del prestamo para la tabla de B-13/B-14. */
    private DevolucionResponse toResponse(MDevolucion devolucion) {
        List<DevolucionDetalleResponse> ejemplares = detalles.findByDevolucion_Codd(devolucion.getCodd())
                .stream()
                .map(d -> {
                    Ejemplar ejemplar = d.getEjemplar();
                    return new DevolucionDetalleResponse(
                            ejemplar.getCodinv(),
                            ejemplar.getTexto() == null ? null : ejemplar.getTexto().getCodt(),
                            ejemplar.getTexto() == null ? null : ejemplar.getTexto().getTitulo());
                })
                .toList();

        MPrestamo prestamo = devolucion.getPrestamo();
        Datos datos = prestamo == null ? null : prestamo.getDatos();
        Personal persona = datos == null ? null : datos.getPersona();

        return new DevolucionResponse(
                devolucion.getCodd(),
                devolucion.getFecha(),
                devolucion.getEstado(),
                devolucion.getUsuario() == null ? null : devolucion.getUsuario().getLogin(),
                prestamo == null ? null : prestamo.getCopp(),
                persona == null ? null : persona.getNombreCompleto(),
                ejemplares);
    }
}
