package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.DevolucionRequest;
import bo.edu.uajms.biblioteca.dto.DevolucionResponse;
import bo.edu.uajms.biblioteca.dto.PaginaDevolucionesResponse;
import bo.edu.uajms.biblioteca.service.DevolucionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * API de devoluciones (pantallas B-13 y B-14).
 * El usuario autenticado queda como responsable de la devolucion registrada.
 */
@RestController
@RequestMapping("/api/devoluciones")
@RequiredArgsConstructor
public class DevolucionController {
    private static final String ROLES = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final DevolucionService devolucionService;

    @GetMapping
    PaginaDevolucionesResponse listar(@RequestParam(required = false) String filtro,
                                      @RequestParam(required = false) Integer copp,
                                      @RequestParam(required = false) String desde,
                                      @RequestParam(required = false) String hasta,
                                      @RequestParam(defaultValue = "TODOS") String estado,
                                      @RequestParam(defaultValue = "0") int pagina) {
        return devolucionService.listar(filtro, copp, desde, hasta, estado, pagina);
    }

    @GetMapping("/{codd}")
    DevolucionResponse obtener(@PathVariable Integer codd) {
        return devolucionService.obtener(codd);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES)
    DevolucionResponse crear(@Valid @RequestBody DevolucionRequest request,
                             Authentication authentication) {
        return devolucionService.crear(request, authentication.getName());
    }

    @PatchMapping("/{codd}/anular")
    @PreAuthorize(ROLES)
    DevolucionResponse anular(@PathVariable Integer codd) {
        return devolucionService.anular(codd);
    }
}
