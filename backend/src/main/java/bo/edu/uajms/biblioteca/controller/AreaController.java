package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.AreaRequest;
import bo.edu.uajms.biblioteca.dto.AreaResponse;
import bo.edu.uajms.biblioteca.dto.PaginaAreasResponse;
import bo.edu.uajms.biblioteca.service.AreaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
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

/**
 * API del catalogo de areas (pantalla B-6).
 * Lectura: cualquier usuario autenticado. Escritura: administrador o bibliotecario.
 */
@RestController
@RequestMapping("/api/areas")
@RequiredArgsConstructor
public class AreaController {
    private static final String ROLES = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final AreaService areaService;

    @GetMapping
    PaginaAreasResponse listar(@RequestParam(required = false) String filtro,
                              @RequestParam(defaultValue = "TODOS") String estado,
                              @RequestParam(defaultValue = "0") int pagina) {
        return areaService.listar(filtro, estado, pagina);
    }

    @GetMapping("/{coda}")
    AreaResponse obtener(@PathVariable Integer coda) {
        return areaService.obtener(coda);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES)
    AreaResponse crear(@Valid @RequestBody AreaRequest request) {
        return areaService.crear(request);
    }

    @PutMapping("/{coda}")
    @PreAuthorize(ROLES)
    AreaResponse actualizar(@PathVariable Integer coda,
                            @Valid @RequestBody AreaRequest request) {
        return areaService.actualizar(coda, request);
    }

    @PatchMapping("/{coda}/estado")
    @PreAuthorize(ROLES)
    AreaResponse cambiarEstado(@PathVariable Integer coda,
                               @RequestParam boolean activo) {
        return areaService.cambiarEstado(coda, activo);
    }

    @DeleteMapping("/{coda}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ROLES)
    void eliminar(@PathVariable Integer coda) {
        areaService.eliminar(coda);
    }
}
