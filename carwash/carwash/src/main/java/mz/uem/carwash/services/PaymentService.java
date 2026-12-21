package mz.uem.carwash.services;

import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.PaymentRequest;
import mz.uem.carwash.dtos.PaymentResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.Payment;
import mz.uem.carwash.models.User;
import mz.uem.carwash.models.enums.AppointmentStatus;
import mz.uem.carwash.models.enums.PaymentMethod;
import mz.uem.carwash.models.enums.PaymentStatus;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.PaymentRepository;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;

    public PaymentService(PaymentRepository paymentRepository,
            AppointmentRepository appointmentRepository,
            UserRepository userRepository) {
        this.paymentRepository = paymentRepository;
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
    }

    /* ============ PAY ============ */

    @Transactional
    public PaymentResponse pay(UUID appointmentId, PaymentRequest request, String clientEmail) {
        Appointment a = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento não encontrado"));

        User client = userRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        // 1. Só o cliente do agendamento pode pagar
        if (!a.isCliente(client)) {
            throw new BusinessException("Só pode pagar os seus próprios agendamentos");
        }

        // 2. Só ACEITE ou CONCLUIDO
        if (a.getStatus() != AppointmentStatus.ACEITE
                && a.getStatus() != AppointmentStatus.CONCLUIDO) {
            throw new BusinessException(
                    "Só pode pagar agendamentos aceites ou concluídos");
        }

        // 3. Um pagamento por agendamento
        if (paymentRepository.existsByAppointmentId(appointmentId)) {
            throw new BusinessException("Este agendamento já foi pago");
        }

        // 4. Criar o pagamento (simulado)
        Payment p = new Payment();
        p.setAppointment(a);
        p.setCliente(client);
        p.setValor(a.getServico().getPreco());
        p.setMetodo(request.metodo() != null ? request.metodo() : PaymentMethod.SIMULADO);
        p.setStatus(PaymentStatus.PAGO);
        p.setReferencia(generateReference());
        p.setDataPagamento(LocalDateTime.now());
        p.setDataCriacao(LocalDateTime.now());

        Payment saved = paymentRepository.save(p);
        return PaymentResponse.from(saved);
    }

    /* ============ LIST (cliente) ============ */

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> listMy(String clientEmail, int page, int size) {
        User client = userRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<Payment> result = paymentRepository
                .findByClienteIdOrderByDataPagamentoDesc(client.getId(), pageable);

        return PageResponse.from(result.map(PaymentResponse::from));
    }

    /* ============ FIND BY ID ============ */

    @Transactional(readOnly = true)
    public PaymentResponse findById(UUID id, String clientEmail) {
        User client = userRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        Payment p = paymentRepository.findByIdAndClienteId(id, client.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Pagamento não encontrado"));

        return PaymentResponse.from(p);
    }

    /* ============ HELPERS ============ */

    private String generateReference() {
        return "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }
}