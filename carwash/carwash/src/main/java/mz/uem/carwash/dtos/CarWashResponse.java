package mz.uem.carwash.dtos;

import mz.uem.carwash.models.CarWash;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

public record CarWashResponse(
        UUID id,
        String nome,
        String endereco,
        String descricao,
        String telefone,
        LocalTime horaAbertura,
        LocalTime horaFecho,
        boolean ativo,
        UUID donoId,
        String fotoUrl,
        LocalDateTime dataRegisto) {
    public static CarWashResponse from(CarWash c) {
        return new CarWashResponse(
                c.getId(),
                c.getNome(),
                c.getEndereco(),
                c.getDescricao(),
                c.getTelefone(),
                c.getHoraAbertura(),
                c.getHoraFecho(),
                c.isAtivo(),
                c.getDono() != null ? c.getDono().getId() : null,
                c.getFotoUrl(),
                c.getDataRegisto());
    }
}