package mz.uem.carwash.dtos;

import mz.uem.carwash.models.Payment;
import mz.uem.carwash.models.enums.PaymentMethod;
import mz.uem.carwash.models.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        UUID appointmentId,
        BigDecimal valor,
        PaymentMethod metodo,
        PaymentStatus status,
        String referencia,
        LocalDateTime dataPagamento,
        LocalDateTime dataReembolso,
        LocalDateTime dataCriacao,
        ClienteInfo cliente,
        CarWashInfo carwash) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getAppointment().getId(),
                p.getValor(),
                p.getMetodo(),
                p.getStatus(),
                p.getReferencia(),
                p.getDataPagamento(),
                p.getDataReembolso(),
                p.getDataCriacao(),
                new ClienteInfo(
                        p.getCliente().getId(),
                        p.getCliente().getNome()),
                new CarWashInfo(
                        p.getAppointment().getCarwash().getId(),
                        p.getAppointment().getCarwash().getNome()));
    }

    public record ClienteInfo(UUID id, String nome) {
    }

    public record CarWashInfo(UUID id, String nome) {
    }
}