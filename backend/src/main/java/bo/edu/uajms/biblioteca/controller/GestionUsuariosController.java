package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.GestionUsuarioEstadoRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioAccesoRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioPasswordRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioResponse;
import bo.edu.uajms.biblioteca.dto.PaginaGestionUsuariosResponse;
import bo.edu.uajms.biblioteca.service.GestionUsuariosService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * API de administracion de personas y credenciales (pantalla B-4).
 * Todas las rutas estan reservadas a {@code ADMINISTRADOR}.
 */
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
public class GestionUsuariosController {
    private final GestionUsuariosService gestionUsuarios;

    @GetMapping
    PaginaGestionUsuariosResponse listar(@RequestParam(required = false) String filtro,
                                        @RequestParam(defaultValue = "TODOS") String tipoPersonal,
                                        @RequestParam(defaultValue = "ACTIVOS") String estado,
                                        @RequestParam(defaultValue = "0") int pagina) {
        return gestionUsuarios.listar(filtro, tipoPersonal, estado, pagina);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    GestionUsuarioResponse crear(@Valid @RequestBody GestionUsuarioRequest request) {
        return gestionUsuarios.crear(request);
    }

    @PutMapping("/{codper}")
    GestionUsuarioResponse actualizar(@PathVariable Integer codper,
                                      @Valid @RequestBody GestionUsuarioRequest request) {
        return gestionUsuarios.actualizar(codper, request);
    }

    @PatchMapping("/{codper}/estado")
    GestionUsuarioResponse cambiarEstado(@PathVariable Integer codper,
                                         @Valid @RequestBody GestionUsuarioEstadoRequest request) {
        return gestionUsuarios.cambiarEstado(codper, request.activo());
    }

    @PutMapping("/{codper}/acceso")
    GestionUsuarioResponse guardarAcceso(@PathVariable Integer codper,
                                          @Valid @RequestBody GestionUsuarioAccesoRequest request) {
        return gestionUsuarios.guardarAcceso(codper, request);
    }

    @PatchMapping("/{codper}/acceso/password")
    GestionUsuarioResponse actualizarPassword(@PathVariable Integer codper,
                                               @Valid @RequestBody GestionUsuarioPasswordRequest request) {
        return gestionUsuarios.actualizarPassword(codper, request);
    }

    @PutMapping(value = "/{codper}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    GestionUsuarioResponse guardarFoto(@PathVariable Integer codper,
                                       @RequestPart("foto") MultipartFile upload) {
        return gestionUsuarios.guardarFoto(codper, upload);
    }

    @GetMapping(value = "/{codper}/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    ResponseEntity<byte[]> obtenerFoto(@PathVariable Integer codper) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.noStore())
                .body(gestionUsuarios.obtenerFoto(codper));
    }
}
