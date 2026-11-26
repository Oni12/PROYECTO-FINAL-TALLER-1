package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaTextosResponse;
import bo.edu.uajms.biblioteca.dto.TextoRequest;
import bo.edu.uajms.biblioteca.dto.TextoResponse;
import bo.edu.uajms.biblioteca.dto.TextoTipoResponse;
import bo.edu.uajms.biblioteca.service.TextoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * API del material bibliografico (pantallas B-10 y B-11).
 *
 * <p>Ademas del CRUD incluye la carga del documento digital de un tipo
 * ({@code POST /api/textos/{codt}/documentos/{codtipo}}) y su lectura para el
 * visor B-20.1.</p>
 */
@RestController
@RequestMapping("/api/textos")
@RequiredArgsConstructor
public class TextoController {
    private static final String ROLES = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final TextoService textoService;

    @GetMapping
    PaginaTextosResponse listar(@RequestParam(required = false) String filtro,
                                @RequestParam(defaultValue = "TODOS") String estado,
                                @RequestParam(required = false) Integer coda,
                                @RequestParam(required = false) Integer code,
                                @RequestParam(required = false) Integer codtipo,
                                @RequestParam(defaultValue = "0") int pagina) {
        return textoService.listar(filtro, estado, coda, code, codtipo, pagina);
    }

    @GetMapping("/{codt}")
    TextoResponse obtener(@PathVariable Integer codt) {
        return textoService.obtener(codt);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES)
    TextoResponse crear(@Valid @RequestBody TextoRequest request) {
        return textoService.crear(request);
    }

    @PutMapping("/{codt}")
    @PreAuthorize(ROLES)
    TextoResponse actualizar(@PathVariable Integer codt,
                             @Valid @RequestBody TextoRequest request) {
        return textoService.actualizar(codt, request);
    }

    @DeleteMapping("/{codt}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ROLES)
    void eliminar(@PathVariable Integer codt) {
        textoService.eliminar(codt);
    }

    @PatchMapping("/{codt}/estado")
    @PreAuthorize(ROLES)
    TextoResponse cambiarEstado(@PathVariable Integer codt,
                                @RequestParam boolean activo) {
        return textoService.cambiarEstado(codt, activo);
    }

    @PostMapping(value = "/{codt}/documentos/{codtipo}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(ROLES)
    TextoTipoResponse subirDocumento(@PathVariable Integer codt,
                                     @PathVariable Integer codtipo,
                                     @RequestParam("archivo") MultipartFile archivo) {
        return textoService.subirDocumento(codt, codtipo, archivo);
    }

    @GetMapping("/{codt}/documentos/{codtipo}")
    ResponseEntity<Resource> descargarDocumento(@PathVariable Integer codt,
                                                @PathVariable Integer codtipo) {
        return textoService.descargarDocumento(codt, codtipo);
    }
}
