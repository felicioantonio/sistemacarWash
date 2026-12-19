package mz.uem.carwash.dtos;

import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.enums.AppointmentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record AppointmentResponse(
        UUID id,
        AppointmentStatus status,
        LocalDateTime dataHora,
        LocalDateTime dataHoraFim,
        String observacoes,
        LocalDateTime dataCriacao,
        CarWashSummary carwash,
        ServiceSummary servico,
        ClienteSummary cliente) {
    public static AppointmentResponse from(Appointment a) {
        return new AppointmentResponse(
                a.getId(),
                a.getStatus(),
                a.getDataHora(),
                a.getDataHoraFim(),
                a.getObservacoes(),
                a.getDataCriacao(),
                new CarWashSummary(
                        a.getCarwash().getId(),
                        a.getCarwash().getNome(),
                        a.getCarwash().getEndereco(),
                        a.getCarwash().getTelefone(),
                        a.getCarwash().getFotoUrl()),
                new ServiceSummary(
                        a.getServico().getId(),
                        a.getServico().getNome(),
                        a.getServico().getPreco(),
                        a.getServico().getDuracaoMinutos()),
                new ClienteSummary(
                        a.getCliente().getId(),
                        a.getCliente().getNome(),
                        a.getCliente().getEmail(),
                        a.getCliente().getTelefone()));
    }

    public record CarWashSummary(UUID id, String nome, String endereco,
            String telefone, String fotoUrl) {
    }

    public record ServiceSummary(UUID id, String nome,
            BigDecimal preco, Integer duracaoMinutos) {
    }

    public record ClienteSummary(UUID id, String nome, String email, String telefone) {
    }
}