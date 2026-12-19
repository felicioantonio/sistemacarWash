package mz.uem.carwash.dtos;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import mz.uem.carwash.models.enums.Role;

import java.util.Set;

public record CreateUserRequest(
        @NotBlank(message = "O nome é obrigatório") @Size(min = 2, max = 150, message = "O nome deve ter entre 2 e 150 caracteres") String nome,

        @Email(message = "Email inválido") @NotBlank(message = "O email é obrigatório") String email,

        @NotBlank(message = "A senha é obrigatória") @Size(min = 6, max = 100, message = "A senha deve ter entre 6 e 100 caracteres") String senha,

        @Size(max = 30, message = "O telefone deve ter no máximo 30 caracteres") String telefone,

        @NotNull(message = "As roles são obrigatórias") @Size(min = 1, message = "O utilizador deve ter pelo menos uma role") Set<Role> roles) {
}