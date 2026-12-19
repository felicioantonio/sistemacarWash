package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.AdminOverviewResponse;
import mz.uem.carwash.dtos.CreateUserRequest;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.dtos.UpdateUserRequest;
import mz.uem.carwash.dtos.UserResponse;
import mz.uem.carwash.models.enums.Role;
import mz.uem.carwash.services.AdminReportService;
import mz.uem.carwash.services.AdminService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import mz.uem.carwash.dtos.RevenueByMonthResponse;
import mz.uem.carwash.dtos.TopCarwashesResponse;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AdminReportService adminReportService;

    public AdminController(AdminService adminService,
            AdminReportService adminReportService) {
        this.adminService = adminService;
        this.adminReportService = adminReportService;
    }

    @GetMapping("/users")
    public PageResponse<UserResponse> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean ativo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return adminService.listUsers(search, role, ativo, page, size);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest request) {
        return adminService.createUser(request);
    }

    @PutMapping("/users/{id}")
    public UserResponse updateUser(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserRequest request,
            Authentication authentication) {
        return adminService.updateUser(id, request, authentication.getName());
    }

    @PatchMapping("/users/{id}/toggle-active")
    public UserResponse toggleActive(
            @PathVariable UUID id,
            Authentication authentication) {
        return adminService.toggleActive(id, authentication.getName());
    }

    @DeleteMapping("/users/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUser(
            @PathVariable UUID id,
            Authentication authentication) {
        adminService.deleteUser(id, authentication.getName());
    }

    /* ============ RELATÓRIOS ============ */

    @GetMapping("/reports/overview")
    public AdminOverviewResponse overview() {
        return adminReportService.overview();
    }

    @GetMapping("/reports/revenue-by-month")
    public RevenueByMonthResponse revenueByMonth(
            @RequestParam(defaultValue = "6") int months) {
        return adminReportService.revenueByMonth(months);
    }

    @GetMapping("/reports/top-carwashes")
    public TopCarwashesResponse topCarwashes(
            @RequestParam(defaultValue = "5") int limit) {
        return adminReportService.topCarwashes(limit);
    }
}