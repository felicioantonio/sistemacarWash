package mz.uem.carwash.dtos;

import mz.uem.carwash.models.Review;

import java.time.LocalDateTime;
import java.util.UUID;

public record ReviewResponse(
        UUID id,
        Integer nota,
        String comentario,
        String respostaDono,
        LocalDateTime dataCriacao,
        LocalDateTime dataResposta,
        CarwashInfo carwash,
        ClienteInfo cliente,
        AppointmentInfo appointment) {
    public static ReviewResponse from(Review r) {
        return new ReviewResponse(
                r.getId(),
                r.getNota(),
                r.getComentario(),
                r.getRespostaDono(),
                r.getDataCriacao(),
                r.getDataResposta(),
                new CarwashInfo(
                        r.getCarwash().getId(),
                        r.getCarwash().getNome()),
                new ClienteInfo(
                        r.getCliente().getId(),
                        r.getCliente().getNome()),
                new AppointmentInfo(
                        r.getAppointment().getId(),
                        r.getAppointment().getServico().getNome(),
                        r.getAppointment().getDataHora()));
    }

    public record ClienteInfo(UUID id, String nome) {
    }

    public record CarwashInfo(UUID id, String nome) {
    }

    public record AppointmentInfo(UUID id, String servicoNome, LocalDateTime dataHora) {
    }
}
