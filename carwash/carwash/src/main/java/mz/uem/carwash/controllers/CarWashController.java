package mz.uem.carwash.controllers;

import jakarta.validation.Valid;
import mz.uem.carwash.dtos.CarWashRequest;
import mz.uem.carwash.dtos.CarWashResponse;
import mz.uem.carwash.dtos.PageResponse;
import mz.uem.carwash.services.CarWashService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@RestController
@RequestMapping("/api/carwashes")
public class CarWashController {

    private final CarWashService carWashService;

    public CarWashController(CarWashService carWashService) {
        this.carWashService = carWashService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CarWashResponse create(@Valid @RequestBody CarWashRequest request,
            Authentication auth) {
        return carWashService.create(request, auth.getName());
    }

    @GetMapping("/my")
    public PageResponse<CarWashResponse> listMine(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        return carWashService.listMine(auth.getName(), page, size);
    }

    @GetMapping("/{id}")
    public CarWashResponse findById(@PathVariable UUID id) {
        return carWashService.findById(id);
    }

    @PutMapping("/{id}")
    public CarWashResponse update(@PathVariable UUID id,
            @Valid @RequestBody CarWashRequest request,
            Authentication auth) {
        return carWashService.update(id, request, auth.getName());
    }

    @PatchMapping("/{id}/toggle-active")
    public CarWashResponse toggleActive(@PathVariable UUID id, Authentication auth) {
        return carWashService.toggleActive(id, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id, Authentication auth) {
        carWashService.delete(id, auth.getName());
    }

    @PostMapping(value = "/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CarWashResponse uploadPhoto(@PathVariable UUID id,
            @RequestParam("file") MultipartFile file,
            Authentication auth) {
        return carWashService.uploadPhoto(id, file, auth.getName());
    }

    @DeleteMapping("/{id}/photo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(@PathVariable UUID id, Authentication auth) {
        carWashService.deletePhoto(id, auth.getName());
    }

    @GetMapping
    public PageResponse<CarWashResponse> listActive(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "0") int size) {
        // usa o size por defeito do service se não vier
        return carWashService.listActive(search, page, size == 0 ? 10 : size);
    }
}