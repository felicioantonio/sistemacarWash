package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.CarWashRatingResponse;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.ReviewRequest;
import mz.uem.carwash.dtos.ReviewResponse;
import mz.uem.carwash.services.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import mz.uem.carwash.dtos.ReviewReplyRequest;

import java.util.UUID;

@RestController
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    /* ============ CREATE ============ */

    @PostMapping("/api/appointments/{id}/review")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewResponse create(@PathVariable UUID id,
            @Valid @RequestBody ReviewRequest request,
            Authentication auth) {
        return reviewService.create(id, request, auth.getName());
    }

    /* ============ LIST ============ */

    @GetMapping("/api/carwashes/{carwashId}/reviews")
    public PageResponse<ReviewResponse> listByCarwash(
            @PathVariable UUID carwashId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return reviewService.listByCarwash(carwashId, page, size);
    }

    /* ============ RATING ============ */

    @GetMapping("/api/carwashes/{carwashId}/rating")
    public CarWashRatingResponse rating(@PathVariable UUID carwashId) {
        return reviewService.rating(carwashId);
    }

    /* ============ REVIEW DO MEU AGENDAMENTO ============ */

    @GetMapping("/api/appointments/{id}/review")
    public ReviewResponse findByAppointment(@PathVariable UUID id) {
        return reviewService.findByAppointment(id);
    }

    /* ============ REPLY (dono) ============ */

@PatchMapping("/api/reviews/{id}/reply")
public ReviewResponse reply(@PathVariable UUID id,
                              @Valid @RequestBody ReviewReplyRequest request,
                              Authentication auth) {
    return reviewService.reply(id, request, auth.getName());
}

/* ============ LIST (dono) ============ */

@GetMapping("/api/reviews/manage")
public PageResponse<ReviewResponse> listForDono(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        Authentication auth) {
    return reviewService.listForDono(auth.getName(), page, size);
}
}