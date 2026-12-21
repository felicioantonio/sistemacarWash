package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.PaymentRequest;
import mz.uem.carwash.dtos.PaymentResponse;
import mz.uem.carwash.services.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /* ============ PAY ============ */

    @PostMapping("/api/appointments/{id}/pay")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse pay(@PathVariable UUID id,
            @Valid @RequestBody PaymentRequest request,
            Authentication auth) {
        return paymentService.pay(id, request, auth.getName());
    }

    /* ============ LIST (cliente) ============ */

    @GetMapping("/api/payments/my")
    public PageResponse<PaymentResponse> listMy(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        return paymentService.listMy(auth.getName(), page, size);
    }

    /* ============ FIND BY ID ============ */

    @GetMapping("/api/payments/{id}")
    public PaymentResponse findById(@PathVariable UUID id, Authentication auth) {
        return paymentService.findById(id, auth.getName());
    }
}