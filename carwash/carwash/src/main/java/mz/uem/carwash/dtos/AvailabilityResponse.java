package mz.uem.carwash.dtos;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record AvailabilityResponse(
        LocalDate date,
        LocalTime horaAbertura,
        LocalTime horaFecho,
        Integer duracaoMinutos,
        List<LocalTime> availableSlots) {
}