package mz.uem.carwash.repositories;

import mz.uem.carwash.models.CarWash;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CarWashRepository extends JpaRepository<CarWash, UUID> {

  Page<CarWash> findByDonoId(UUID donoId, Pageable pageable);

  boolean existsByDonoId(UUID donoId);
    
  long countByAtivo(boolean ativo);

    Optional<CarWash> findByIdAndDonoId(UUID id, UUID donoId);

    boolean existsByDonoIdAndNomeIgnoreCase(UUID donoId, String nome);

    Optional<CarWash> findByDonoIdAndNomeIgnoreCase(UUID donoId, String nome);

    /**
     * Pesquisa CarWashes ATIVOS por nome ou endereço.
     * O parâmetro search é sempre string (nunca null) — "" significa "sem filtro".
     */
    @Query(value = """
            SELECT c FROM CarWash c
            WHERE c.ativo = true
              AND (LOWER(c.nome) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(c.endereco) LIKE LOWER(CONCAT('%', :search, '%')))
            """, countQuery = """
            SELECT COUNT(c) FROM CarWash c
            WHERE c.ativo = true
              AND (LOWER(c.nome) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(c.endereco) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<CarWash> searchActive(@Param("search") String search, Pageable pageable);
}
