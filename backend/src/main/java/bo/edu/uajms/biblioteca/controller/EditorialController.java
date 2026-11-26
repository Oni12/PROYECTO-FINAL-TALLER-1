package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.EditorialRequest;
import bo.edu.uajms.biblioteca.dto.EditorialResponse;
import bo.edu.uajms.biblioteca.dto.PaginaEditorialesResponse;
import bo.edu.uajms.biblioteca.service.EditorialService;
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
 * API del catalogo de editoriales (pantalla B-7).
 * Lectura: cualquier usuario autenticado. Escritura: administrador o bibliotecario.
 */
@RestController
@RequestMapping("/api/editoriales")
@RequiredArgsConstructor
public class EditorialController {
    private final EditorialService editoriales;

    @GetMapping
    PaginaEditorialesResponse listar(@RequestParam(required = false) String filtro,
                                    @RequestParam(defaultValue = "TODOS") String estado,
                                    @RequestParam(defaultValue = "0") int pagina) {
        return editoriales.listar(filtro, estado, pagina);
    }

    @GetMapping("/{code}")
    EditorialResponse obtener(@PathVariable Integer code) {
        return editoriales.obtener(code);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    EditorialResponse crear(@Valid @RequestBody EditorialRequest request) {
        return editoriales.crear(request);
    }

    @PutMapping("/{code}")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    EditorialResponse actualizar(@PathVariable Integer code,
                                 @Valid @RequestBody EditorialRequest request) {
        return editoriales.actualizar(code, request);
    }

    @PatchMapping("/{code}/estado")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    EditorialResponse cambiarEstado(@PathVariable Integer code,
                                    @RequestParam boolean activo) {
        return editoriales.cambiarEstado(code, activo);
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMINISTRADOR','BIBLIOTECARIO')")
    void eliminar(@PathVariable Integer code) {
        editoriales.eliminar(code);
    }
}
