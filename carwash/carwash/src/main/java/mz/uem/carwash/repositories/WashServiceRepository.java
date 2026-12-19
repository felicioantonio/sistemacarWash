package mz.uem.carwash.repositories;

import mz.uem.carwash.models.WashService;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WashServiceRepository extends JpaRepository<WashService, UUID> {

    List<WashService> findByCarwashIdOrderByNomeAsc(UUID carwashId);

    List<WashService> findByCarwashIdAndAtivoTrueOrderByNomeAsc(UUID carwashId);

    Optional<WashService> findByIdAndCarwashId(UUID id, UUID carwashId);

    boolean existsByCarwashIdAndNomeIgnoreCase(UUID carwashId, String nome);

    Optional<WashService> findByCarwashIdAndNomeIgnoreCase(UUID carwashId, String nome);
}