package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.WashServiceRequest;
import mz.uem.carwash.dtos.WashServiceResponse;
import mz.uem.carwash.services.WashServiceService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/carwashes/{carwashId}/services")
public class WashServiceController {

    private final WashServiceService washServiceService;

    public WashServiceController(WashServiceService washServiceService) {
        this.washServiceService = washServiceService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WashServiceResponse create(@PathVariable UUID carwashId,
            @Valid @RequestBody WashServiceRequest request,
            Authentication auth) {
        return washServiceService.create(carwashId, request, auth.getName());
    }

    /** Lista serviços ATIVOS — para clientes */
    @GetMapping
    public List<WashServiceResponse> listActive(@PathVariable UUID carwashId) {
        return washServiceService.listActive(carwashId);
    }

    /** Lista TODOS os serviços — só o dono */
    @GetMapping("/all")
    public List<WashServiceResponse> listAll(@PathVariable UUID carwashId,
            Authentication auth) {
        return washServiceService.listAll(carwashId, auth.getName());
    }

    @PutMapping("/{id}")
    public WashServiceResponse update(@PathVariable UUID carwashId,
            @PathVariable UUID id,
            @Valid @RequestBody WashServiceRequest request,
            Authentication auth) {
        return washServiceService.update(carwashId, id, request, auth.getName());
    }

    @PatchMapping("/{id}/toggle-active")
    public WashServiceResponse toggleActive(@PathVariable UUID carwashId,
            @PathVariable UUID id,
            Authentication auth) {
        return washServiceService.toggleActive(carwashId, id, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID carwashId,
            @PathVariable UUID id,
            Authentication auth) {
        washServiceService.delete(carwashId, id, auth.getName());
    }
}