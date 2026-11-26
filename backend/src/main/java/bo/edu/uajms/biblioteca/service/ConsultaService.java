package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.DisponibilidadResponse;
import bo.edu.uajms.biblioteca.dto.EjemplarDigitalResponse;
import bo.edu.uajms.biblioteca.dto.FormatoDigitalResponse;
import bo.edu.uajms.biblioteca.dto.HistorialUsuarioResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEjemplaresDigitalesResponse;
import bo.edu.uajms.biblioteca.dto.PrestamoResponse;
import bo.edu.uajms.biblioteca.dto.TextoDigitalResponse;
import bo.edu.uajms.biblioteca.model.Autor;
import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Texto;
import bo.edu.uajms.biblioteca.model.TextoTipo;
import bo.edu.uajms.biblioteca.repository.PersonalRepository;
import bo.edu.uajms.biblioteca.repository.TextoRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Consultas de solo lectura de la pantalla B-20 (Busquedas y Consultas).
 *
 * <p>Se usa JPQL dinamico porque los filtros son opcionales y combinables. La
 * disponibilidad y los vencidos se calculan en el momento, sin columnas
 * redundantes: un ejemplar esta disponible si no tiene un detalle de prestamo
 * activo y un prestamo esta vencido si su fecha final ya paso y aun tiene
 * ejemplares pendientes.</p>
 */
@Service
@RequiredArgsConstructor
public class ConsultaService {

    /** Las fechas del modelo son VARCHAR(8) con formato YYYYMMDD. */
    private static final DateTimeFormatter BASIC_DATE = DateTimeFormatter.BASIC_ISO_DATE;

    private final TextoRepository textos;
    private final PersonalRepository personas;
    private final PrestamoService prestamoService;

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Textos que tienen al menos un formato digital cargado. Un tipo es digital
     * cuando {@code tipos.sw = 1} y su fila de {@code tipotex.docum} tiene valor.
     */
    @Transactional(readOnly = true)
    public List<TextoDigitalResponse> textosDigitales(String filtro, Integer coda, Integer code,
                                                      Integer codtipo) {
        String patron = Filtros.termino(filtro);

        StringBuilder jpql = new StringBuilder("""
                select distinct t from Texto t
                join t.tipos tt
                join tt.tipo ti
                where ti.sw = 1
                  and tt.docum is not null
                  and trim(tt.docum) <> ''
                """);
        if (patron != null) {
            // El filtro busca por titulo o por cualquiera de los apellidos del autor.
            jpql.append(" and (lower(t.titulo) like :filtro")
                    .append(" or exists (select e from Escribe e where e.texto = t and (")
                    .append("lower(e.autor.nombre) like :filtro")
                    .append(" or lower(coalesce(e.autor.apellidoPaterno, '')) like :filtro")
                    .append(" or lower(coalesce(e.autor.apellidoMaterno, '')) like :filtro)))");
        }
        if (coda != null) jpql.append(" and t.area.coda = :coda");
        if (code != null) jpql.append(" and t.editorial.code = :code");
        if (codtipo != null) jpql.append(" and ti.codtipo = :codtipo");
        jpql.append(" order by t.titulo");

        var query = entityManager.createQuery(jpql.toString(), Texto.class);
        if (patron != null) query.setParameter("filtro", patron);
        if (coda != null) query.setParameter("coda", coda);
        if (code != null) query.setParameter("code", code);
        if (codtipo != null) query.setParameter("codtipo", codtipo);

        return query.getResultList().stream().map(this::toDigital).toList();
    }

    /**
     * Busqueda paginada de ejemplares digitales (pantalla B-20).
     *
     * <p>Todos los filtros son opcionales: titulo y autor se buscan por
     * coincidencia parcial y area/editorial/tipo por igualdad. Cada resultado es
     * un formato digital del texto, que es lo que abre el visor B-20.1.</p>
     */
    @Transactional(readOnly = true)
    public PaginaEjemplaresDigitalesResponse ejemplaresDigitales(String titulo, String autor,
                                                                Integer coda, Integer code,
                                                                Integer codtipo, int pagina) {
        if (pagina < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "La pagina no puede ser negativa.");
        }

        String patronTitulo = Filtros.termino(titulo);
        String patronAutor = Filtros.termino(autor);

        StringBuilder jpql = new StringBuilder("""
                from TextoTipo tt
                join tt.texto t
                join tt.tipo ti
                where ti.sw = 1
                  and tt.docum is not null
                  and trim(tt.docum) <> ''
                  and t.estado = 1
                """);
        if (patronTitulo != null) {
            jpql.append(" and lower(t.titulo) like :titulo");
        }
        if (patronAutor != null) {
            jpql.append(" and exists (select e from Escribe e where e.texto = t and (")
                    .append("lower(e.autor.nombre) like :autor")
                    .append(" or lower(coalesce(e.autor.apellidoPaterno, '')) like :autor")
                    .append(" or lower(coalesce(e.autor.apellidoMaterno, '')) like :autor))");
        }
        if (coda != null) jpql.append(" and t.area.coda = :coda");
        if (code != null) jpql.append(" and t.editorial.code = :code");
        if (codtipo != null) jpql.append(" and ti.codtipo = :codtipo");

        TypedQuery<Long> conteo = entityManager.createQuery(
                "select count(tt) " + jpql, Long.class);
        TypedQuery<TextoTipo> consulta = entityManager.createQuery(
                "select tt " + jpql + " order by t.titulo, ti.nombre", TextoTipo.class);

        if (patronTitulo != null) {
            conteo.setParameter("titulo", patronTitulo);
            consulta.setParameter("titulo", patronTitulo);
        }
        if (patronAutor != null) {
            conteo.setParameter("autor", patronAutor);
            consulta.setParameter("autor", patronAutor);
        }
        if (coda != null) {
            conteo.setParameter("coda", coda);
            consulta.setParameter("coda", coda);
        }
        if (code != null) {
            conteo.setParameter("code", code);
            consulta.setParameter("code", code);
        }
        if (codtipo != null) {
            conteo.setParameter("codtipo", codtipo);
            consulta.setParameter("codtipo", codtipo);
        }

        long total = conteo.getSingleResult();
        int tamano = 10;
        int totalPaginas = (int) Math.ceil((double) total / tamano);
        List<EjemplarDigitalResponse> contenido = consulta
                .setFirstResult(pagina * tamano)
                .setMaxResults(tamano)
                .getResultList()
                .stream()
                .map(this::toEjemplarDigital)
                .toList();

        return new PaginaEjemplaresDigitalesResponse(
                contenido, total, totalPaginas, pagina, tamano);
    }

    /** Ejemplares registrados frente a ejemplares sin prestamo activo. */
    @Transactional(readOnly = true)
    public DisponibilidadResponse disponibilidad(Integer codt) {
        Texto texto = textos.findById(codt)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Texto no encontrado."));

        long totalEjemplares = entityManager.createQuery("""
                select count(e) from Ejemplar e
                where e.texto.codt = :codt and e.estado = 1
                """, Long.class)
                .setParameter("codt", codt)
                .getSingleResult();

        long disponibles = entityManager.createQuery("""
                select count(e) from Ejemplar e
                where e.texto.codt = :codt and e.estado = 1
                  and not exists (select d from DPrestamo d
                                  where d.ejemplar = e and d.estado = 1)
                """, Long.class)
                .setParameter("codt", codt)
                .getSingleResult();

        return new DisponibilidadResponse(texto.getCodt(), texto.getTitulo(),
                totalEjemplares, disponibles);
    }

    /** Prestamos activos cuya fecha final ya paso y que aun tienen pendientes. */
    @Transactional(readOnly = true)
    public List<PrestamoResponse> prestamosVencidos() {
        String hoy = LocalDate.now().format(BASIC_DATE);

        List<Integer> vencidos = entityManager.createQuery("""
                select m.copp from MPrestamo m
                where m.estado = 1
                  and m.ffin < :hoy
                  and exists (select d.id from DPrestamo d
                              where d.prestamo = m and d.estado = 1)
                order by m.ffin asc
                """, Integer.class)
                .setParameter("hoy", hoy)
                .getResultList();

        // Se reutiliza el armado de PrestamoResponse para no duplicar el detalle.
        return vencidos.stream().map(prestamoService::obtener).toList();
    }

    /** Todos los prestamos (activos, devueltos y anulados) de una persona. */
    @Transactional(readOnly = true)
    public HistorialUsuarioResponse historialPorUsuario(Integer codper) {
        Personal persona = personas.findById(codper)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Persona no encontrada."));

        Datos datos = persona.getDatos();
        if (datos == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "La persona no tiene cedula registrada.");
        }

        List<Integer> copps = entityManager.createQuery("""
                select m.copp from MPrestamo m
                where m.datos.ci = :ci
                order by m.copp desc
                """, Integer.class)
                .setParameter("ci", datos.getCi())
                .getResultList();

        List<PrestamoResponse> prestamos = copps.stream()
                .map(prestamoService::obtener)
                .toList();

        return new HistorialUsuarioResponse(persona.getCodper(),
                persona.getNombreCompleto(), datos.getCi(), prestamos);
    }

    /** Convierte el formato digital en una fila de la tabla de resultados de B-20. */
    private EjemplarDigitalResponse toEjemplarDigital(TextoTipo relacion) {
        Texto texto = relacion.getTexto();
        List<Autor> autores = entityManager.createQuery("""
                select a from Escribe e join e.autor a
                where e.texto.codt = :codt
                order by a.apellidoPaterno, a.apellidoMaterno, a.nombre
                """, Autor.class)
                .setParameter("codt", texto.getCodt())
                .getResultList();
        String autoresTexto = autores.stream()
                .map(Autor::getNombreCompleto)
                .collect(Collectors.joining(", "));

        return new EjemplarDigitalResponse(
                texto.getCodt(),
                relacion.getTipo().getCodtipo(),
                texto.getTitulo(),
                autoresTexto.isBlank() ? null : autoresTexto,
                texto.getArea() == null ? null : texto.getArea().getNombre(),
                texto.getEditorial() == null ? null : texto.getEditorial().getNombre(),
                texto.getFechapub(),
                relacion.getTipo().getNombre(),
                relacion.getDocum());
    }

    /** Arma un texto digital con sus formatos disponibles para el visor B-20.1. */
    private TextoDigitalResponse toDigital(Texto texto) {
        List<FormatoDigitalResponse> formatos = entityManager.createQuery("""
                select tt from TextoTipo tt
                where tt.texto.codt = :codt
                  and tt.tipo.sw = 1
                  and tt.docum is not null
                  and trim(tt.docum) <> ''
                """, TextoTipo.class)
                .setParameter("codt", texto.getCodt())
                .getResultList()
                .stream()
                .map(relacion -> new FormatoDigitalResponse(
                        relacion.getTipo().getCodtipo(),
                        relacion.getTipo().getNombre(),
                        relacion.getDocum()))
                .toList();

        return new TextoDigitalResponse(
                texto.getCodt(),
                texto.getTitulo(),
                texto.getArea() == null ? null : texto.getArea().getNombre(),
                texto.getEditorial() == null ? null : texto.getEditorial().getNombre(),
                formatos);
    }
}
