package bo.edu.uajms.biblioteca.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

/**
 * Almacena las fotos de perfil en el directorio configurado por
 * {@code app.avatar.directory}. Las imagenes se validan (formato y tamano) y se
 * convierten a JPEG con el nombre {@code {codper}.jpg}; la escritura es atomica
 * para no dejar archivos a medio guardar.
 */
@Service
public class ProfilePhotoStorageService {
    private static final int MAX_IMAGE_SIDE = 4096;
    private static final long MAX_IMAGE_PIXELS = 16_777_216L;
    private static final int MAX_FILENAME_CODE_POINTS = 40;
    private static final Set<String> ALLOWED_FORMATS = Set.of("jpeg", "jpg", "png");

    private final Path directory;

    public ProfilePhotoStorageService(
            @Value("${app.avatar.directory:uploads/fotos}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    public String store(Integer codper, MultipartFile upload) {
        if (upload == null || upload.isEmpty()) {
            throw badRequest("Selecciona una imagen para subir.");
        }

        String originalFilename = originalFilename(upload);
        BufferedImage source = decodeImage(upload);
        BufferedImage jpeg = toJpegImage(source);
        Path temporaryFile = null;

        try {
            Files.createDirectories(directory);
            temporaryFile = Files.createTempFile(directory, codper + "-", ".tmp");
            try (OutputStream output = Files.newOutputStream(temporaryFile)) {
                if (!ImageIO.write(jpeg, "jpg", output)) {
                    throw new IllegalStateException("No hay un codificador JPEG disponible.");
                }
            }

            Path destination = photoPath(codper);
            try {
                Files.move(temporaryFile, destination,
                        StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            } catch (AtomicMoveNotSupportedException exception) {
                Files.move(temporaryFile, destination, StandardCopyOption.REPLACE_EXISTING);
            }
            return originalFilename;
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar la foto.", exception);
        } finally {
            if (temporaryFile != null) {
                try {
                    Files.deleteIfExists(temporaryFile);
                } catch (IOException ignored) {
                    // The temporary file is best-effort cleanup after the atomic move.
                }
            }
        }
    }

    public byte[] read(Integer codper) {
        try {
            return Files.readAllBytes(photoPath(codper));
        } catch (NoSuchFileException exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "No se encontró la foto solicitada.");
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo leer la foto.", exception);
        }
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
        if (filename.codePointCount(0, filename.length()) > MAX_FILENAME_CODE_POINTS) {
            throw badRequest("El nombre original no puede superar los 40 caracteres.");
        }

        String lowerFilename = filename.toLowerCase(Locale.ROOT);
        if (!(lowerFilename.endsWith(".jpg")
                || lowerFilename.endsWith(".jpeg")
                || lowerFilename.endsWith(".png"))) {
            throw badRequest("Solo se aceptan imágenes JPG, JPEG o PNG.");
        }
        return filename;
    }

    private BufferedImage decodeImage(MultipartFile upload) {
        try (InputStream input = upload.getInputStream();
             ImageInputStream imageInput = ImageIO.createImageInputStream(input)) {
            if (imageInput == null) {
                throw badRequest("No se pudo leer la imagen seleccionada.");
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(imageInput);
            if (!readers.hasNext()) {
                throw badRequest("El archivo no contiene una imagen JPG o PNG válida.");
            }

            ImageReader reader = readers.next();
            try {
                reader.setInput(imageInput, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!ALLOWED_FORMATS.contains(format)) {
                    throw badRequest("Solo se aceptan imágenes JPG, JPEG o PNG.");
                }

                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0
                        || width > MAX_IMAGE_SIDE
                        || height > MAX_IMAGE_SIDE
                        || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw badRequest("La imagen supera las dimensiones permitidas.");
                }

                BufferedImage image = reader.read(0);
                if (image == null) {
                    throw badRequest("El archivo no contiene una imagen válida.");
                }
                return image;
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            throw badRequest("No se pudo leer la imagen seleccionada.");
        }
    }

    private BufferedImage toJpegImage(BufferedImage source) {
        BufferedImage jpeg = new BufferedImage(
                source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = jpeg.createGraphics();
        try {
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, jpeg.getWidth(), jpeg.getHeight());
            graphics.drawImage(source, 0, 0, null);
        } finally {
            graphics.dispose();
        }
        return jpeg;
    }

    private Path photoPath(Integer codper) {
        return directory.resolve(codper + ".jpg").normalize();
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
