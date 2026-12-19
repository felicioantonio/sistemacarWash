package mz.uem.carwash.dtos;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @Email(message = "Email inválido") @NotBlank(message = "O email é obrigatório") String email,

        @NotBlank(message = "A senha é obrigatória") String senha) {
}