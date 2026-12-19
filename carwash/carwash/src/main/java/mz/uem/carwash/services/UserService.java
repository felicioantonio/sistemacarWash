package mz.uem.carwash.services;

import mz.uem.carwash.dtos.ChangePasswordRequest;
import mz.uem.carwash.dtos.UpdateProfileRequest;
import mz.uem.carwash.dtos.UserResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.User;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileStorageService fileStorageService;

    public UserService(UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            FileStorageService fileStorageService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.fileStorageService = fileStorageService;
    }

    /* ============ FIND ============ */

    @Transactional(readOnly = true)
    public UserResponse findByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
        return UserResponse.from(user);
    }

    /* ============ UPDATE PROFILE ============ */

    @Transactional
    public UserResponse updateProfile(String email, UpdateProfileRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        user.setNome(request.nome());
        user.setTelefone(request.telefone());

        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    /* ============ AVATAR ============ */

    @Transactional
    public UserResponse uploadAvatar(String email, MultipartFile file) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        // Apaga o avatar antigo se existir
        if (user.getAvatarUrl() != null) {
            fileStorageService.delete(user.getAvatarUrl());
        }

        String url = fileStorageService.storeImage(file, "avatars");
        user.setAvatarUrl(url);

        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    @Transactional
    public void deleteAvatar(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        if (user.getAvatarUrl() != null) {
            fileStorageService.delete(user.getAvatarUrl());
            user.setAvatarUrl(null);
            userRepository.save(user);
        }
    }

    /* ============ CHANGE PASSWORD ============ */

    @Transactional
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        // 1. Verificar a senha atual
        if (!passwordEncoder.matches(request.senhaAtual(), user.getSenha())) {
            throw new BusinessException("A senha atual está incorreta");
        }

        // 2. Nova senha não pode ser igual à atual
        if (passwordEncoder.matches(request.novaSenha(), user.getSenha())) {
            throw new BusinessException("A nova senha deve ser diferente da atual");
        }

        // 3. Guardar o novo hash
        user.setSenha(passwordEncoder.encode(request.novaSenha()));
        userRepository.save(user);
    }
}