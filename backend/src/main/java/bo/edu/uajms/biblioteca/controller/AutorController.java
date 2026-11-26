package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.AutorRequest;
import bo.edu.uajms.biblioteca.dto.AutorResponse;
import bo.edu.uajms.biblioteca.dto.PaginaAutoresResponse;
import bo.edu.uajms.biblioteca.service.AutorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * API del catalogo de autores (pantalla B-9), con alta, modificacion, baja
 * logica y habilitacion.
 */
@RestController
@RequestMapping("/api/autores")
@RequiredArgsConstructor
public class AutorController {
    private final AutorService autores;

    @GetMapping
    PaginaAutoresResponse listar(@RequestParam(required = false) String filtro,
                                 @RequestParam(defaultValue = "ACTIVOS") String estado,
                                 @RequestParam(defaultValue = "0") int pagina) {
        return autores.listar(filtro, estado, pagina);
    }

    @GetMapping("/{coda}")
    AutorResponse obtener(@PathVariable Integer coda) {
        return autores.obtener(coda);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    @ResponseStatus(HttpStatus.CREATED)
    AutorResponse crear(@Valid @RequestBody AutorRequest request) {
        return autores.crear(request);
    }

    @PutMapping("/{coda}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    AutorResponse actualizar(@PathVariable Integer coda,
                             @Valid @RequestBody AutorRequest request) {
        return autores.actualizar(coda, request);
    }

    @PatchMapping("/{coda}/estado")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    AutorResponse cambiarEstado(@PathVariable Integer coda,
                                @RequestParam boolean activo) {
        return autores.cambiarEstado(coda, activo);
    }

    @DeleteMapping("/{coda}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void eliminar(@PathVariable Integer coda) {
        autores.eliminar(coda);
    }
}
