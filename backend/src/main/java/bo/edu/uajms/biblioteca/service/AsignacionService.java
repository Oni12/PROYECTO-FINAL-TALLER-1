package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.PaginaUsuariosAsignacionResponse;
import bo.edu.uajms.biblioteca.dto.UsuarioAsignacionResponse;
import bo.edu.uajms.biblioteca.model.Menu;
import bo.edu.uajms.biblioteca.model.Proceso;
import bo.edu.uajms.biblioteca.model.Rol;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.MenuRepository;
import bo.edu.uajms.biblioteca.repository.ProcesoRepository;
import bo.edu.uajms.biblioteca.repository.RolRepository;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Asignaciones de seguridad de las pantallas B-17, B-18 y B-19.
 *
 * <ul>
 *   <li>B-17: procesos que se muestran dentro de un menu ({@code mepro}).</li>
 *   <li>B-18: menus que ve un rol ({@code rolme}).</li>
 *   <li>B-19: roles que tiene un usuario ({@code rolusu}).</li>
 * </ul>
 *
 * <p>Las tres pantallas comparten el mismo comportamiento: consultar los hijos ya
 * asignados a un padre y activar o quitar uno con una casilla. Las operaciones
 * son idempotentes (asignar dos veces no duplica filas y quitar algo que no
 * estaba no falla) y siempre devuelven la lista actualizada de IDs para que la
 * interfaz pueda refrescar la columna "SI asignados".</p>
 */
@Service
@RequiredArgsConstructor
public class AsignacionService {

    /** Usuarios por pagina en la pantalla B-19. */
    private static final int PAGE_SIZE_USUARIOS = 10;

    private final MenuRepository menus;
    private final RolRepository roles;
    private final ProcesoRepository procesos;
    private final UsuarioRepository usuarios;
    private final MenuService menuService;
    private final RolService rolService;

    // ------------------------------------------------- B-17: procesos de menu

    @Transactional(readOnly = true)
    public List<Integer> procesosDeMenu(Integer codm) {
        return menuConProcesos(codm).getProcesos().stream()
                .map(Proceso::getCodp)
                .sorted()
                .toList();
    }

    @Transactional
    public List<Integer> asignarProceso(Integer codm, Integer codp, boolean asignado) {
        Menu menu = menuConProcesos(codm);
        Proceso proceso = procesos.findById(codp)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Proceso no encontrado."));

        // Set semantico: agregar o quitar no requiere comprobar duplicados.
        if (asignado) {
            menu.getProcesos().add(proceso);
        } else {
            menu.getProcesos().remove(proceso);
        }

        menus.save(menu);
        return procesosDeMenu(codm);
    }

    // ----------------------------------------------------- B-18: menus de rol

    @Transactional(readOnly = true)
    public List<Integer> menusDeRol(Integer codr) {
        return rolConMenus(codr).getMenus().stream()
                .map(Menu::getCodm)
                .sorted()
                .toList();
    }

    @Transactional
    public List<Integer> asignarMenu(Integer codr, Integer codm, boolean asignado) {
        Rol rol = rolConMenus(codr);
        Menu menu = menuService.find(codm);

        if (asignado) {
            rol.getMenus().add(menu);
        } else {
            rol.getMenus().remove(menu);
        }

        roles.save(rol);
        return menusDeRol(codr);
    }

    // ------------------------------------------------ B-19: roles de usuario

    /**
     * Lista los usuarios junto a su cantidad de roles. El filtro busca tanto por
     * login como por nombres de la persona, porque el administrador suele
     * recordar el nombre y no el usuario.
     */
    @Transactional(readOnly = true)
    public PaginaUsuariosAsignacionResponse listarUsuarios(
            String filtro, String estado, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE_USUARIOS, Sort.by("login").ascending());
        Page<Usuario> page = usuarios.buscarAsignables(
                Filtros.termino(filtro), Filtros.estado(estado), pageable);

        return new PaginaUsuariosAsignacionResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize());
    }

    @Transactional(readOnly = true)
    public List<Integer> rolesDeUsuario(String login) {
        return usuarioConRoles(login).getRoles().stream()
                .map(Rol::getCodr)
                .sorted()
                .toList();
    }

    @Transactional
    public List<Integer> asignarRolAUsuario(String login, Integer codr, boolean asignado) {
        Usuario usuario = usuarioConRoles(login);
        Rol rol = rolService.find(codr);

        if (asignado) {
            usuario.getRoles().add(rol);
        } else {
            usuario.getRoles().remove(rol);
        }

        usuarios.save(usuario);
        return rolesDeUsuario(login);
    }

    // ------------------------------------------------------------------ utils

    private Menu menuConProcesos(Integer codm) {
        return menus.findWithProcesosByCodm(codm)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Menú no encontrado."));
    }

    private Rol rolConMenus(Integer codr) {
        return roles.findWithMenusByCodr(codr)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Rol no encontrado."));
    }

    private Usuario usuarioConRoles(String login) {
        return usuarios.findWithRolesByLoginIgnoreCase(login)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Usuario no encontrado."));
    }

    /** Nombre visible: el de la persona; si no tiene ficha, el login. */
    private UsuarioAsignacionResponse toResponse(Usuario usuario) {
        String nombre = usuario.getPersonal() == null
                ? usuario.getLogin()
                : usuario.getPersonal().getNombreCompleto();

        return new UsuarioAsignacionResponse(
                usuario.getLogin(),
                nombre,
                usuario.getEstado(),
                usuario.getRoles() == null ? 0 : usuario.getRoles().size());
    }
}
