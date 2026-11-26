package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.EjemplarRequest;
import bo.edu.uajms.biblioteca.dto.EjemplarResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEjemplaresResponse;
import bo.edu.uajms.biblioteca.service.EjemplarService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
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
 * API de ejemplares (pantalla B-11). Al crear se registra el usuario autenticado
 * como responsable y al dar de baja queda como usuario que anula.
 */
@RestController
@RequestMapping("/api/ejemplares")
@RequiredArgsConstructor
public class EjemplarController {
    private static final String ROLES = "hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')";

    private final EjemplarService ejemplarService;

    @GetMapping
    PaginaEjemplaresResponse listar(@RequestParam(required = false) String filtro,
                                    @RequestParam(defaultValue = "TODOS") String estado,
                                    @RequestParam(required = false) Integer codt,
                                    @RequestParam(defaultValue = "0") int pagina) {
        return ejemplarService.listar(filtro, estado, codt, pagina);
    }

    @GetMapping("/{codinv}")
    EjemplarResponse obtener(@PathVariable Integer codinv) {
        return ejemplarService.obtener(codinv);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(ROLES)
    EjemplarResponse crear(@Valid @RequestBody EjemplarRequest request, Authentication authentication) {
        return ejemplarService.crear(request, authentication.getName());
    }

    @PutMapping("/{codinv}")
    @PreAuthorize(ROLES)
    EjemplarResponse actualizar(@PathVariable Integer codinv,
                                @Valid @RequestBody EjemplarRequest request) {
        return ejemplarService.actualizar(codinv, request);
    }

    @PatchMapping("/{codinv}/numero")
    @PreAuthorize(ROLES)
    EjemplarResponse cambiarNumero(@PathVariable Integer codinv,
                                   @RequestParam Integer nuevo) {
        return ejemplarService.cambiarNumero(codinv, nuevo);
    }

    @PatchMapping("/{codinv}/estado")
    @PreAuthorize(ROLES)
    EjemplarResponse cambiarEstado(@PathVariable Integer codinv,
                                   @RequestParam boolean activo,
                                   Authentication authentication) {
        return ejemplarService.cambiarEstado(codinv, activo, authentication.getName());
    }
}
