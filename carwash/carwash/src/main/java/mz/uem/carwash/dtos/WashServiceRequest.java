package mz.uem.carwash.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record WashServiceRequest(
        @NotBlank(message = "O nome é obrigatório") @Size(min = 2, max = 100, message = "O nome deve ter entre 2 e 100 caracteres") String nome,

        @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres") String descricao,

        @NotNull(message = "O preço é obrigatório") @Positive(message = "O preço deve ser positivo") BigDecimal preco,

        @NotNull(message = "A duração é obrigatória") @Positive(message = "A duração deve ser positiva") Integer duracaoMinutos) {
}