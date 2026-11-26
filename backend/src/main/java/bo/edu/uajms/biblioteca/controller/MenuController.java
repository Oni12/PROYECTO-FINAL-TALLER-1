package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.MenuListadoResponse;
import bo.edu.uajms.biblioteca.dto.MenuRequest;
import bo.edu.uajms.biblioteca.dto.PaginaMenusResponse;
import bo.edu.uajms.biblioteca.service.MenuService;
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
 * API de la pantalla B-16 (Gestion Menus).
 *
 * <p>La lectura esta disponible para cualquier usuario autenticado; la escritura
 * requiere {@code ADMINISTRADOR}.</p>
 */
@RestController
@RequestMapping("/api/menus")
@RequiredArgsConstructor
public class MenuController {

    private static final String ADMIN = "hasRole('ADMINISTRADOR')";

    private final MenuService menuService;

    /** Listado paginado: {@code ?filtro=&estado=ACTIVOS|BAJAS|TODOS&pagina=0}. */
    @GetMapping
    PaginaMenusResponse listar(@RequestParam(required = false) String filtro,
                               @RequestParam(defaultValue = "TODOS") String estado,
                               @RequestParam(defaultValue = "0") int pagina) {
        return menuService.listar(filtro, estado, pagina);
    }

    @GetMapping("/{codm}")
    MenuListadoResponse obtener(@PathVariable Integer codm) {
        return menuService.obtener(codm);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ADMIN)
    MenuListadoResponse crear(@Valid @RequestBody MenuRequest request) {
        return menuService.crear(request);
    }

    @PutMapping("/{codm}")
    @PreAuthorize(ADMIN)
    MenuListadoResponse actualizar(@PathVariable Integer codm,
                                   @Valid @RequestBody MenuRequest request) {
        return menuService.actualizar(codm, request);
    }

    /** Botones "B" (baja) y "H" (habilitar) de la tabla. */
    @PatchMapping("/{codm}/estado")
    @PreAuthorize(ADMIN)
    MenuListadoResponse cambiarEstado(@PathVariable Integer codm,
                                      @RequestParam boolean activo) {
        return menuService.cambiarEstado(codm, activo);
    }

    @DeleteMapping("/{codm}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(ADMIN)
    void eliminar(@PathVariable Integer codm) {
        menuService.eliminar(codm);
    }
}
