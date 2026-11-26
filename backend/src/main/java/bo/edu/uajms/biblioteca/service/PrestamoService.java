package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.DevolucionResumenResponse;
import bo.edu.uajms.biblioteca.dto.PaginaPrestamosResponse;
import bo.edu.uajms.biblioteca.dto.PrestamoDetalleResponse;
import bo.edu.uajms.biblioteca.dto.PrestamoRequest;
import bo.edu.uajms.biblioteca.dto.PrestamoResponse;
import bo.edu.uajms.biblioteca.model.DPrestamo;
import bo.edu.uajms.biblioteca.model.DPrestamoId;
import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Ejemplar;
import bo.edu.uajms.biblioteca.model.MPrestamo;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.DPrestamoRepository;
import bo.edu.uajms.biblioteca.repository.DatosRepository;
import bo.edu.uajms.biblioteca.repository.MDevolucionRepository;
import bo.edu.uajms.biblioteca.repository.MPrestamoRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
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
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Registro y anulacion de prestamos (pantalla B-12 y detalle B-13).
 *
 * <p>Un prestamo es la cabecera {@code mprestamo} y sus ejemplares son filas de
 * {@code dprestamo}. No existe un estado "cerrado": mientras algun detalle tenga
 * {@code estado = 1} el prestamo sigue pendiente; cuando todos estan en
 * {@code 0} el prestamo quedo devuelto. Un prestamo anulado tiene
 * {@code mprestamo.estado = 0}.</p>
 *
 * <p>La disponibilidad no se guarda en {@code ejemplares}: se deduce de que no
 * exista un detalle activo para ese ejemplar. Antes de prestar se bloquea la fila
 * del ejemplar ({@link LockModeType#PESSIMISTIC_WRITE}) para que dos solicitudes
 * simultaneas no presten el mismo ejemplar.</p>
 */
@Service
@RequiredArgsConstructor
public class PrestamoService {

    /** Prestamos por pagina (pantalla B-12). */
    private static final int PAGE_SIZE = 15;

    /** Las fechas del modelo son VARCHAR(8) con formato YYYYMMDD. */
    private static final DateTimeFormatter BASIC_DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final MPrestamoRepository prestamos;
    private final DPrestamoRepository detalles;
    private final MDevolucionRepository devoluciones;
    private final DatosRepository datosRepository;

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional(readOnly = true)
    public PaginaPrestamosResponse listar(String filtro, String estado, Integer ci, Integer copp,
                                          String desde, String hasta, String devuelto, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE, Sort.by("copp").descending());

        String fechaDesde = parseFechaFiltro(desde, "La fecha inicial del filtro no es válida.");
        String fechaHasta = parseFechaFiltro(hasta, "La fecha final del filtro no es válida.");
        if (fechaDesde != null && fechaHasta != null && fechaDesde.compareTo(fechaHasta) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La fecha inicial del filtro no puede ser posterior a la final.");
        }

        Page<MPrestamo> page = prestamos.buscar(
                Filtros.termino(filtro), Filtros.estado(estado), ci, copp,
                fechaDesde, fechaHasta, parseDevuelto(devuelto), pageable);

        return new PaginaPrestamosResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public PrestamoResponse obtener(Integer copp) {
        return toResponse(findPrestamo(copp));
    }

    /** Alta del prestamo con validacion de fechas, persona y disponibilidad. */
    @Transactional
    public PrestamoResponse crear(PrestamoRequest request) {
        // 1 = domicilio, 2 = sala (valores fijos del diccionario de datos).
        if (!Objects.equals(request.tipopres(), 1) && !Objects.equals(request.tipopres(), 2)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El tipo de prestamo debe ser 1 o 2.");
        }

        LocalDate fini = parseDate(request.fini());
        LocalDate ffin = parseDate(request.ffin());
        if (fini.isAfter(ffin)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La fecha inicial no puede ser posterior a la final.");
        }
        // La fecha de registro es opcional: si no llega se usa la del dia.
        LocalDate fechaRegistro = request.fecha() == null || request.fecha().isBlank()
                ? LocalDate.now()
                : parseDate(request.fecha());

        // La cedula debe pertenecer a la persona duenha del login indicado.
        Datos datos = datosRepository.findById(request.ci())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "La cedula indicada no existe."));
        Personal persona = datos.getPersona();
        Usuario usuario = persona == null ? null : persona.getUsuario();
        if (usuario == null || request.login() == null
                || !request.login().equalsIgnoreCase(usuario.getLogin())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El usuario no corresponde a la cedula.");
        }
        if (!Objects.equals(usuario.getEstado(), 1) || !Objects.equals(persona.getEstado(), 1)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El usuario no esta activo.");
        }

        List<Integer> codinvs = deduplicar(request.ejemplares());
        if (codinvs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Debe incluir al menos un ejemplar.");
        }

        // Se recorren en orden para que un fallo identifique el ejemplar exacto.
        Map<Integer, Ejemplar> seleccionados = new LinkedHashMap<>();
        for (Integer codinv : codinvs) {
            // El bloqueo se mantiene hasta el commit de la transaccion.
            Ejemplar ejemplar = entityManager.find(
                    Ejemplar.class, codinv, LockModeType.PESSIMISTIC_WRITE);
            if (ejemplar == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El ejemplar " + codinv + " no existe.");
            }
            if (!Objects.equals(ejemplar.getEstado(), 1)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El ejemplar " + codinv + " esta dado de baja.");
            }
            if (detalles.existsByEjemplar_CodinvAndEstado(codinv, 1)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "El ejemplar " + codinv + " ya tiene un prestamo activo.");
            }
            seleccionados.put(codinv, ejemplar);
        }

        MPrestamo prestamo = new MPrestamo();
        prestamo.setFecha(fechaRegistro.format(BASIC_DATE));
        prestamo.setFini(fini.format(BASIC_DATE));
        prestamo.setFfin(ffin.format(BASIC_DATE));
        prestamo.setTipopres(request.tipopres());
        prestamo.setEstado(1);
        prestamo.setDatos(datos);
        prestamo.setUsuario(usuario);
        // saveAndFlush obtiene el COPP generado antes de crear los detalles.
        prestamos.saveAndFlush(prestamo);

        for (Map.Entry<Integer, Ejemplar> seleccion : seleccionados.entrySet()) {
            DPrestamo detalle = new DPrestamo();
            detalle.setId(new DPrestamoId(prestamo.getCopp(), seleccion.getKey()));
            detalle.setPrestamo(prestamo);
            detalle.setEjemplar(seleccion.getValue());
            detalle.setEstado(1);
            entityManager.persist(detalle);
        }
        detalles.flush();

        return toResponse(prestamo);
    }

    /**
     * Anula un prestamo completo. No se permite si ya tiene devoluciones activas,
     * porque esas devoluciones dejarian de tener sentido.
     */
    @Transactional
    public PrestamoResponse anular(Integer copp) {
        MPrestamo prestamo = findPrestamo(copp);
        if (Objects.equals(prestamo.getEstado(), 0)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El prestamo ya esta anulado.");
        }
        if (devoluciones.existsByPrestamo_CoppAndEstado(copp, 1)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede anular un prestamo con devoluciones activas.");
        }

        // Baja logica: los ejemplares quedan libres al pasar los detalles a 0.
        for (DPrestamo detalle : detalles.findByPrestamo_Copp(copp)) {
            detalle.setEstado(0);
        }
        prestamo.setEstado(0);
        detalles.flush();

        return toResponse(prestamo);
    }

    private MPrestamo findPrestamo(Integer copp) {
        return prestamos.findById(copp)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Prestamo no encontrado."));
    }

    private LocalDate parseDate(String value) {
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Las fechas deben tener formato YYYYMMDD.");
        }
        try {
            return LocalDate.parse(value, BASIC_DATE);
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Las fechas deben tener formato YYYYMMDD.");
        }
    }

    /**
     * Convierte un filtro de fecha opcional (acepta YYYYMMDD o YYYY-MM-DD,
     * como los envia el input date del navegador) al formato del modelo.
     */
    private String parseFechaFiltro(String value, String mensaje) {
        if (value == null || value.isBlank()) return null;
        String limpio = value.trim().replace("-", "");
        if (limpio.length() != 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
        }
        try {
            return LocalDate.parse(limpio, BASIC_DATE).format(BASIC_DATE);
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, mensaje);
        }
    }

    /**
     * Traduce el filtro de devolucion de la pantalla B-13 al estado de los
     * detalles: {@code 0} prestados (queda algun ejemplar activo) y {@code 1}
     * devueltos (todos los ejemplares ya volvieron).
     */
    private Integer parseDevuelto(String devuelto) {
        if (devuelto == null || devuelto.isBlank() || devuelto.equalsIgnoreCase("TODOS")) {
            return null;
        }
        return switch (devuelto.trim().toUpperCase(java.util.Locale.ROOT)) {
            case "DEVUELTOS" -> 1;
            case "PRESTADOS" -> 0;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El filtro de devolucion no es válido.");
        };
    }

    private List<Integer> deduplicar(List<Integer> valores) {
        if (valores == null) return List.of();
        return new LinkedHashSet<>(valores).stream().filter(Objects::nonNull).toList();
    }

    /**
     * Arma la respuesta que consume la tabla y el detalle. "Pendiente" y
     * "vencido" se calculan en cada consulta para que no queden desactualizados.
     */
    private PrestamoResponse toResponse(MPrestamo prestamo) {
        List<DPrestamo> detalle = detalles.findByPrestamo_Copp(prestamo.getCopp());
        boolean pendiente = detalle.stream().anyMatch(d -> Objects.equals(d.getEstado(), 1));
        boolean vencido = Objects.equals(prestamo.getEstado(), 1)
                && pendiente
                && LocalDate.parse(prestamo.getFfin(), BASIC_DATE).isBefore(LocalDate.now());

        List<PrestamoDetalleResponse> ejemplares = detalle.stream()
                .map(d -> {
                    Ejemplar ejemplar = d.getEjemplar();
                    return new PrestamoDetalleResponse(
                            ejemplar.getCodinv(),
                            ejemplar.getTexto() == null ? null : ejemplar.getTexto().getCodt(),
                            ejemplar.getTexto() == null ? null : ejemplar.getTexto().getTitulo(),
                            d.getEstado(),
                            Objects.equals(d.getEstado(), 0));
                })
                .toList();

        List<DevolucionResumenResponse> resumenDevoluciones =
                devoluciones.findByPrestamo_CoppOrderByCoddDesc(prestamo.getCopp()).stream()
                        .map(d -> new DevolucionResumenResponse(d.getCodd(), d.getFecha(), d.getEstado()))
                        .toList();

        Datos datos = prestamo.getDatos();
        Personal persona = datos == null ? null : datos.getPersona();

        return new PrestamoResponse(
                prestamo.getCopp(),
                prestamo.getFecha(),
                prestamo.getFini(),
                prestamo.getFfin(),
                prestamo.getTipopres(),
                prestamo.getEstado(),
                datos == null ? null : datos.getCi(),
                persona == null ? null : persona.getNombreCompleto(),
                prestamo.getUsuario() == null ? null : prestamo.getUsuario().getLogin(),
                pendiente,
                vencido,
                ejemplares,
                resumenDevoluciones);
    }
}
