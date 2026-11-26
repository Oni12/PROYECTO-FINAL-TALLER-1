package bo.edu.uajms.biblioteca.security;

import bo.edu.uajms.biblioteca.model.Rol;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Carga el usuario para Spring Security y convierte sus roles activos en
 * autoridades {@code ROLE_<NOMBRE>}, que es lo que usan los {@code @PreAuthorize}.
 */
@Service
@RequiredArgsConstructor
public class LibraryUserDetailsService implements UserDetailsService {
    private static final Logger log = LoggerFactory.getLogger(LibraryUserDetailsService.class);

    private final UsuarioRepository usuarios;

    @Override
    @Transactional(readOnly = true)
    public LibraryUserDetails loadUserByUsername(String login) throws UsernameNotFoundException {
        Usuario usuario = usuarios.findWithRolesByLoginIgnoreCase(login)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));

        var authorities = usuario.getRoles().stream()
                .filter(role -> Integer.valueOf(1).equals(role.getEstado()))
                .map(this::toAuthority)
                .toList();

        // Un usuario sin roles activos puede autenticarse y ver la interfaz, pero no
        // tendra acceso a los procesos protegidos por rol (el backend responde 403).
        if (authorities.isEmpty()) {
            log.warn("El usuario {} no tiene roles activos; se permite el acceso sin permisos.",
                    usuario.getLogin());
        }

        return new LibraryUserDetails(usuario.getLogin(), usuario.getPassword(), usuario.isEnabled(),
                authorities, usuario.getSessionVersion());
    }

    private SimpleGrantedAuthority toAuthority(Rol role) {
        return new SimpleGrantedAuthority("ROLE_" + role.getNombre().toUpperCase(Locale.ROOT));
    }
}
