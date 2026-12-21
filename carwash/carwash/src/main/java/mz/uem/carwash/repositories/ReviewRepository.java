package mz.uem.carwash.repositories;

import mz.uem.carwash.models.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    /* ============ POR AGENDAMENTO ============ */

    Optional<Review> findByAppointmentId(UUID appointmentId);

    boolean existsByAppointmentId(UUID appointmentId);

    /* ============ POR CARWASH ============ */

    Page<Review> findByCarwashIdOrderByDataCriacaoDesc(UUID carwashId, Pageable pageable);

    /* ============ MÉDIA / ESTATÍSTICAS ============ */

    @Query("SELECT AVG(r.nota) FROM Review r WHERE r.carwash.id = :carwashId")
    Double avgNotaByCarwash(@Param("carwashId") UUID carwashId);

    long countByCarwashId(UUID carwashId);

    /* ============ PARA O DONO ============ */

    @Query(value = """
            SELECT r FROM Review r
            JOIN FETCH r.carwash c
            JOIN FETCH r.cliente
            JOIN FETCH r.appointment
            WHERE c.dono.id = :donoId
            ORDER BY r.dataCriacao DESC
            """, countQuery = """
            SELECT COUNT(r) FROM Review r
            JOIN r.carwash c
            WHERE c.dono.id = :donoId
            """)
    Page<Review> findByCarwashDonoId(@Param("donoId") UUID donoId, Pageable pageable);

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.carwash c
            JOIN FETCH r.cliente
            WHERE r.id = :reviewId
            """)
    Optional<Review> findByIdWithDetails(@Param("reviewId") UUID reviewId);
}