package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.PaginaPrestamosResponse;
import bo.edu.uajms.biblioteca.dto.PrestamoRequest;
import bo.edu.uajms.biblioteca.dto.PrestamoResponse;
import bo.edu.uajms.biblioteca.service.PrestamoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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
 * API de prestamos (pantalla B-12, con detalle en B-13).
 * Solo administrador y bibliotecario; el {@code PATCH /{copp}/anular} hace la
 * baja logica del prestamo completo.
 */
@RestController
@RequestMapping("/api/prestamos")
@RequiredArgsConstructor
public class PrestamoController {
    private static final String ROLES = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final PrestamoService prestamoService;

    @GetMapping
    PaginaPrestamosResponse listar(@RequestParam(required = false) String filtro,
                                   @RequestParam(defaultValue = "TODOS") String estado,
                                   @RequestParam(required = false) Integer ci,
                                   @RequestParam(required = false) Integer copp,
                                   @RequestParam(required = false) String desde,
                                   @RequestParam(required = false) String hasta,
                                   @RequestParam(required = false) String devuelto,
                                   @RequestParam(defaultValue = "0") int pagina) {
        return prestamoService.listar(filtro, estado, ci, copp, desde, hasta, devuelto, pagina);
    }

    @GetMapping("/{copp}")
    PrestamoResponse obtener(@PathVariable Integer copp) {
        return prestamoService.obtener(copp);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES)
    PrestamoResponse crear(@Valid @RequestBody PrestamoRequest request) {
        return prestamoService.crear(request);
    }

    @PatchMapping("/{copp}/anular")
    @PreAuthorize(ROLES)
    PrestamoResponse anular(@PathVariable Integer copp) {
        return prestamoService.anular(copp);
    }
}
