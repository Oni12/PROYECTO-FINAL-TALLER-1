package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.PaginaRolesResponse;
import bo.edu.uajms.biblioteca.dto.RolRequest;
import bo.edu.uajms.biblioteca.dto.RolResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Rol;
import bo.edu.uajms.biblioteca.repository.RolRepository;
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
 * Reglas de negocio de la pantalla B-15 (Gestion Roles).
 *
 * <p>Los roles nunca se borran fisicamente porque estan referenciados por
 * {@code rolusu} y {@code rolme}. La baja es logica: se cambia {@code estado} a
 * {@code 0} y el registro se puede habilitar de nuevo con {@code estado = 1}.</p>
 */
@Service
@RequiredArgsConstructor
public class RolService {

    /** Roles por pagina: coincide con la tabla de la pantalla B-15. */
    private static final int PAGE_SIZE = 15;

    private final RolRepository roles;

    /** Devuelve una pagina de roles aplicando filtro por nombre y estado. */
    @Transactional(readOnly = true)
    public PaginaRolesResponse listar(String filtro, String estado, int pagina) {
        Filtros.validarPagina(pagina);
        Pageable pageable = PageRequest.of(
                pagina, PAGE_SIZE, Sort.by("nombre").ascending());
        Page<Rol> page = roles.buscar(Filtros.termino(filtro), Filtros.estado(estado), pageable);

        return new PaginaRolesResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.getNumber(),
                page.getSize());
    }

    @Transactional(readOnly = true)
    public RolResponse obtener(Integer codr) {
        return toResponse(find(codr));
    }

    /** Crea un rol activo; el nombre no puede repetirse (comparacion sin mayusculas). */
    @Transactional
    public RolResponse crear(RolRequest request) {
        String nombre = request.nombre().trim();
        if (roles.existsByNombreIgnoreCase(nombre)) {
            throw new DuplicateResourceException("Ya existe un rol con ese nombre.");
        }

        Rol rol = new Rol();
        rol.setNombre(nombre);
        rol.setEstado(1);
        return toResponse(roles.save(rol));
    }

    /** Modifica el nombre sin permitir duplicados contra otros roles. */
    @Transactional
    public RolResponse actualizar(Integer codr, RolRequest request) {
        Rol rol = find(codr);
        String nombre = request.nombre().trim();
        if (roles.existsByNombreIgnoreCaseAndCodrNot(nombre, codr)) {
            throw new DuplicateResourceException("Ya existe un rol con ese nombre.");
        }

        rol.setNombre(nombre);
        return toResponse(roles.save(rol));
    }

    /** Habilita ({@code activo = true}) o da de baja logica un rol. */
    @Transactional
    public RolResponse cambiarEstado(Integer codr, boolean activo) {
        Rol rol = find(codr);
        rol.setEstado(activo ? 1 : 0);
        return toResponse(roles.save(rol));
    }

    /** Baja logica usada por el boton "B" de la pantalla. */
    @Transactional
    public void eliminar(Integer codr) {
        Rol rol = find(codr);
        rol.setEstado(0);
        roles.save(rol);
    }

    /** Busca el rol o responde 404 para que el frontend muestre un mensaje claro. */
    Rol find(Integer codr) {
        return roles.findById(codr)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Rol no encontrado."));
    }

    /**
     * Convierte la entidad en el DTO de la tabla. Los contadores permiten ver en
     * la pantalla cuantos menus y usuarios dependen del rol antes de darlo de baja.
     */
    private RolResponse toResponse(Rol rol) {
        return new RolResponse(
                rol.getCodr(),
                rol.getNombre(),
                rol.getEstado(),
                rol.getMenus() == null ? 0 : rol.getMenus().size(),
                rol.getUsuarios() == null ? 0 : rol.getUsuarios().size());
    }
}
