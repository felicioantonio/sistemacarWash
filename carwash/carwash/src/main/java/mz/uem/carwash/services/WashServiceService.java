package mz.uem.carwash.services;

import mz.uem.carwash.dtos.WashServiceRequest;
import mz.uem.carwash.dtos.WashServiceResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.CarWash;
import mz.uem.carwash.models.User;
import mz.uem.carwash.models.WashService;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.CarWashRepository;
import mz.uem.carwash.repositories.UserRepository;
import mz.uem.carwash.repositories.WashServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class WashServiceService {

    private final WashServiceRepository washServiceRepository;
    private final CarWashRepository carWashRepository;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;

    public WashServiceService(WashServiceRepository washServiceRepository,
            CarWashRepository carWashRepository,
            UserRepository userRepository,
            AppointmentRepository appointmentRepository) {
        this.washServiceRepository = washServiceRepository;
        this.carWashRepository = carWashRepository;
        this.userRepository = userRepository;
        this.appointmentRepository = appointmentRepository;
    }

    /* ============ CREATE ============ */

    @Transactional
    public WashServiceResponse create(UUID carwashId, WashServiceRequest request, String ownerEmail) {
        CarWash cw = findCarWashOrThrow(carwashId);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);
        ensureNameIsUniqueForCreate(carwashId, request.nome());

        WashService s = new WashService();
        s.setCarwash(cw);
        s.setNome(request.nome());
        s.setDescricao(request.descricao());
        s.setPreco(request.preco());
        s.setDuracaoMinutos(request.duracaoMinutos());
        s.setAtivo(true);

        WashService saved = washServiceRepository.save(s);
        return WashServiceResponse.from(saved);
    }

    /* ============ LIST ============ */

    /** Lista serviços ATIVOS — para clientes verem */
    @Transactional(readOnly = true)
    public List<WashServiceResponse> listActive(UUID carwashId) {
        findCarWashOrThrow(carwashId);

        return washServiceRepository
                .findByCarwashIdAndAtivoTrueOrderByNomeAsc(carwashId)
                .stream()
                .map(WashServiceResponse::from)
                .toList();
    }

    /** Lista TODOS os serviços (inclui inativos) — só o dono */
    @Transactional(readOnly = true)
    public List<WashServiceResponse> listAll(UUID carwashId, String ownerEmail) {
        CarWash cw = findCarWashOrThrow(carwashId);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        return washServiceRepository
                .findByCarwashIdOrderByNomeAsc(carwashId)
                .stream()
                .map(WashServiceResponse::from)
                .toList();
    }

    /* ============ UPDATE ============ */

    @Transactional
    public WashServiceResponse update(UUID carwashId, UUID serviceId,
            WashServiceRequest request, String ownerEmail) {
        CarWash cw = findCarWashOrThrow(carwashId);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        WashService s = findServiceInCarWashOrThrow(serviceId, carwashId);
        ensureNameIsUniqueForUpdate(s, carwashId, request.nome());

        s.setNome(request.nome());
        s.setDescricao(request.descricao());
        s.setPreco(request.preco());
        s.setDuracaoMinutos(request.duracaoMinutos());

        WashService saved = washServiceRepository.save(s);
        return WashServiceResponse.from(saved);
    }

    /* ============ TOGGLE ACTIVE ============ */

    @Transactional
    public WashServiceResponse toggleActive(UUID carwashId, UUID serviceId, String ownerEmail) {
        CarWash cw = findCarWashOrThrow(carwashId);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        WashService s = findServiceInCarWashOrThrow(serviceId, carwashId);

        s.setAtivo(!s.isAtivo());
        WashService saved = washServiceRepository.save(s);
        return WashServiceResponse.from(saved);
    }

    /* ============ DELETE ============ */

    @Transactional
    public void delete(UUID carwashId, UUID serviceId, String ownerEmail) {
        CarWash cw = findCarWashOrThrow(carwashId);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        WashService s = findServiceInCarWashOrThrow(serviceId, carwashId);

        // Bloquear se há agendamentos futuros ativos para este serviço
        long agendamentosFuturos = appointmentRepository
                .countActiveFutureByServico(serviceId, LocalDateTime.now());
        if (agendamentosFuturos > 0) {
            throw new BusinessException(
                    "Não pode remover um serviço com agendamentos futuros ativos");
        }

        washServiceRepository.delete(s);
    }

    /* ============ HELPERS ============ */

    private CarWash findCarWashOrThrow(UUID carwashId) {
        return carWashRepository.findById(carwashId)
                .orElseThrow(() -> new ResourceNotFoundException("CarWash não encontrado"));
    }

    private WashService findServiceInCarWashOrThrow(UUID serviceId, UUID carwashId) {
        return washServiceRepository.findByIdAndCarwashId(serviceId, carwashId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Serviço não encontrado neste CarWash"));
    }

    private User getOwner(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
    }

    private void ensureOwnership(CarWash cw, User user) {
        if (!cw.isDono(user)) {
            throw new BusinessException("Só pode gerir os serviços dos seus próprios CarWashes");
        }
    }

    private void ensureNameIsUniqueForCreate(UUID carwashId, String nome) {
        if (washServiceRepository.existsByCarwashIdAndNomeIgnoreCase(carwashId, nome)) {
            throw new BusinessException("Já existe um serviço com esse nome neste CarWash");
        }
    }

    private void ensureNameIsUniqueForUpdate(WashService current, UUID carwashId, String nome) {
        washServiceRepository.findByCarwashIdAndNomeIgnoreCase(carwashId, nome)
                .filter(other -> !other.getId().equals(current.getId()))
                .ifPresent(other -> {
                    throw new BusinessException("Já existe um serviço com esse nome neste CarWash");
                });
    }
}