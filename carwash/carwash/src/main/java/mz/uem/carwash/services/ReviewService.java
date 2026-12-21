package mz.uem.carwash.services;

import mz.uem.carwash.dtos.CarWashRatingResponse;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.ReviewRequest;
import mz.uem.carwash.dtos.ReviewResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.Review;
import mz.uem.carwash.models.User;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.ReviewRepository;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import mz.uem.carwash.dtos.ReviewReplyRequest;
import mz.uem.carwash.dtos.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;

    public ReviewService(ReviewRepository reviewRepository,
            AppointmentRepository appointmentRepository,
            UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
    }

    /* ============ CREATE (cliente avalia) ============ */

    @Transactional
    public ReviewResponse create(UUID appointmentId, ReviewRequest request, String clientEmail) {
        Appointment a = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento não encontrado"));

        User client = userRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        // 1. Só o cliente do agendamento pode avaliar
        if (!a.isCliente(client)) {
            throw new BusinessException("Só pode avaliar os seus próprios agendamentos");
        }

        // 2. Só agendamentos CONCLUIDOS
        if (!a.isConcluido()) {
            throw new BusinessException(
                    "Só pode avaliar agendamentos concluídos");
        }

        // 3. Uma review por agendamento
        if (reviewRepository.existsByAppointmentId(appointmentId)) {
            throw new BusinessException("Este agendamento já foi avaliado");
        }

        // 4. Criar
        Review r = new Review();
        r.setAppointment(a);
        r.setCarwash(a.getCarwash());
        r.setCliente(client);
        r.setNota(request.nota());
        r.setComentario(request.comentario());

        Review saved = reviewRepository.save(r);
        return ReviewResponse.from(saved);
    }

    /* ============ LIST (por carwash) ============ */

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> listByCarwash(UUID carwashId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<Review> result = reviewRepository
                .findByCarwashIdOrderByDataCriacaoDesc(carwashId, pageable);

        return PageResponse.from(result.map(ReviewResponse::from));
    }

    /* ============ RATING (média + total) ============ */

    @Transactional(readOnly = true)
    public CarWashRatingResponse rating(UUID carwashId) {
        Double media = reviewRepository.avgNotaByCarwash(carwashId);
        long total = reviewRepository.countByCarwashId(carwashId);

        return new CarWashRatingResponse(
                media == null ? 0.0 : media,
                total);
    }

    /* ============ UPDATED: Ver a review do meu agendamento ============ */

    @Transactional(readOnly = true)
    public ReviewResponse findByAppointment(UUID appointmentId) {
        Review r = reviewRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Este agendamento ainda não foi avaliado"));
        return ReviewResponse.from(r);
    }

    /* ============ REPLY (dono responde) ============ */

    @Transactional
    public ReviewResponse reply(UUID reviewId, ReviewReplyRequest request, String donoEmail) {
        Review r = reviewRepository.findByIdWithDetails(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada"));

        User dono = userRepository.findByEmail(donoEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        // 1. Só o dono do carwash pode responder
        if (!r.getCarwash().isDono(dono)) {
            throw new BusinessException("Só pode responder às avaliações dos seus CarWashes");
        }

        // 2. Só uma resposta por review
        if (r.getRespostaDono() != null && !r.getRespostaDono().isBlank()) {
            throw new BusinessException("Esta avaliação já tem uma resposta");
        }

        // 3. Guardar
        r.setRespostaDono(request.resposta());
        r.setDataResposta(LocalDateTime.now());

        Review saved = reviewRepository.save(r);
        return ReviewResponse.from(saved);
    }

    /* ============ LIST (dono) ============ */

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> listForDono(String donoEmail, int page, int size) {
        User dono = userRepository.findByEmail(donoEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));

        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(safePage, safeSize);

        Page<Review> result = reviewRepository.findByCarwashDonoId(dono.getId(), pageable);
        return PageResponse.from(result.map(ReviewResponse::from));
    }
}