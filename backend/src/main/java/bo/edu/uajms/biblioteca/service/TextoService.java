package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.PaginaTextosResponse;
import bo.edu.uajms.biblioteca.dto.TextoAutorResponse;
import bo.edu.uajms.biblioteca.dto.TextoRequest;
import bo.edu.uajms.biblioteca.dto.TextoResponse;
import bo.edu.uajms.biblioteca.dto.TextoTipoRequest;
import bo.edu.uajms.biblioteca.dto.TextoTipoResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Area;
import bo.edu.uajms.biblioteca.model.Autor;
import bo.edu.uajms.biblioteca.model.Editorial;
import bo.edu.uajms.biblioteca.model.Escribe;
import bo.edu.uajms.biblioteca.model.EscribeId;
import bo.edu.uajms.biblioteca.model.Texto;
import bo.edu.uajms.biblioteca.model.TextoTipo;
import bo.edu.uajms.biblioteca.model.TextoTipoId;
import bo.edu.uajms.biblioteca.model.TipoTexto;
import bo.edu.uajms.biblioteca.repository.AreaRepository;
import bo.edu.uajms.biblioteca.repository.AutorRepository;
import bo.edu.uajms.biblioteca.repository.EditorialRepository;
import bo.edu.uajms.biblioteca.repository.EscribeRepository;
import bo.edu.uajms.biblioteca.repository.TextoRepository;
import bo.edu.uajms.biblioteca.repository.TextoTipoRepository;
import bo.edu.uajms.biblioteca.repository.TipoTextoRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Gestion del material bibliografico (pantallas B-10 y B-11).
 *
 * <p>Un texto se relaciona con autores mediante {@code escriben} y con tipos de
 * material mediante {@code tipotex}. Los tipos digitales ({@code tipos.sw = 1})
 * exigen un documento, que puede ser un nombre de archivo subido a
 * {@code uploads/documentos} o una URL ya registrada. Al modificar un texto se
 * conserva el documento anterior del tipo cuando la peticion no envia uno nuevo.</p>
 */
@Service
@RequiredArgsConstructor
public class TextoService {

    /** Textos por pagina (pantalla B-10). */
    private static final int PAGE_SIZE = 15;

    /** Las fechas del modelo son VARCHAR(8) con formato YYYYMMDD. */
    private static final DateTimeFormatter FORMATO_FECHA = DateTimeFormatter.BASIC_ISO_DATE;

    private static final String MENSAJE_FECHA =
            "La fecha de publicación debe tener formato YYYYMMDD.";

    private final TextoRepository textos;
    private final TextoTipoRepository tiposTexto;
    private final EscribeRepository escriben;
    private final AreaRepository areas;
    private final EditorialRepository editoriales;
    private final AutorRepository autores;
    private final TipoTextoRepository tipos;
    private final DocumentoStorageService documentos;

    @Transactional(readOnly = true)
    public PaginaTextosResponse listar(String filtro, String estado, Integer coda, Integer code,
                                       Integer codtipo, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE, Sort.by("titulo").ascending());

        Page<Texto> page = textos.buscar(
                Filtros.termino(filtro), coda, code, codtipo, Filtros.estado(estado), pageable);
        return new PaginaTextosResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    @Transactional(readOnly = true)
    public TextoResponse obtener(Integer codt) {
        return toResponse(findTexto(codt));
    }

    @Transactional
    public TextoResponse crear(TextoRequest request) {
        String titulo = request.titulo().trim();
        if (textos.existsByTituloIgnoreCase(titulo)) {
            throw new DuplicateResourceException("Ya existe un texto con ese título.");
        }
        String fechapub = validarFecha(request.fechapub());
        Area area = findArea(request.coda());
        Editorial editorial = findEditorial(request.code());

        Texto texto = new Texto();
        texto.setTitulo(titulo);
        texto.setResumen(blankToNull(request.resumen()));
        texto.setIsbn(blankToNull(request.isbn()));
        texto.setEdicion(request.edicion());
        texto.setFechapub(fechapub);
        texto.setEstado(1);
        texto.setArea(area);
        texto.setEditorial(editorial);
        textos.saveAndFlush(texto);

        guardarRelaciones(texto, request);
        return toResponse(findTexto(texto.getCodt()));
    }

    @Transactional
    public TextoResponse actualizar(Integer codt, TextoRequest request) {
        Texto texto = findTexto(codt);
        String titulo = request.titulo().trim();
        if (!titulo.equalsIgnoreCase(texto.getTitulo()) && textos.existsByTituloIgnoreCase(titulo)) {
            throw new DuplicateResourceException("Ya existe un texto con ese título.");
        }
        String fechapub = validarFecha(request.fechapub());
        Area area = findArea(request.coda());
        Editorial editorial = findEditorial(request.code());

        texto.setTitulo(titulo);
        texto.setResumen(blankToNull(request.resumen()));
        texto.setIsbn(blankToNull(request.isbn()));
        texto.setEdicion(request.edicion());
        texto.setFechapub(fechapub);
        texto.setArea(area);
        texto.setEditorial(editorial);
        textos.save(texto);

        // Las relaciones se reemplazan por completo, pero se recuerdan los
        // documentos actuales para no perderlos si la peticion no envia otro.
        Map<Integer, String> documentosPrevios = new LinkedHashMap<>();
        for (TextoTipo relacion : tiposTexto.findByTexto_Codt(codt)) {
            if (relacion.getDocum() != null && !relacion.getDocum().isBlank()) {
                documentosPrevios.put(relacion.getId().getCodtipo(), relacion.getDocum());
            }
        }

        tiposTexto.deleteByTexto(codt);
        escriben.deleteByTexto(codt);
        guardarRelaciones(texto, request, documentosPrevios);

        return toResponse(findTexto(codt));
    }

    @Transactional
    public void eliminar(Integer codt) {
        Texto texto = findTexto(codt);
        textos.delete(texto);
        textos.flush();
    }

    /** Baja logica (B) y habilitacion (H) del texto sin perder sus relaciones. */
    @Transactional
    public TextoResponse cambiarEstado(Integer codt, boolean activo) {
        Texto texto = findTexto(codt);
        texto.setEstado(activo ? 1 : 0);
        textos.save(texto);
        return toResponse(findTexto(codt));
    }

    private void guardarRelaciones(Texto texto, TextoRequest request) {
        guardarRelaciones(texto, request, Map.of());
    }

    private void guardarRelaciones(Texto texto, TextoRequest request,
                                   Map<Integer, String> documentosPrevios) {
        guardarAutores(texto, request.autores());
        guardarTipos(texto, request.tipos(), documentosPrevios);
    }

    private void guardarAutores(Texto texto, List<Integer> codigos) {
        if (codigos == null || codigos.isEmpty()) return;

        Set<Integer> unicos = new LinkedHashSet<>();
        for (Integer coda : codigos) {
            if (coda != null) unicos.add(coda);
        }

        List<Escribe> relaciones = new ArrayList<>();
        for (Integer coda : unicos) {
            Autor autor = autores.findById(coda)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "El autor indicado no existe."));
            Escribe escribe = new Escribe();
            escribe.setId(new EscribeId(coda, texto.getCodt()));
            escribe.setAutor(autor);
            escribe.setTexto(texto);
            relaciones.add(escribe);
        }
        escriben.saveAll(relaciones);
    }

    private void guardarTipos(Texto texto, List<TextoTipoRequest> items,
                              Map<Integer, String> documentosPrevios) {
        if (items == null || items.isEmpty()) return;

        Set<Integer> codigos = new HashSet<>();
        List<TextoTipo> relaciones = new ArrayList<>();
        for (TextoTipoRequest item : items) {
            if (item == null || item.codtipo() == null || !codigos.add(item.codtipo())) continue;

            TipoTexto tipo = tipos.findById(item.codtipo())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "El tipo de texto indicado no existe."));
            String docum = blankToNull(item.docum());
            if (docum == null) {
                docum = documentosPrevios.get(tipo.getCodtipo());
            }
            if (tipo.getSw() != null && tipo.getSw() == 1 && docum == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El documento es obligatorio para el material digital.");
            }

            TextoTipo relacion = new TextoTipo();
            relacion.setId(new TextoTipoId(texto.getCodt(), tipo.getCodtipo()));
            relacion.setTexto(texto);
            relacion.setTipo(tipo);
            relacion.setDocum(docum);
            relaciones.add(relacion);
        }
        tiposTexto.saveAll(relaciones);
    }

    /**
     * Guarda el archivo fisico y actualiza {@code tipotex.docum} con el nombre
     * original. El archivo queda como {@code {codt}-{codtipo}.{ext}}.
     */
    @Transactional
    public TextoTipoResponse subirDocumento(Integer codt, Integer codtipo, MultipartFile archivo) {
        TextoTipo relacion = tiposTexto.findById(new TextoTipoId(codt, codtipo))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El texto no tiene asignado el tipo indicado."));
        if (relacion.getTipo().getSw() == null || relacion.getTipo().getSw() != 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El tipo indicado no requiere documento digital.");
        }

        String nombre = documentos.store(codt, codtipo, archivo);
        relacion.setDocum(nombre);
        tiposTexto.save(relacion);

        return new TextoTipoResponse(codtipo, relacion.getTipo().getNombre(),
                relacion.getTipo().getSw(), nombre);
    }

    /**
     * Devuelve el documento para el visor B-20.1. Se envia "inline" para que el
     * navegador pueda mostrarlo sin descargarlo y con el nombre original.
     */
    @Transactional(readOnly = true)
    public ResponseEntity<Resource> descargarDocumento(Integer codt, Integer codtipo) {
        TextoTipo relacion = tiposTexto.findById(new TextoTipoId(codt, codtipo))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "El texto no tiene ese tipo de documento."));
        String nombre = relacion.getDocum();
        if (nombre == null || nombre.isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "El documento no está disponible.");
        }

        Path archivo = documentos.read(codt, codtipo);
        Resource recurso = new FileSystemResource(archivo);
        MediaType tipoContenido = MediaTypeFactory.getMediaType(nombre)
                .orElse(MediaType.APPLICATION_OCTET_STREAM);

        return ResponseEntity.ok()
                .contentType(tipoContenido)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline()
                                .filename(nombre, StandardCharsets.UTF_8)
                                .build().toString())
                .body(recurso);
    }

    private Area findArea(Integer coda) {
        return areas.findById(coda)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "El área indicada no existe."));
    }

    private Editorial findEditorial(Integer code) {
        return editoriales.findById(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "La editorial indicada no existe."));
    }

    private Texto findTexto(Integer codt) {
        return textos.findById(codt)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Texto no encontrado."));
    }

    private String validarFecha(String fechapub) {
        if (fechapub == null || fechapub.isBlank()) return null;

        String valor = fechapub.trim();
        try {
            LocalDate.parse(valor, FORMATO_FECHA);
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, MENSAJE_FECHA);
        }
        return valor;
    }

    private TextoResponse toResponse(Texto texto) {
        return toResponse(texto,
                tiposTexto.findByTexto_Codt(texto.getCodt()),
                escriben.findByTexto_Codt(texto.getCodt()));
    }

    private TextoResponse toResponse(Texto texto, List<TextoTipo> tipos, List<Escribe> autores) {
        List<TextoTipoResponse> tiposResponse = tipos.stream()
                .map(tipo -> new TextoTipoResponse(
                        tipo.getId().getCodtipo(),
                        tipo.getTipo().getNombre(),
                        tipo.getTipo().getSw(),
                        tipo.getDocum()))
                .toList();
        List<TextoAutorResponse> autoresResponse = autores.stream()
                .map(escribe -> new TextoAutorResponse(
                        escribe.getAutor().getCoda(),
                        escribe.getAutor().getNombreCompleto()))
                .toList();

        return new TextoResponse(
                texto.getCodt(), texto.getTitulo(), texto.getResumen(), texto.getIsbn(),
                texto.getEdicion(), texto.getFechapub(), texto.getEstado(),
                texto.getArea().getCoda(), texto.getArea().getNombre(),
                texto.getEditorial().getCode(), texto.getEditorial().getNombre(),
                autoresResponse, tiposResponse);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
