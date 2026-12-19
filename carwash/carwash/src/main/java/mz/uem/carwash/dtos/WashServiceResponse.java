package mz.uem.carwash.dtos;

import mz.uem.carwash.models.WashService;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record WashServiceResponse(
        UUID id,
        UUID carwashId,
        String nome,
        String descricao,
        BigDecimal preco,
        Integer duracaoMinutos,
        boolean ativo,
        LocalDateTime dataRegisto) {
    public static WashServiceResponse from(WashService s) {
        return new WashServiceResponse(
                s.getId(),
                s.getCarwash() != null ? s.getCarwash().getId() : null,
                s.getNome(),
                s.getDescricao(),
                s.getPreco(),
                s.getDuracaoMinutos(),
                s.isAtivo(),
                s.getDataRegisto());
    }
}