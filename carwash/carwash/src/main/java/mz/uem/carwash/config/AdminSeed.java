package mz.uem.carwash.config;

import mz.uem.carwash.models.User;
import mz.uem.carwash.models.enums.Role;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class AdminSeed implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminNome;
    private final String adminEmail;
    private final String adminSenha;

    public AdminSeed(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${smartwash.admin.nome}") String adminNome,
            @Value("${smartwash.admin.email}") String adminEmail,
            @Value("${smartwash.admin.senha}") String adminSenha) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminNome = adminNome;
        this.adminEmail = adminEmail;
        this.adminSenha = adminSenha;
    }

    @Override
    public void run(String... args) {
        if (userRepository.existsByEmail(adminEmail)) {
            System.out.println("ℹ️  Admin já existe: " + adminEmail);
            return;
        }

        User admin = new User();
        admin.setNome(adminNome);
        admin.setEmail(adminEmail);
        admin.setSenha(passwordEncoder.encode(adminSenha));
        admin.setRoles(Set.of(Role.ADMIN));
        admin.setAtivo(true);

        userRepository.save(admin);
        System.out.println("✅ Admin criado: " + adminEmail);
    }
}