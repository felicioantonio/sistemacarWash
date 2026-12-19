package mz.uem.carwash.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank(message = "O nome é obrigatório") @Size(min = 2, max = 150, message = "O nome deve ter entre 2 e 150 caracteres") String nome,

        @Size(max = 30, message = "O telefone deve ter no máximo 30 caracteres") String telefone) {
}