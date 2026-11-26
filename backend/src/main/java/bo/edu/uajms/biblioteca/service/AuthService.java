package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.ActiveRoleResponse;
import bo.edu.uajms.biblioteca.dto.LoginRequest;
import bo.edu.uajms.biblioteca.dto.LoginResponse;
import bo.edu.uajms.biblioteca.dto.MenuResponse;
import bo.edu.uajms.biblioteca.dto.ProcessResponse;
import bo.edu.uajms.biblioteca.dto.ProfileResponse;
import bo.edu.uajms.biblioteca.dto.RegisterRequest;
import bo.edu.uajms.biblioteca.dto.RoleResponse;
import bo.edu.uajms.biblioteca.dto.UserContextResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Menu;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Proceso;
import bo.edu.uajms.biblioteca.model.Rol;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.PersonalRepository;
import bo.edu.uajms.biblioteca.repository.RolRepository;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import bo.edu.uajms.biblioteca.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;

/**
 * Autenticacion y contexto del usuario.
 *
 * <p>El login valida usuario y clave con Spring Security y emite un JWT que
 * incluye la version de sesion del usuario. Esa version se incrementa al cambiar
 * la clave, cerrar sesion o dar de baja la cuenta, de modo que los tokens
 * anteriores dejan de ser validos. El contexto devuelve el perfil y los roles.</p>
 */
@Service
@RequiredArgsConstructor
public class AuthService {
    private final AuthenticationManager authenticationManager;
    private final UsuarioRepository usuarios;
    private final PersonalRepository personas;
    private final RolRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final ProfilePhotoStorageService profilePhotos;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String login = normalizeLogin(request.username());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(login, request.password()));
        Usuario usuario = usuarios.findByLoginIgnoreCase(login).orElseThrow();
        return response(usuario, jwtService.generateToken(usuario.getLogin(), usuario.getSessionVersion()));
    }

    @Transactional
    public LoginResponse register(RegisterRequest request) {
        String login = normalizeLogin(request.login());
        if (usuarios.existsByLoginIgnoreCase(login)) {
            throw new DuplicateResourceException("El nombre de usuario ya está registrado");
        }

        Personal personal = new Personal();
        Personal ultimo = personas.findTopByOrderByCodperDesc();
        personal.setCodper(ultimo == null ? 1 : ultimo.getCodper() + 1);
        personal.setNombre(request.nombre().trim());
        personal.setApellidoPaterno(blankToNull(request.apellidoPaterno()));
        personal.setApellidoMaterno(blankToNull(request.apellidoMaterno()));
        personal.setGenero(request.genero().trim().toUpperCase(Locale.ROOT));
        personal.setEstado(1);
        personal.setTipoPersonal(request.tipoPersonal().trim().toUpperCase(Locale.ROOT));
        personal.setFoto(blankToNull(request.foto()));

        Datos datos = new Datos();
        datos.setCi(request.ci());
        datos.setPersona(personal);
        personal.setDatos(datos);
        personal = personas.save(personal);

        Usuario usuario = new Usuario();
        usuario.setLogin(login);
        usuario.setPassword(passwordEncoder.encode(request.password()));
        usuario.setPersonal(personal);
        usuario.setEstado(1);
        Rol defaultRole = roles.findByNombreIgnoreCase("ESTUDIANTE")
                .orElseThrow(() -> new IllegalStateException("Falta crear el rol ESTUDIANTE"));
        usuario.setRoles(new LinkedHashSet<>(List.of(defaultRole)));
        usuario = usuarios.save(usuario);

        return response(usuario, jwtService.generateToken(usuario.getLogin(), usuario.getSessionVersion()));
    }

    @Transactional
    public void logout(String login) {
        usuarios.revokeAllSessions(normalizeLogin(login));
    }

    @Transactional(readOnly = true)
    public UserContextResponse getUserContext(String login) {
        Usuario usuario = usuarios.findByLoginIgnoreCase(normalizeLogin(login)).orElseThrow();
        return userContext(usuario);
    }

    @Transactional
    public ProfileResponse updateProfilePhoto(String login, MultipartFile upload) {
        Usuario usuario = usuarios.findByLoginIgnoreCase(normalizeLogin(login)).orElseThrow();
        Personal personal = usuario.getPersonal();
        String originalFilename = profilePhotos.store(personal.getCodper(), upload);
        personal.setFoto(originalFilename);
        personas.save(personal);
        return profileResponse(personal);
    }

    @Transactional(readOnly = true)
    public byte[] getProfilePhoto(String login) {
        Usuario usuario = usuarios.findByLoginIgnoreCase(normalizeLogin(login)).orElseThrow();
        Personal personal = usuario.getPersonal();
        return profilePhotos.read(personal.getCodper());
    }

    @Transactional(readOnly = true)
    public ActiveRoleResponse activateRole(String login, Integer codr) {
        Rol selected = roles.findAssignedActiveRoleWithMenus(normalizeLogin(login), codr)
                .orElseThrow(() -> new AccessDeniedException("El usuario no tiene asignado ese rol"));

        return new ActiveRoleResponse(toRoleResponse(selected), menusFor(selected));
    }

    private LoginResponse response(Usuario usuario, String token) {
        LocalDateTime authenticatedAt = LocalDateTime.now();
        Personal p = usuario.getPersonal();
        String cedula = p.getDatos() == null || p.getDatos().getCi() == null
                ? null
                : String.valueOf(p.getDatos().getCi());

        
        
        
        return new LoginResponse(
                token, 
                usuario.getLogin(),
                p.getNombreCompleto(),
                cedula,
                authenticatedAt.toLocalDate());
    }

    private UserContextResponse userContext(Usuario usuario) {
        Personal p = usuario.getPersonal();
        List<RoleResponse> assignedRoles = usuario.getRoles().stream()
                .filter(role -> Integer.valueOf(1).equals(role.getEstado()))
                .sorted(Comparator.comparing(Rol::getCodr))
                .map(this::toRoleResponse)
                .toList();

        return new UserContextResponse(
                profileResponse(p),
                assignedRoles);
    }

    private ProfileResponse profileResponse(Personal personal) {
        return new ProfileResponse(personal.getCodper(), personal.getNombre(),
                personal.getApellidoPaterno(), personal.getApellidoMaterno(),
                personal.getNombreCompleto(), personal.getTipoPersonal(), personal.getFoto());
    }


    private RoleResponse toRoleResponse(Rol role) {
        return new RoleResponse(role.getCodr(), role.getNombre());
    }

    private List<MenuResponse> menusFor(Rol role) {
        return role.getMenus().stream()
                .filter(menu -> Integer.valueOf(1).equals(menu.getEstado()))
                .sorted(Comparator.comparing(Menu::getCodm))
                .map(menu -> new MenuResponse(
                        menu.getCodm(),
                        menu.getNombreMenu(),
                        menu.getProcesos().stream()
                                .filter(process -> Integer.valueOf(1).equals(process.getEstado()))
                                .sorted(Comparator.comparing(Proceso::getCodp))
                                .map(process -> new ProcessResponse(
                                        process.getCodp(), process.getNombre(), process.getEnlace()))
                                .toList()))
                .toList();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String normalizeLogin(String login) {
        return login.trim().toLowerCase(Locale.ROOT);
    }
}
