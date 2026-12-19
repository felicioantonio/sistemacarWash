package mz.uem.carwash.services;

import mz.uem.carwash.dtos.CarWashRequest;
import mz.uem.carwash.dtos.CarWashResponse;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.exceptions.BusinessException;
import mz.uem.carwash.exceptions.ResourceNotFoundException;
import mz.uem.carwash.models.CarWash;
import mz.uem.carwash.models.User;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.CarWashRepository;
import mz.uem.carwash.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class CarWashService {

    private final CarWashRepository carWashRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final AppointmentRepository appointmentRepository;

    public CarWashService(CarWashRepository carWashRepository,
            UserRepository userRepository,
            FileStorageService fileStorageService,
            AppointmentRepository appointmentRepository) {
        this.carWashRepository = carWashRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
        this.appointmentRepository = appointmentRepository;
    }

    /* ============ CREATE ============ */

    @Transactional
    public CarWashResponse create(CarWashRequest request, String ownerEmail) {
        User owner = getOwner(ownerEmail);

        validateHours(request);
        ensureNameIsUniqueForCreate(owner.getId(), request.nome());

        CarWash cw = new CarWash();
        cw.setNome(request.nome());
        cw.setEndereco(request.endereco());
        cw.setDescricao(request.descricao());
        cw.setTelefone(request.telefone());
        cw.setHoraAbertura(request.horaAbertura());
        cw.setHoraFecho(request.horaFecho());
        cw.setDono(owner);
        cw.setAtivo(true);

        CarWash saved = carWashRepository.save(cw);
        return CarWashResponse.from(saved);
    }

    /* ============ LIST (do dono) ============ */

    @Transactional(readOnly = true)
    public PageResponse<CarWashResponse> listMine(String ownerEmail, int page, int size) {
        User owner = getOwner(ownerEmail);

        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.DESC, "dataRegisto"));

        Page<CarWash> resultPage = carWashRepository.findByDonoId(owner.getId(), pageable);
        Page<CarWashResponse> responsePage = resultPage.map(CarWashResponse::from);
        return PageResponse.from(responsePage);
    }

    /* ============ LIST (cliente — só ativos) ============ */

    @Transactional(readOnly = true)
    public PageResponse<CarWashResponse> listActive(String search, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);

        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Direction.ASC, "nome"));

        String safeSearch = (search == null) ? "" : search.trim();

        Page<CarWash> resultPage = carWashRepository.searchActive(safeSearch, pageable);
        Page<CarWashResponse> responsePage = resultPage.map(CarWashResponse::from);
        return PageResponse.from(responsePage);
    }

    /* ============ FIND BY ID ============ */

    @Transactional(readOnly = true)
    public CarWashResponse findById(UUID id) {
        CarWash cw = findByIdOrThrow(id);
        return CarWashResponse.from(cw);
    }

    /* ============ UPDATE ============ */

    @Transactional
    public CarWashResponse update(UUID id, CarWashRequest request, String ownerEmail) {
        CarWash cw = findByIdOrThrow(id);
        User owner = getOwner(ownerEmail);

        ensureOwnership(cw, owner);
        validateHours(request);
        ensureNameIsUniqueForUpdate(cw, owner.getId(), request.nome());

        cw.setNome(request.nome());
        cw.setEndereco(request.endereco());
        cw.setDescricao(request.descricao());
        cw.setTelefone(request.telefone());
        cw.setHoraAbertura(request.horaAbertura());
        cw.setHoraFecho(request.horaFecho());

        CarWash saved = carWashRepository.save(cw);
        return CarWashResponse.from(saved);
    }

    /* ============ TOGGLE ACTIVE ============ */

    @Transactional
    public CarWashResponse toggleActive(UUID id, String ownerEmail) {
        CarWash cw = findByIdOrThrow(id);
        User owner = getOwner(ownerEmail);

        ensureOwnership(cw, owner);

        cw.setAtivo(!cw.isAtivo());
        CarWash saved = carWashRepository.save(cw);
        return CarWashResponse.from(saved);
    }

    /* ============ DELETE ============ */

    @Transactional
    public void delete(UUID id, String ownerEmail) {
        CarWash cw = findByIdOrThrow(id);
        User owner = getOwner(ownerEmail);

        ensureOwnership(cw, owner);

        // Bloquear se há agendamentos futuros ativos
        long agendamentosFuturos = appointmentRepository
                .countActiveFutureByCarwash(id, LocalDateTime.now());
        if (agendamentosFuturos > 0) {
            throw new BusinessException(
                    "Não pode remover um CarWash com agendamentos futuros ativos");
        }

        carWashRepository.delete(cw);
    }

    /* ============ UPLOAD PHOTO ============ */

    @Transactional
    public CarWashResponse uploadPhoto(UUID id, MultipartFile file, String ownerEmail) {
        CarWash cw = findByIdOrThrow(id);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        if (cw.getFotoUrl() != null) {
            fileStorageService.delete(cw.getFotoUrl());
        }

        String fotoUrl = fileStorageService.storeImage(file, "carwashes");
        cw.setFotoUrl(fotoUrl);

        CarWash saved = carWashRepository.save(cw);
        return CarWashResponse.from(saved);
    }

    @Transactional
    public void deletePhoto(UUID id, String ownerEmail) {
        CarWash cw = findByIdOrThrow(id);
        User owner = getOwner(ownerEmail);
        ensureOwnership(cw, owner);

        if (cw.getFotoUrl() != null) {
            fileStorageService.delete(cw.getFotoUrl());
            cw.setFotoUrl(null);
            carWashRepository.save(cw);
        }
    }

    /* ============ HELPERS ============ */

    private CarWash findByIdOrThrow(UUID id) {
        return carWashRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("CarWash não encontrado"));
    }

    private User getOwner(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilizador não encontrado"));
    }

    private void ensureOwnership(CarWash cw, User user) {
        if (!cw.isDono(user)) {
            throw new BusinessException("Só pode gerir os seus próprios CarWashes");
        }
    }

    private void validateHours(CarWashRequest request) {
        if (!request.horaAbertura().isBefore(request.horaFecho())) {
            throw new BusinessException("A hora de abertura deve ser anterior à hora de fecho");
        }
    }

    private void ensureNameIsUniqueForCreate(UUID ownerId, String nome) {
        if (carWashRepository.existsByDonoIdAndNomeIgnoreCase(ownerId, nome)) {
            throw new BusinessException("Já tem um CarWash com esse nome");
        }
    }

    private void ensureNameIsUniqueForUpdate(CarWash cw, UUID ownerId, String nome) {
        carWashRepository.findByDonoIdAndNomeIgnoreCase(ownerId, nome)
                .filter(other -> !other.getId().equals(cw.getId()))
                .ifPresent(other -> {
                    throw new BusinessException("Já tem um CarWash com esse nome");
                });
    }
}