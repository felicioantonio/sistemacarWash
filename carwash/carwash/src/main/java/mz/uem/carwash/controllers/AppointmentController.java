package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.AppointmentRequest;
import mz.uem.carwash.dtos.AppointmentResponse;
import mz.uem.carwash.dtos.AvailabilityResponse;
import mz.uem.carwash.services.AppointmentService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.models.enums.AppointmentStatus;

import java.time.LocalDate;
import java.util.UUID;

@RestController
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping("/api/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse create(@Valid @RequestBody AppointmentRequest request,
            Authentication auth) {
        return appointmentService.create(request, auth.getName());
    }

    @GetMapping("/api/carwashes/{carwashId}/availability")
    public AvailabilityResponse checkAvailability(
            @PathVariable UUID carwashId,
            @RequestParam UUID servicoId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return appointmentService.checkAvailability(carwashId, servicoId, date);
    }

    /* ============ LIST (cliente) ============ */

    @GetMapping("/api/appointments/my")
    public PageResponse<AppointmentResponse> listMy(
            @RequestParam(required = false) AppointmentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        return appointmentService.listMy(auth.getName(), status, page, size);
    }

    /* ============ LIST (dono) ============ */

    @GetMapping("/api/appointments/manage")
    public PageResponse<AppointmentResponse> listManage(
            @RequestParam(required = false) UUID carwashId,
            @RequestParam(required = false) AppointmentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        return appointmentService.listForDono(auth.getName(), carwashId, status, page, size);
    }

    /* ============ TRANSIÇÕES DE ESTADO ============ */

    @PatchMapping("/api/appointments/{id}/cancel")
    public AppointmentResponse cancel(@PathVariable UUID id, Authentication auth) {
        return appointmentService.cancel(id, auth.getName());
    }

    @PatchMapping("/api/appointments/{id}/accept")
    public AppointmentResponse accept(@PathVariable UUID id, Authentication auth) {
        return appointmentService.accept(id, auth.getName());
    }

    @PatchMapping("/api/appointments/{id}/reject")
    public AppointmentResponse reject(@PathVariable UUID id, Authentication auth) {
        return appointmentService.reject(id, auth.getName());
    }

    @PatchMapping("/api/appointments/{id}/complete")
    public AppointmentResponse complete(@PathVariable UUID id, Authentication auth) {
        return appointmentService.complete(id, auth.getName());
    }
}