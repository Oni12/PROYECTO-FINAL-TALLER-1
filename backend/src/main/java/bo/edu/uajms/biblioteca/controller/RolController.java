package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaRolesResponse;
import bo.edu.uajms.biblioteca.dto.RolRequest;
import bo.edu.uajms.biblioteca.dto.RolResponse;
import bo.edu.uajms.biblioteca.service.RolService;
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
 * API de la pantalla B-15 (Gestion Roles).
 *
 * <p>La lectura esta disponible para cualquier usuario autenticado; las altas,
 * modificaciones y bajas solo para {@code ADMINISTRADOR}.</p>
 */
@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
public class RolController {

    private static final String ADMIN = "hasRole('ADMINISTRADOR')";

    private final RolService rolService;

    /** Listado paginado: {@code ?filtro=&estado=ACTIVOS|BAJAS|TODOS&pagina=0}. */
    @GetMapping
    PaginaRolesResponse listar(@RequestParam(required = false) String filtro,
                               @RequestParam(defaultValue = "TODOS") String estado,
                               @RequestParam(defaultValue = "0") int pagina) {
        return rolService.listar(filtro, estado, pagina);
    }

    @GetMapping("/{codr}")
    RolResponse obtener(@PathVariable Integer codr) {
        return rolService.obtener(codr);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ADMIN)
    RolResponse crear(@Valid @RequestBody RolRequest request) {
        return rolService.crear(request);
    }

    @PutMapping("/{codr}")
    @PreAuthorize(ADMIN)
    RolResponse actualizar(@PathVariable Integer codr,
                           @Valid @RequestBody RolRequest request) {
        return rolService.actualizar(codr, request);
    }

    /** Botones "B" (baja) y "H" (habilitar) de la tabla. */
    @PatchMapping("/{codr}/estado")
    @PreAuthorize(ADMIN)
    RolResponse cambiarEstado(@PathVariable Integer codr,
                              @RequestParam boolean activo) {
        return rolService.cambiarEstado(codr, activo);
    }

    @DeleteMapping("/{codr}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void eliminar(@PathVariable Integer codr) {
        rolService.eliminar(codr);
    }
}
