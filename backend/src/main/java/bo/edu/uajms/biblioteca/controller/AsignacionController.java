package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaUsuariosAsignacionResponse;
import bo.edu.uajms.biblioteca.service.AsignacionService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * API de las pantallas de asignacion:
 * B-17 (procesos a menu), B-18 (menus a rol) y B-19 (roles a usuario).
 *
 * <p>Todo el controlador exige {@code ADMINISTRADOR}. Los {@code PATCH} reciben
 * {@code ?asignado=true|false} y devuelven la lista de IDs que quedaron
 * asignados al padre, de modo que el frontend solo reemplace la columna
 * "SI asignados" con la respuesta.</p>
 */
@RestController
@RequestMapping("/api/asignaciones")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class AsignacionController {

    private final AsignacionService asignacionService;

    // ------------------------------------------------- B-17: procesos de menu

    @GetMapping("/menus/{codm}/procesos")
    List<Integer> procesosDeMenu(@PathVariable Integer codm) {
        return asignacionService.procesosDeMenu(codm);
    }

    @PatchMapping("/menus/{codm}/procesos/{codp}")
    List<Integer> asignarProceso(@PathVariable Integer codm,
                                 @PathVariable Integer codp,
                                 @RequestParam(defaultValue = "true") boolean asignado) {
        return asignacionService.asignarProceso(codm, codp, asignado);
    }

    // ----------------------------------------------------- B-18: menus de rol

    @GetMapping("/roles/{codr}/menus")
    List<Integer> menusDeRol(@PathVariable Integer codr) {
        return asignacionService.menusDeRol(codr);
    }

    @PatchMapping("/roles/{codr}/menus/{codm}")
    List<Integer> asignarMenu(@PathVariable Integer codr,
                              @PathVariable Integer codm,
                              @RequestParam(defaultValue = "true") boolean asignado) {
        return asignacionService.asignarMenu(codr, codm, asignado);
    }

    // ------------------------------------------------ B-19: roles de usuario

    /** Usuarios que se muestran en la columna izquierda (radio) de B-19. */
    @GetMapping("/usuarios")
    PaginaUsuariosAsignacionResponse listarUsuarios(
            @RequestParam(required = false) String filtro,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int pagina) {
        return asignacionService.listarUsuarios(filtro, estado, pagina);
    }

    @GetMapping("/usuarios/{login}/roles")
    List<Integer> rolesDeUsuario(@PathVariable String login) {
        return asignacionService.rolesDeUsuario(login);
    }

    @PatchMapping("/usuarios/{login}/roles/{codr}")
    List<Integer> asignarRolAUsuario(@PathVariable String login,
                                     @PathVariable Integer codr,
                                     @RequestParam(defaultValue = "true") boolean asignado) {
        return asignacionService.asignarRolAUsuario(login, codr, asignado);
    }
}
