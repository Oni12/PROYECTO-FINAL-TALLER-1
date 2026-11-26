package bo.edu.uajms.biblioteca.config;

import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Menu;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Proceso;
import bo.edu.uajms.biblioteca.model.Rol;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.MenuRepository;
import bo.edu.uajms.biblioteca.repository.PersonalRepository;
import bo.edu.uajms.biblioteca.repository.ProcesoRepository;
import bo.edu.uajms.biblioteca.repository.RolRepository;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

/**
 * Carga inicial opcional de menús/procesos y del usuario administrador.
 * Se activa con {@code app.seed.enabled=true}; en producción queda apagado y
 * los datos se cargan con los scripts de {@code database/}.
 */
@Configuration
@RequiredArgsConstructor
public class DataInitializer {
    private static final List<MenuSeed> MENU_STRUCTURE = List.of(
            new MenuSeed("Gestión de Seguridad", List.of(
                    new ProcessSeed("Gestión Usuarios", "/gestionUsuarios"),
                    new ProcessSeed("Gestión Roles", "/roles"),
                    new ProcessSeed("Gestión Menús", "/menus"),
                    new ProcessSeed("Asignar Procesos a Menú", "/asignar-procesos"),
                    new ProcessSeed("Asignar Menús a Rol", "/asignar-menus"),
                    new ProcessSeed("Asignar Roles a Usuario", "/asignar-roles"))),
            new MenuSeed("Gestión de Inventario", List.of(
                    new ProcessSeed("Gestión Áreas", "/areas"),
                    new ProcessSeed("Gestión Editoriales", "/editoriales"),
                    new ProcessSeed("Gestión Tipos de Material", "/tipos"),
                    new ProcessSeed("Gestión Autores", "/autores"),
                    new ProcessSeed("Gestión Textos", "/textos"),
                    new ProcessSeed("Gestión Ejemplares", "/ejemplares"))),
            new MenuSeed("Gestión de Préstamos", List.of(
                    new ProcessSeed("Gestión Préstamos", "/prestamos"),
                    new ProcessSeed("Gestión Devoluciones", "/devoluciones"),
                    new ProcessSeed("Anular Devoluciones", "/anular-devoluciones"))),
            new MenuSeed("Búsquedas y Consultas", List.of(
                    new ProcessSeed("Buscar Ejemplares Digitales", "/busquedas"))));

    @Bean
    CommandLineRunner seedData(UsuarioRepository usuarios,
                               PersonalRepository personas,
                               RolRepository roles,
                               MenuRepository menus,
                               ProcesoRepository procesos,
                               PasswordEncoder passwordEncoder,
                               @Value("${app.seed.enabled}") boolean enabled,
                               @Value("${app.seed.admin-login}") String adminLogin,
                               @Value("${app.seed.admin-password}") String adminPassword) {
        return args -> {
            if (!enabled) return;

            Rol adminRole = ensureRole(roles, "ADMINISTRADOR");
            Rol librarianRole = ensureRole(roles, "BIBLIOTECARIO");
            Rol studentRole = ensureRole(roles, "ESTUDIANTE");

            if (usuarios.existsByLoginIgnoreCase(adminLogin)) {
                Usuario existingAdmin = usuarios.findWithRolesByLoginIgnoreCase(adminLogin)
                        .orElseThrow(() -> new IllegalStateException("No se pudo cargar el usuario administrador"));
                existingAdmin.getRoles().addAll(List.of(adminRole, librarianRole, studentRole));
                usuarios.save(existingAdmin);
                return;
            }

            replaceMenuCatalog(roles, menus, procesos);
            List<Menu> menuCatalog = seedMenuCatalog(menus, procesos);
            adminRole.setMenus(new LinkedHashSet<>(menuCatalog));
            librarianRole.setMenus(new LinkedHashSet<>(menuCatalog.subList(1, 4)));
            studentRole.setMenus(new LinkedHashSet<>(List.of(menuCatalog.get(3))));
            roles.saveAll(List.of(adminRole, librarianRole, studentRole));

            Personal personal = new Personal();
            Personal ultimo = personas.findTopByOrderByCodperDesc();
            personal.setCodper(ultimo == null ? 1 : ultimo.getCodper() + 1);
            personal.setNombre("Jonatan");
            personal.setApellidoPaterno("Mejía");
            personal.setGenero("M");
            personal.setEstado(1);
            personal.setTipoPersonal("A");

            Datos datos = new Datos();
            datos.setCi(1000001);
            datos.setPersona(personal);
            personal.setDatos(datos);
            personal = personas.save(personal);

            Usuario usuario = new Usuario();
            usuario.setLogin(adminLogin);
            usuario.setPassword(passwordEncoder.encode(adminPassword));
            usuario.setEstado(1);
            usuario.setPersonal(personal);
            usuario.setRoles(new LinkedHashSet<>(List.of(adminRole, librarianRole, studentRole)));
            usuarios.save(usuario);
        };
    }

    private void replaceMenuCatalog(RolRepository roles,
                                    MenuRepository menus,
                                    ProcesoRepository procesos) {
        List<Rol> existingRoles = roles.findAll();
        for (Rol role : existingRoles) {
            role.setMenus(new LinkedHashSet<>());
        }
        roles.saveAll(existingRoles);

        List<Menu> existingMenus = menus.findAll();
        for (Menu menu : existingMenus) {
            menu.setProcesos(new LinkedHashSet<>());
        }
        menus.saveAll(existingMenus);

        procesos.deleteAll();
        menus.deleteAll();
    }

    private List<Menu> seedMenuCatalog(MenuRepository menus, ProcesoRepository procesos) {
        List<Menu> catalog = new ArrayList<>();
        for (MenuSeed menuSeed : MENU_STRUCTURE) {
            Menu menu = new Menu();
            menu.setNombreMenu(menuSeed.name());
            menu.setEstado(1);

            LinkedHashSet<Proceso> menuProcesses = new LinkedHashSet<>();
            for (ProcessSeed processSeed : menuSeed.processes()) {
                Proceso process = new Proceso();
                process.setNombre(processSeed.name());
                process.setEnlace(processSeed.link());
                process.setEstado(1);
                menuProcesses.add(procesos.save(process));
            }
            menu.setProcesos(menuProcesses);
            catalog.add(menus.save(menu));
        }
        return catalog;
    }

    private Rol ensureRole(RolRepository roles, String nombre) {
        return roles.findByNombreIgnoreCase(nombre).orElseGet(() -> {
            Rol role = new Rol();
            role.setNombre(nombre);
            role.setEstado(1);
            return roles.save(role);
        });
    }

    private record ProcessSeed(String name, String link) {}

    private record MenuSeed(String name, List<ProcessSeed> processes) {}
}
