package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaTiposResponse;
import bo.edu.uajms.biblioteca.dto.TipoTextoRequest;
import bo.edu.uajms.biblioteca.dto.TipoTextoResponse;
import bo.edu.uajms.biblioteca.service.TipoTextoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * API del catalogo de tipos de material (pantalla B-8). El campo {@code sw}
 * distingue los tipos digitales de los impresos.
 */
@RestController
@RequestMapping("/api/tipos")
@RequiredArgsConstructor
public class TipoTextoController {
    private static final String ROLES_GESTION = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final TipoTextoService tipos;

    @GetMapping
    PaginaTiposResponse listar(@RequestParam(required = false) String filtro,
                               @RequestParam(defaultValue = "TODOS") String estado,
                               @RequestParam(defaultValue = "0") int pagina) {
        return tipos.listar(filtro, estado, pagina);
    }

    @GetMapping("/{codtipo}")
    TipoTextoResponse obtener(@PathVariable Integer codtipo) {
        return tipos.obtener(codtipo);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES_GESTION)
    TipoTextoResponse crear(@Valid @RequestBody TipoTextoRequest request) {
        return tipos.crear(request);
    }

    @PutMapping("/{codtipo}")
    @PreAuthorize(ROLES_GESTION)
    TipoTextoResponse actualizar(@PathVariable Integer codtipo,
                                 @Valid @RequestBody TipoTextoRequest request) {
        return tipos.actualizar(codtipo, request);
    }

    @PatchMapping("/{codtipo}/estado")
    @PreAuthorize(ROLES_GESTION)
    TipoTextoResponse cambiarEstado(@PathVariable Integer codtipo,
                                    @RequestParam(defaultValue = "true") boolean activo) {
        return tipos.cambiarEstado(codtipo, activo);
    }

    @DeleteMapping("/{codtipo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ROLES_GESTION)
    void eliminar(@PathVariable Integer codtipo) {
        tipos.eliminar(codtipo);
    }
}
