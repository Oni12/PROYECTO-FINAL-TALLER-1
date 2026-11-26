package bo.edu.uajms.biblioteca.service;

import bo.edu.uajms.biblioteca.dto.GestionUsuarioRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioResponse;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioAccesoRequest;
import bo.edu.uajms.biblioteca.dto.GestionUsuarioPasswordRequest;
import bo.edu.uajms.biblioteca.dto.PaginaGestionUsuariosResponse;
import bo.edu.uajms.biblioteca.exception.DuplicateResourceException;
import bo.edu.uajms.biblioteca.model.Datos;
import bo.edu.uajms.biblioteca.model.Personal;
import bo.edu.uajms.biblioteca.model.Usuario;
import bo.edu.uajms.biblioteca.repository.DatosRepository;
import bo.edu.uajms.biblioteca.repository.PersonalRepository;
import bo.edu.uajms.biblioteca.repository.UsuarioRepository;
import bo.edu.uajms.biblioteca.util.Filtros;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

/**
 * Administracion de personas y sus credenciales (pantalla B-4).
 *
 * <p>Una persona ({@code personas}) puede tener una cedula ({@code datos}) y un
 * usuario ({@code usuarios}). El acceso es opcional: una persona sin usuario no
 * puede iniciar sesion, pero sigue existiendo en el catalogo. Dar de baja a la
 * persona tambien deshabilita su usuario y revoca las sesiones activas.</p>
 */
@Service
@RequiredArgsConstructor
public class GestionUsuariosService {

    /** Personas por pagina (pantalla B-4). */
    private static final int PAGE_SIZE = 15;

    private final PersonalRepository personas;
    private final DatosRepository datosRepository;
    private final UsuarioRepository usuarios;
    private final ProfilePhotoStorageService profilePhotos;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public PaginaGestionUsuariosResponse listar(String filtro, String tipo, String estado, int pagina) {
        Filtros.validarPagina(pagina);
        String normalizedType = normalizeType(tipo);
        Pageable pageable = PageRequest.of(pagina, PAGE_SIZE,
                Sort.by("apellidoPaterno").ascending()
                        .and(Sort.by("apellidoMaterno").ascending())
                        .and(Sort.by("nombre").ascending()));

        Page<Personal> page = personas.buscarAdministracion(
                Filtros.termino(filtro), normalizedType, Filtros.estado(estado), pageable);

        return new PaginaGestionUsuariosResponse(
                page.getContent().stream().map(this::toResponse).toList(),
                page.getTotalElements(), page.getTotalPages(), page.getNumber(), page.getSize());
    }

    /**
     * Alta de persona con cedula. {@code codper} no es una columna identity, por
     * eso se calcula el siguiente numero; {@code synchronized} evita que dos altas
     * simultaneas obtengan el mismo valor.
     */
    @Transactional
    public synchronized GestionUsuarioResponse crear(GestionUsuarioRequest request) {
        if (datosRepository.existsById(request.ci())) {
            throw new DuplicateResourceException("Ya existe una persona con esa cédula.");
        }

        Personal latest = personas.findTopByOrderByCodperDesc();
        Personal persona = new Personal();
        persona.setCodper(latest == null ? 1 : latest.getCodper() + 1);
        setFields(persona, request);
        persona.setEstado(1);

        Datos datos = new Datos();
        datos.setCi(request.ci());
        datos.setPersona(persona);
        persona.setDatos(datos);

        return toResponse(personas.save(persona));
    }

    @Transactional
    public GestionUsuarioResponse actualizar(Integer codper, GestionUsuarioRequest request) {
        Personal persona = findPersonal(codper);
        if (datosRepository.existsByCiAndPersona_CodperNot(request.ci(), codper)) {
            throw new DuplicateResourceException("Esa cédula ya está asignada a otra persona.");
        }

        Datos existingData = persona.getDatos();
        boolean ciChanged = existingData != null && !request.ci().equals(existingData.getCi());
        if (existingData == null) {
            Datos replacement = new Datos();
            replacement.setCi(request.ci());
            replacement.setPersona(persona);
            persona.setDatos(replacement);
        }

        setFields(persona, request);
        personas.saveAndFlush(persona);

        if (ciChanged) {
            datosRepository.updateCi(request.ci(), codper);
        }

        return toResponse(personas.findById(codper).orElseThrow());
    }

    @Transactional
    public GestionUsuarioResponse cambiarEstado(Integer codper, boolean active) {
        Personal persona = findPersonal(codper);
        int state = active ? 1 : 0;
        persona.setEstado(state);

        Usuario usuario = persona.getUsuario();
        if (usuario != null && !Integer.valueOf(state).equals(usuario.getEstado())) {
            usuario.setEstado(state);
            usuarios.saveAndFlush(usuario);
            if (!active) {
                // Invalida los JWT emitidos antes de la baja.
                usuarios.revokeAllSessions(usuario.getLogin());
            }
        }

        return toResponse(personas.save(persona));
    }

    @Transactional
    public GestionUsuarioResponse guardarAcceso(Integer codper, GestionUsuarioAccesoRequest request) {
        Personal persona = findPersonal(codper);
        String login = normalizeLogin(request.login());
        Usuario usuario = persona.getUsuario();

        if (usuario == null) {
            if (usuarios.existsByLoginIgnoreCase(login)) {
                throw new DuplicateResourceException("El nombre de usuario ya está registrado.");
            }

            usuario = new Usuario();
            usuario.setLogin(login);
            usuario.setPassword(passwordEncoder.encode(request.password()));
            usuario.setEstado(persona.getEstado());
            usuario.setPersonal(persona);
            Usuario usuarioGuardado = usuarios.save(usuario);
            persona.setUsuario(usuarioGuardado);
            return toResponse(persona);
        }

        String currentLogin = usuario.getLogin();
        if (!currentLogin.equalsIgnoreCase(login) && usuarios.existsByLoginIgnoreCase(login)) {
            throw new DuplicateResourceException("El nombre de usuario ya está registrado.");
        }

        int updated = usuarios.updateCredentials(currentLogin, login, passwordEncoder.encode(request.password()));
        if (updated != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Los datos de acceso cambiaron. Vuelve a cargar la persona e intenta otra vez.");
        }
        return toResponse(findPersonal(codper));
    }

    /** Cambia la clave y sube la version de sesion para invalidar los JWT previos. */
    @Transactional
    public GestionUsuarioResponse actualizarPassword(Integer codper, GestionUsuarioPasswordRequest request) {
        Personal persona = findPersonal(codper);
        Usuario usuario = persona.getUsuario();
        if (usuario == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La persona aún no tiene datos de acceso.");
        }

        usuario.setPassword(passwordEncoder.encode(request.password()));
        usuario.setSessionVersion(usuario.getSessionVersion() == null ? 1 : usuario.getSessionVersion() + 1);
        usuarios.saveAndFlush(usuario);
        return toResponse(persona);
    }

    @Transactional
    public GestionUsuarioResponse guardarFoto(Integer codper, MultipartFile upload) {
        Personal persona = findPersonal(codper);
        persona.setFoto(profilePhotos.store(codper, upload));
        return toResponse(personas.save(persona));
    }

    @Transactional(readOnly = true)
    public byte[] obtenerFoto(Integer codper) {
        findPersonal(codper);
        return profilePhotos.read(codper);
    }

    private Personal findPersonal(Integer codper) {
        return personas.findById(codper)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Persona no encontrada."));
    }

    private void setFields(Personal persona, GestionUsuarioRequest request) {
        persona.setNombre(request.nombre().trim());
        persona.setApellidoPaterno(blankToNull(request.apellidoPaterno()));
        persona.setApellidoMaterno(blankToNull(request.apellidoMaterno()));
        persona.setGenero(request.genero().trim().toUpperCase(Locale.ROOT));
        persona.setTipoPersonal(request.tipoPersonal().trim().toUpperCase(Locale.ROOT));
        persona.getTelefonos().clear();
        if (request.telefonos() != null) {
            request.telefonos().stream()
                    .filter(numero -> numero != null && !numero.isBlank())
                    .map(String::trim)
                    .forEach(persona.getTelefonos()::add);
        }
    }

    private String normalizeType(String type) {
        if (type == null || type.isBlank() || type.equalsIgnoreCase("TODOS")) return null;
        String normalized = type.trim().toUpperCase(Locale.ROOT);
        if (!normalized.equals("A") && !normalized.equals("P")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo de personal no válido.");
        }
        return normalized;
    }

    private GestionUsuarioResponse toResponse(Personal persona) {
        Datos datos = persona.getDatos();
        Usuario usuario = persona.getUsuario();
        boolean hasAccess = Integer.valueOf(1).equals(persona.getEstado())
                && usuario != null && usuario.isEnabled();
        return new GestionUsuarioResponse(
                persona.getCodper(), persona.getNombre(), persona.getApellidoPaterno(),
                persona.getApellidoMaterno(), persona.getNombreCompleto(),
                datos == null ? null : datos.getCi(), persona.getGenero(), persona.getTipoPersonal(),
                persona.getEstado(), persona.getFoto(), usuario == null ? null : usuario.getLogin(), hasAccess,
                persona.getTelefonos().stream().sorted().toList());
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String normalizeLogin(String login) {
        return login.trim().toLowerCase(Locale.ROOT);
    }
}
