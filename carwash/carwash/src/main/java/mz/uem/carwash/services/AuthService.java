package mz.uem.carwash.services;

import mz.uem.carwash.config.JwtService;
import mz.uem.carwash.dtos.AuthResponse;
import mz.uem.carwash.dtos.LoginRequest;
import mz.uem.carwash.dtos.RegisterRequest;
import mz.uem.carwash.dtos.UserResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.models.User;
import mz.uem.carwash.models.enums.Role;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new BusinessException("Email ou senha inválidos"));

        if (!passwordEncoder.matches(request.senha(), user.getSenha())) {
            throw new BusinessException("Email ou senha inválidos");
        }

        if (!user.isAtivo()) {
            throw new BusinessException("Conta desativada. Contacte o administrador.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, UserResponse.from(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {

        // 1. Bloquear roles que não podem auto-registar
        if (request.role() != Role.CLIENTE && request.role() != Role.PROPRIETARIO) {
            throw new BusinessException("Tipo de conta não permitido para registo público");
        }

        // 2. Email único
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("Email já cadastrado");
        }

        // 3. Criar a entidade
        User user = new User();
        user.setNome(request.nome());
        user.setEmail(request.email());
        user.setSenha(passwordEncoder.encode(request.senha()));
        user.setTelefone(request.telefone());
        user.setRoles(Set.of(request.role()));
        user.setAtivo(true);

        // 4. Guardar na base
        User saved = userRepository.save(user);

        // 5. Gerar token + devolver
        String token = jwtService.generateToken(saved);
        return new AuthResponse(token, UserResponse.from(saved));
    }
}