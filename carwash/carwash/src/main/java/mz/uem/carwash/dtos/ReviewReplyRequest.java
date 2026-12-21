package mz.uem.carwash.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ReviewReplyRequest(
        @NotBlank(message = "A resposta é obrigatória") @Size(min = 2, max = 1000, message = "A resposta deve ter entre 2 e 1000 caracteres") String resposta) {
}