package mz.uem.carwash.repositories;

import mz.uem.carwash.models.Payment;
import mz.uem.carwash.models.enums.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    /* ============ POR AGENDAMENTO ============ */

    Optional<Payment> findByAppointmentId(UUID appointmentId);

    boolean existsByAppointmentId(UUID appointmentId);

    /* ============ DO CLIENTE ============ */

    Page<Payment> findByClienteIdOrderByDataPagamentoDesc(UUID clienteId, Pageable pageable);

    Optional<Payment> findByIdAndClienteId(UUID id, UUID clienteId);

    /* ============ ESTATÍSTICAS ============ */

    long countByStatus(PaymentStatus status);

    @Query("SELECT SUM(p.valor) FROM Payment p WHERE p.status = :status")
    BigDecimal sumRevenueByStatus(@Param("status") PaymentStatus status);
}