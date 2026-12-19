package mz.uem.carwash.services;

import mz.uem.carwash.exceptions.BusinessException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path rootLocation;

    private static final List<String> ALLOWED_TYPES = List.of(
            "image/jpeg",
            "image/png",
            "image/webp");

    private static final long MAX_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB

    public FileStorageService(@Value("${smartwash.upload.dir:uploads}") String uploadDir) {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Não foi possível criar o diretório de uploads", e);
        }
    }

    /**
     * Guarda uma imagem e devolve a URL relativa (ex.:
     * "/uploads/carwashes/abc.jpg").
     */
    public String storeImage(MultipartFile file, String subfolder) {
        validateImage(file);

        String ext = getSafeExtension(file.getOriginalFilename());
        String filename = UUID.randomUUID() + "." + ext;

        try {
            Path targetDir = rootLocation.resolve(subfolder).normalize();
            Files.createDirectories(targetDir);

            Path target = targetDir.resolve(filename).normalize();
            // Garante que o ficheiro fica dentro do rootLocation (path traversal
            // protection)
            if (!target.startsWith(rootLocation)) {
                throw new BusinessException("Caminho inválido");
            }

            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return "/uploads/" + subfolder + "/" + filename;
        } catch (IOException e) {
            throw new BusinessException("Erro ao guardar a imagem");
        }
    }

    /**
     * Apaga um ficheiro a partir da URL relativa ("/uploads/...").
     * Ignora silenciosamente se não existir.
     */
    public void delete(String relativeUrl) {
        if (relativeUrl == null || !relativeUrl.startsWith("/uploads/")) {
            return;
        }
        String relativePath = relativeUrl.substring("/uploads/".length());
        try {
            Path file = rootLocation.resolve(relativePath).normalize();
            if (!file.startsWith(rootLocation)) {
                return;
            }
            Files.deleteIfExists(file);
        } catch (IOException e) {
            // Não propaga — o ficheiro pode já não existir
        }
    }

    /* ============ VALIDAÇÕES ============ */

    private void validateImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Ficheiro vazio ou em falta");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new BusinessException("Imagem demasiado grande (máx 5 MB)");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new BusinessException("Tipo de imagem não suportado (use JPEG, PNG ou WebP)");
        }
    }

    private String getSafeExtension(String originalFilename) {
        if (originalFilename == null || !originalFilename.contains(".")) {
            return "jpg";
        }
        String ext = originalFilename.substring(originalFilename.lastIndexOf(".") + 1).toLowerCase();
        return switch (ext) {
            case "jpeg", "jpg" -> "jpg";
            case "png" -> "png";
            case "webp" -> "webp";
            default -> throw new BusinessException("Extensão não suportada (use .jpg, .jpeg, .png ou .webp)");
        };
    }
}