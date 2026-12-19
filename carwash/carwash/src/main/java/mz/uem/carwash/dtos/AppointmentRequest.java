package mz.uem.carwash.dtos;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.UUID;

public record AppointmentRequest(
        @NotNull(message = "O CarWash é obrigatório") UUID carwashId,

        @NotNull(message = "O serviço é obrigatório") UUID servicoId,

        @NotNull(message = "A data/hora é obrigatória") LocalDateTime dataHora,

        @Size(max = 500, message = "As observações devem ter no máximo 500 caracteres") String observacoes) {
}