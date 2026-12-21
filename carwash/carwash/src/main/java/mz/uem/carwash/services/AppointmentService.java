package mz.uem.carwash.services;

import mz.uem.carwash.dtos.AppointmentRequest;
import mz.uem.carwash.dtos.AppointmentResponse;
import mz.uem.carwash.dtos.AvailabilityResponse;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.CarWash;
import mz.uem.carwash.models.Payment;
import mz.uem.carwash.models.User;
import mz.uem.carwash.models.WashService;
import mz.uem.carwash.models.enums.AppointmentStatus;
import mz.uem.carwash.models.enums.PaymentStatus;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.CarWashRepository;
import mz.uem.carwash.repositories.PaymentRepository;
import mz.uem.carwash.repositories.UserRepository;
import mz.uem.carwash.repositories.WashServiceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final CarWashRepository carWashRepository;
    private final WashServiceRepository washServiceRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;

    public AppointmentService(AppointmentRepository appointmentRepository,
            CarWashRepository carWashRepository,
            WashServiceRepository washServiceRepository,
            UserRepository userRepository,
            PaymentRepository paymentRepository) {
        this.appointmentRepository = appointmentRepository;
        this.carWashRepository = carWashRepository;
        this.washServiceRepository = washServiceRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
    }

    /* ============ CREATE ============ */

    @Transactional
    public AppointmentResponse create(AppointmentRequest request, String clientEmail) {
        User client = getClient(clientEmail);
        CarWash cw = getCarWash(request.carwashId());
        WashService servico = getServicoOfCarWash(request.servicoId(), request.carwashId());

        if (!cw.isAtivo()) {
            throw new BusinessException("Este CarWash não está disponível");
        }
        if (!servico.isAtivo()) {
            throw new BusinessException("Este serviço não está disponível");
        }

        LocalDateTime dataHora = request.dataHora();
        LocalDateTime dataHoraFim = dataHora.plusMinutes(servico.getDuracaoMinutos());

        if (dataHora.isBefore(LocalDateTime.now())) {
            throw new BusinessException("A data/hora deve estar no futuro");
        }

        if (!dataHora.toLocalDate().equals(dataHoraFim.toLocalDate())) {
            throw new BusinessException("O serviço não pode atravessar a meia-noite");
        }

        LocalTime horaInicio = dataHora.toLocalTime();
        LocalTime horaFim = dataHoraFim.toLocalTime();

        if (horaInicio.isBefore(cw.getHoraAbertura()) || horaFim.isAfter(cw.getHoraFecho())) {
            throw new BusinessException(
                    "A data/hora está fora do horário de funcionamento (" +
                            cw.getHoraAbertura() + " — " + cw.getHoraFecho() + ")");
        }

        checkNoOverlap(request.carwashId(), dataHora, dataHoraFim);

        Appointment a = new Appointment();
        a.setCliente(client);
        a.setCarwash(cw);
        a.setServico(servico);
        a.setDataHora(dataHora);
        a.setStatus(AppointmentStatus.PENDENTE);
        a.setObservacoes(request.observacoes());

        Appointment saved = appointmentRepository.save(a);
        return AppointmentResponse.from(saved);
    }

    /* ============ AVAILABILITY ============ */

    @Transactional(readOnly = true)
    public AvailabilityResponse checkAvailability(UUID carwashId, UUID servicoId, LocalDate date) {
        CarWash cw = getCarWash(carwashId);
        WashService servico = getServicoOfCarWash(servicoId, carwashId);

        if (!cw.isAtivo()) {
            throw new BusinessException("Este CarWash não está disponível");
        }
        if (!servico.isAtivo()) {
            throw new BusinessException("Este serviço não está disponível");
        }

        if (date.isBefore(LocalDate.now())) {
            throw new BusinessException("Não é possível verificar disponibilidade para datas passadas");
        }

        LocalDateTime dayStart = date.atStartOfDay();
        LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();
        List<Appointment> existing = appointmentRepository.findActiveInRange(carwashId, dayStart, dayEnd);

        List<LocalTime> available = new ArrayList<>();
        LocalTime slot = cw.getHoraAbertura();
        int duracao = servico.getDuracaoMinutos();
        LocalDateTime now = LocalDateTime.now();

        while (!slot.plusMinutes(duracao).isAfter(cw.getHoraFecho())) {
            LocalDateTime slotStart = date.atTime(slot);
            LocalDateTime slotEnd = slotStart.plusMinutes(duracao);

            if (slotStart.isBefore(now)) {
                slot = slot.plusMinutes(30);
                continue;
            }

            final LocalDateTime ss = slotStart;
            final LocalDateTime se = slotEnd;
            boolean overlaps = existing.stream()
                    .anyMatch(e -> ss.isBefore(e.getDataHoraFim()) && e.getDataHora().isBefore(se));

            if (!overlaps) {
                available.add(slot);
            }

            slot = slot.plusMinutes(30);
        }

        return new AvailabilityResponse(
                date,
                cw.getHoraAbertura(),
                cw.getHoraFecho(),
                duracao,
                available);
    }

    /* ============ LIST (cliente) ============ */

    @Transactional(readOnly = true)
    public PageResponse<AppointmentResponse> listMy(String clientEmail, AppointmentStatus status,
            int page, int size) {
        User client = getClient(clientEmail);

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(safePage, safeSize,
                Sort.by(Sort.Direction.DESC, "dataHora"));

        Page<Appointment> result = (status == null)
                ? appointmentRepository.findByClienteIdOrderByDataHoraDesc(client.getId(), pageable)
                : appointmentRepository.findByClienteIdAndStatusOrderByDataHoraDesc(client.getId(), status, pageable);

        return PageResponse.from(result.map(AppointmentResponse::from));
    }

    /* ============ LIST (dono) ============ */

    @Transactional(readOnly = true)
    public PageResponse<AppointmentResponse> listForDono(String donoEmail, UUID carwashId,
            AppointmentStatus status,
            int page, int size) {
        User dono = getUser(donoEmail);

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(safePage, safeSize,
                Sort.by(Sort.Direction.DESC, "dataHora"));

        Page<Appointment> result;

        if (carwashId != null) {
            CarWash cw = getCarWash(carwashId);
            if (!cw.isDono(dono)) {
                throw new BusinessException("Só pode ver agendamentos dos seus próprios CarWashes");
            }
            result = (status == null)
                    ? appointmentRepository.findByCarwashIdOrderByDataHoraDesc(carwashId, pageable)
                    : appointmentRepository.findByCarwashIdAndStatusOrderByDataHoraDesc(carwashId, status, pageable);
        } else {
            result = (status == null)
                    ? appointmentRepository.findByCarwashDonoIdOrderByDataHoraDesc(dono.getId(), pageable)
                    : appointmentRepository.findByCarwashDonoIdAndStatusOrderByDataHoraDesc(dono.getId(), status,
                            pageable);
        }

        return PageResponse.from(result.map(AppointmentResponse::from));
    }

    /* ============ CANCEL (cliente) ============ */

    @Transactional
    public AppointmentResponse cancel(UUID id, String clientEmail) {
        Appointment a = findByIdOrThrow(id);
        User client = getUser(clientEmail);

        if (!a.isCliente(client)) {
            throw new BusinessException("Só pode cancelar os seus próprios agendamentos");
        }

        if (a.getStatus() != AppointmentStatus.PENDENTE
                && a.getStatus() != AppointmentStatus.ACEITE) {
            throw new BusinessException(
                    "Só pode cancelar agendamentos pendentes ou aceites");
        }

        // Se há pagamento PAGO, reembolsar
        paymentRepository.findByAppointmentId(id).ifPresent(payment -> {
            if (payment.getStatus() == PaymentStatus.PAGO) {
                payment.setStatus(PaymentStatus.REEMBOLSADO);
                payment.setDataReembolso(LocalDateTime.now());
                paymentRepository.save(payment);
            }
        });

        a.setStatus(AppointmentStatus.CANCELADO);
        return AppointmentResponse.from(appointmentRepository.save(a));
    }

    /* ============ ACCEPT / REJECT / COMPLETE (dono) ============ */

    @Transactional
    public AppointmentResponse accept(UUID id, String donoEmail) {
        Appointment a = findByIdOrThrow(id);
        User dono = getUser(donoEmail);

        if (!a.isCarwashDono(dono)) {
            throw new BusinessException("Só pode aceitar agendamentos dos seus CarWashes");
        }
        if (a.getStatus() != AppointmentStatus.PENDENTE) {
            throw new BusinessException("Só pode aceitar agendamentos pendentes");
        }

        a.setStatus(AppointmentStatus.ACEITE);
        return AppointmentResponse.from(appointmentRepository.save(a));
    }

    @Transactional
    public AppointmentResponse reject(UUID id, String donoEmail) {
        Appointment a = findByIdOrThrow(id);
        User dono = getUser(donoEmail);

        if (!a.isCarwashDono(dono)) {
            throw new BusinessException("Só pode rejeitar agendamentos dos seus CarWashes");
        }
        if (a.getStatus() != AppointmentStatus.PENDENTE) {
            throw new BusinessException("Só pode rejeitar agendamentos pendentes");
        }

        a.setStatus(AppointmentStatus.REJEITADO);
        return AppointmentResponse.from(appointmentRepository.save(a));
    }

    @Transactional
    public AppointmentResponse complete(UUID id, String donoEmail) {
        Appointment a = findByIdOrThrow(id);
        User dono = getUser(donoEmail);

        if (!a.isCarwashDono(dono)) {
            throw new BusinessException("Só pode concluir agendamentos dos seus CarWashes");
        }
        if (a.getStatus() != AppointmentStatus.ACEITE) {
            throw new BusinessException("Só pode concluir agendamentos aceites");
        }

        a.setStatus(AppointmentStatus.CONCLUIDO);
        return AppointmentResponse.from(appointmentRepository.save(a));
    }

    /* ============ HELPERS ============ */

    private void checkNoOverlap(UUID carwashId, LocalDateTime inicio, LocalDateTime fim) {
        LocalDate day = inicio.toLocalDate();
        LocalDateTime dayStart = day.atStartOfDay();
        LocalDateTime dayEnd = day.plusDays(1).atStartOfDay();

        List<Appointment> sameDay = appointmentRepository.findActiveInRange(carwashId, dayStart, dayEnd);

        for (Appointment e : sameDay) {
            if (inicio.isBefore(e.getDataHoraFim()) && e.getDataHora().isBefore(fim)) {
                throw new BusinessException("Já existe um agendamento neste horário");
            }
        }
    }

    private User getClient(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
    }

    private User getUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
    }

    private CarWash getCarWash(UUID id) {
        return carWashRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("CarWash não encontrado"));
    }

    private WashService getServicoOfCarWash(UUID servicoId, UUID carwashId) {
        return washServiceRepository.findByIdAndCarwashId(servicoId, carwashId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Serviço não encontrado neste CarWash"));
    }

    private Appointment findByIdOrThrow(UUID id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento não encontrado"));
    }
}