package mz.uem.carwash.repositories;

import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.enums.AppointmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

        boolean existsByClienteId(UUID clienteId);

        boolean existsByCarwashDonoId(UUID donoId);

        /* ============ PARA O CLIENTE ============ */

        Page<Appointment> findByClienteIdOrderByDataHoraDesc(UUID clienteId, Pageable pageable);

        Optional<Appointment> findByIdAndClienteId(UUID id, UUID clienteId);

        Page<Appointment> findByClienteIdAndStatusOrderByDataHoraDesc(
                        UUID clienteId, AppointmentStatus status, Pageable pageable);

        /* ============ PARA O DONO DO CARWASH ============ */

        Page<Appointment> findByCarwashIdOrderByDataHoraDesc(UUID carwashId, Pageable pageable);

        Optional<Appointment> findByIdAndCarwashId(UUID id, UUID carwashId);

        Page<Appointment> findByCarwashIdAndStatusOrderByDataHoraDesc(
                        UUID carwashId, AppointmentStatus status, Pageable pageable);

        Page<Appointment> findByCarwashDonoIdOrderByDataHoraDesc(
                        UUID donoId, Pageable pageable);

        Page<Appointment> findByCarwashDonoIdAndStatusOrderByDataHoraDesc(
                        UUID donoId, AppointmentStatus status, Pageable pageable);

        /* ============ DISPONIBILIDADE ============ */

        @Query("""
                        SELECT a FROM Appointment a
                        WHERE a.carwash.id = :carwashId
                          AND a.status IN ('PENDENTE', 'ACEITE')
                          AND a.dataHora < :fim
                          AND a.dataHora >= :inicio
                        ORDER BY a.dataHora ASC
                        """)
        List<Appointment> findActiveInRange(
                        @Param("carwashId") UUID carwashId,
                        @Param("inicio") LocalDateTime inicio,
                        @Param("fim") LocalDateTime fim);

        @Query("""
                        SELECT COUNT(a) FROM Appointment a
                        WHERE a.carwash.id = :carwashId
                          AND a.status IN ('PENDENTE', 'ACEITE')
                          AND a.dataHora >= :agora
                        """)
        long countActiveFutureByCarwash(@Param("carwashId") UUID carwashId,
                        @Param("agora") LocalDateTime agora);

        @Query("""
                        SELECT COUNT(a) FROM Appointment a
                        WHERE a.servico.id = :servicoId
                          AND a.status IN ('PENDENTE', 'ACEITE')
                          AND a.dataHora >= :agora
                        """)
        long countActiveFutureByServico(@Param("servicoId") UUID servicoId,
            @Param("agora") LocalDateTime agora);
                        
            /* ============ ESTATÍSTICAS / RELATÓRIOS ============ */

long countByStatus(AppointmentStatus status);

@Query("SELECT SUM(a.servico.preco) FROM Appointment a WHERE a.status = :status")
BigDecimal sumRevenueByStatus(@Param("status") AppointmentStatus status);

@Query("""
        SELECT SUM(a.servico.preco) FROM Appointment a
        WHERE a.status = :status
          AND a.dataHora >= :start
        """)
BigDecimal sumRevenueByStatusSince(
        @Param("status") AppointmentStatus status,
        @Param("start") LocalDateTime start
);

@Query("""
    SELECT a FROM Appointment a
    JOIN FETCH a.carwash
    JOIN FETCH a.servico
    WHERE a.status = :status AND a.dataHora >= :since
    """)
List<Appointment> findByStatusSince(
    @Param("status") AppointmentStatus status,
    @Param("since") LocalDateTime since);
}
