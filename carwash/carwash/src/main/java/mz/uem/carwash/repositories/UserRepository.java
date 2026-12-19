package mz.uem.carwash.repositories;

import mz.uem.carwash.models.User;
import mz.uem.carwash.models.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;
import java.util.List;

public interface UserRepository extends JpaRepository<User, UUID> {

        Optional<User> findByEmail(String email);

        boolean existsByEmail(String email);

        @Query(value = """
                        SELECT DISTINCT u FROM User u LEFT JOIN u.roles r
                        WHERE (LOWER(u.nome) LIKE LOWER(CONCAT('%', :search, '%'))
                               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
                          AND (:role IS NULL OR r = :role)
                          AND (:ativo IS NULL OR u.ativo = :ativo)
                        """, countQuery = """
                        SELECT COUNT(DISTINCT u) FROM User u LEFT JOIN u.roles r
                        WHERE (LOWER(u.nome) LIKE LOWER(CONCAT('%', :search, '%'))
                               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
                          AND (:role IS NULL OR r = :role)
                          AND (:ativo IS NULL OR u.ativo = :ativo)
                        """)
        Page<User> search(
                        @Param("search") String search,
                        @Param("role") Role role,
                        @Param("ativo") Boolean ativo,
            Pageable pageable);

                        @Query("SELECT r, COUNT(u) FROM User u JOIN u.roles r GROUP BY r")
        List<Object[]> countGroupedByRole();
}