package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.MenuListadoResponse;
import bo.edu.uajms.biblioteca.dto.MenuRequest;
import bo.edu.uajms.biblioteca.dto.PaginaMenusResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Menu;
import bo.edu.uajms.biblioteca.repository.MenuRepository;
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

/**
 * Reglas de negocio de la pantalla B-16 (Gestion Menus).
 *
 * <p>Igual que los roles, los menus se dan de baja de forma logica para no romper
 * las asignaciones existentes en {@code mepro} (procesos del menu) y
 * {@code rolme} (menus de un rol).</p>
 */
@Service
@RequiredArgsConstructor
public class MenuService {

    /** Menus por pagina: coincide con la tabla de la pantalla B-16. */
    private static final int PAGE_SIZE = 10;

    private final MenuRepository menus;

    /** Devuelve una pagina de menus filtrada por nombre y estado. */
    @Transactional(readOnly = true)
    public PaginaMenusResponse listar(String filtro, String estado, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE, Sort.by("nombreMenu").ascending());
        Page<Menu> page = menus.buscar(Filtros.termino(filtro), Filtros.estado(estado), pageable);

        return new PaginaMenusResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize());
    }

    @Transactional(readOnly = true)
    public MenuListadoResponse obtener(Integer codm) {
        return toResponse(find(codm));
    }

    @Transactional
    public MenuListadoResponse crear(MenuRequest request) {
        String nombre = request.nombre().trim();
        if (menus.existsByNombreMenuIgnoreCase(nombre)) {
            throw new DuplicateResourceException("Ya existe un menú con ese nombre.");
        }

        Menu menu = new Menu();
        menu.setNombreMenu(nombre);
        menu.setEstado(1);
        return toResponse(menus.save(menu));
    }

    @Transactional
    public MenuListadoResponse actualizar(Integer codm, MenuRequest request) {
        Menu menu = find(codm);
        String nombre = request.nombre().trim();
        if (menus.existsByNombreMenuIgnoreCaseAndCodmNot(nombre, codm)) {
            throw new DuplicateResourceException("Ya existe un menú con ese nombre.");
        }

        menu.setNombreMenu(nombre);
        return toResponse(menus.save(menu));
    }

    @Transactional
    public MenuListadoResponse cambiarEstado(Integer codm, boolean activo) {
        Menu menu = find(codm);
        menu.setEstado(activo ? 1 : 0);
        return toResponse(menus.save(menu));
    }

    /** Baja logica usada por el boton "B" de la pantalla. */
    @Transactional
    public void eliminar(Integer codm) {
        Menu menu = find(codm);
        menu.setEstado(0);
        menus.save(menu);
    }

    /** Busca el menu o responde 404. */
    Menu find(Integer codm) {
        return menus.findById(codm)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Menú no encontrado."));
    }

    /** El contador de procesos ayuda a decidir si el menu se puede dar de baja. */
    MenuListadoResponse toResponse(Menu menu) {
        return new MenuListadoResponse(
                menu.getCodm(),
                menu.getNombreMenu(),
                menu.getEstado(),
                menu.getProcesos() == null ? 0 : menu.getProcesos().size());
    }
}
