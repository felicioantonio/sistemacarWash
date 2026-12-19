package mz.uem.carwash.services;

import mz.uem.carwash.dtos.CreateUserRequest;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.UpdateUserRequest;
import mz.uem.carwash.dtos.UserResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.User;
import mz.uem.carwash.models.enums.Role;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.CarWashRepository;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppointmentRepository appointmentRepository;
    private final CarWashRepository carWashRepository;

    public AdminService(UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AppointmentRepository appointmentRepository,
            CarWashRepository carWashRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.appointmentRepository = appointmentRepository;
        this.carWashRepository = carWashRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> listUsers(String search, Role role, Boolean ativo,
            int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.DESC, "dataRegisto"));

        // ⚠️ IMPORTANTE: nunca null — passar "" para "sem filtro"
        String safeSearch = (search == null) ? "" : search.trim();

        Page<User> resultPage = userRepository.search(safeSearch, role, ativo, pageable);
        Page<UserResponse> responsePage = resultPage.map(UserResponse::from);
        return PageResponse.from(responsePage);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new BusinessException("Email já cadastrado");
        }

        User user = new User();
        user.setNome(request.nome());
        user.setEmail(request.email());
        user.setSenha(passwordEncoder.encode(request.senha()));
        user.setTelefone(request.telefone());
        user.setRoles(Set.copyOf(request.roles()));
        user.setAtivo(true);

        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    @Transactional
    public UserResponse updateUser(UUID id, UpdateUserRequest request, String currentAdminEmail) {
        User user = findByIdOrThrow(id);
        User currentAdmin = getCurrentAdmin(currentAdminEmail);
        boolean isSelf = currentAdmin.getId().equals(user.getId());

        userRepository.findByEmail(request.email())
                .filter(other -> !other.getId().equals(user.getId()))
                .ifPresent(other -> {
                    throw new BusinessException("Email já cadastrado");
                });

        if (isSelf && !request.roles().contains(Role.ADMIN)) {
            throw new BusinessException("Não pode remover a role ADMIN da sua própria conta");
        }

        user.setNome(request.nome());
        user.setEmail(request.email());
        user.setTelefone(request.telefone());
        user.setRoles(Set.copyOf(request.roles()));

        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    @Transactional
    public UserResponse toggleActive(UUID id, String currentAdminEmail) {
        User user = findByIdOrThrow(id);
        User currentAdmin = getCurrentAdmin(currentAdminEmail);

        if (currentAdmin.getId().equals(user.getId())) {
            throw new BusinessException("Não pode alterar o estado da sua própria conta");
        }

        if (user.isAtivo() && user.hasRole(Role.ADMIN)) {
            long activeAdmins = countActiveAdmins();
            if (activeAdmins <= 1) {
                throw new BusinessException("Não pode desativar o último administrador ativo");
            }
        }

        user.setAtivo(!user.isAtivo());
        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    @Transactional
    public void deleteUser(UUID id, String currentAdminEmail) {
        User user = findByIdOrThrow(id);
        User currentAdmin = getCurrentAdmin(currentAdminEmail);

        if (currentAdmin.getId().equals(user.getId())) {
            throw new BusinessException("Não pode remover a sua própria conta");
        }

        if (user.isAtivo() && user.hasRole(Role.ADMIN)) {
            long activeAdmins = countActiveAdmins();
            if (activeAdmins <= 1) {
                throw new BusinessException("Não pode remover o último administrador ativo");
            }
        }

        if (carWashRepository.existsByDonoId(user.getId())) {
            throw new BusinessException(
                    "NÃ£o Ã© possÃ­vel remover este utilizador porque possui CarWashes registados. Desative a conta em vez disso.");
        }

        if (appointmentRepository.existsByClienteId(user.getId())
                || appointmentRepository.existsByCarwashDonoId(user.getId())) {
            throw new BusinessException(
                    "NÃ£o Ã© possÃ­vel remover este utilizador porque possui agendamentos associados. Desative a conta em vez disso.");
        }

        userRepository.delete(user);
    }

    /* ============ Helpers ============ */

    private User findByIdOrThrow(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
    }

    private User getCurrentAdmin(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new BusinessException("Administrador autenticado não encontrado"));
    }

    private long countActiveAdmins() {
        // ⚠️ search "" em vez de null
        return userRepository.search("", Role.ADMIN, true, PageRequest.of(0, 1))
                .getTotalElements();
    }
}
