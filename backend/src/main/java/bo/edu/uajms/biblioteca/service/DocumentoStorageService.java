package bo.edu.uajms.biblioteca.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Stream;

/**
 * Almacena físicamente los documentos digitales de TEXTOS/TIPOTEX.
 * El nombre del archivo original queda en la columna TIPOTEX.DOCUM y el archivo
 * se guarda en disco con el patrón {codt}-{codtipo}.{extension}.
 */
@Service
public class DocumentoStorageService {
    private static final long MAX_BYTES = 5 * 1024 * 1024L;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "jpg", "jpeg", "png");

    private final Path directory;

    public DocumentoStorageService(
            @Value("${app.documentos.directory:uploads/documentos}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public String store(Integer codt, Integer codtipo, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw badRequest("Selecciona un documento para subir.");
        }
        if (upload.getSize() > MAX_BYTES) {
            throw badRequest("El documento no puede superar los 5 MB.");
        }

        String original = originalFilename(upload);
        String extension = extension(original);

        try {
            Files.createDirectories(directory);
            Path destination = path(codt, codtipo, extension);
            try (InputStream input = upload.getInputStream()) {
                Files.copy(input, destination, StandardCopyOption.REPLACE_EXISTING);
            }
            deleteOtherFormats(codt, codtipo, extension);
            return original;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar el documento.", exception);
        }
    }

    public Path read(Integer codt, Integer codtipo) {
        try (Stream<Path> files = Files.list(directory)) {
            return files
                    .filter(file -> file.getFileName().toString().startsWith(codt + "-" + codtipo + "."))
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "El documento no está disponible."));
        } catch (NoSuchFileException exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "El documento no está disponible.");
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo leer el documento.", exception);
        }
    }

    private void deleteOtherFormats(Integer codt, Integer codtipo, String keepExtension) throws IOException {
        String prefix = codt + "-" + codtipo + ".";
        try (Stream<Path> files = Files.list(directory)) {
            for (Path file : files.filter(f -> f.getFileName().toString().startsWith(prefix)).toList()) {
                if (!file.getFileName().toString().equals(prefix + keepExtension)) {
                    Files.deleteIfExists(file);
                }
            }
        }
    }

    private Path path(Integer codt, Integer codtipo, String extension) {
        return directory.resolve(codt + "-" + codtipo + "." + extension).normalize();
    }

    private String originalFilename(MultipartFile upload) {
        String supplied = upload.getOriginalFilename();
        if (supplied == null || supplied.isBlank()) {
            throw badRequest("El archivo no tiene un nombre válido.");
        }
        String normalized = supplied.replace('\\', '/');
        String filename = normalized.substring(normalized.lastIndexOf('/') + 1);
        if (filename.isBlank() || filename.equals(".") || filename.equals("..")) {
            throw badRequest("El archivo no tiene un nombre válido.");
        }
        if (filename.codePointCount(0, filename.length()) > 200) {
            throw badRequest("El nombre del documento no puede superar los 200 caracteres.");
        }
        extension(filename);
        return filename;
    }

    private String extension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            throw badRequest("El documento debe tener extensión PDF, JPG o PNG.");
        }
        String extension = filename.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw badRequest("Solo se aceptan documentos PDF, JPG o PNG.");
        }
        return extension;
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
