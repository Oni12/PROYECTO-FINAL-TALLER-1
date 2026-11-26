package bo.edu.uajms.biblioteca.controller;

import bo.edu.uajms.biblioteca.dto.ActiveRoleRequest;
import bo.edu.uajms.biblioteca.dto.ActiveRoleResponse;
import bo.edu.uajms.biblioteca.dto.LoginRequest;
import bo.edu.uajms.biblioteca.dto.LoginResponse;
import bo.edu.uajms.biblioteca.dto.ProfileResponse;
import bo.edu.uajms.biblioteca.dto.RegisterRequest;
import bo.edu.uajms.biblioteca.dto.UserContextResponse;
import bo.edu.uajms.biblioteca.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.*;

/**
 * Endpoints de sesion: {@code /auth/login}, {@code /auth/perfil}, cambio de foto,
 * seleccion de rol activo y {@code /auth/logout}. No llevan prefijo {@code /api}
 * porque son la puerta de entrada del sistema.
 */
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    LoginResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @GetMapping("/perfil")
    UserContextResponse getCurrentUser(@AuthenticationPrincipal UserDetails user) {
        return authService.getUserContext(user.getUsername());
    }

    @PutMapping(value = "/perfil/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ProfileResponse updateProfilePhoto(@AuthenticationPrincipal UserDetails user,
                                       @RequestPart("foto") MultipartFile upload) {
        return authService.updateProfilePhoto(user.getUsername(), upload);
    }

    @GetMapping(value = "/perfil/foto", produces = MediaType.IMAGE_JPEG_VALUE)
    ResponseEntity<byte[]> getProfilePhoto(@AuthenticationPrincipal UserDetails user) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.noStore())
                .body(authService.getProfilePhoto(user.getUsername()));
    }

    @PostMapping("/active-role")
    ActiveRoleResponse activateRole(@AuthenticationPrincipal UserDetails user,
                                    @Valid @RequestBody ActiveRoleRequest request) {
        return authService.activateRole(user.getUsername(), request.codr());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(@AuthenticationPrincipal UserDetails user) {
        authService.logout(user.getUsername());
    }
}
