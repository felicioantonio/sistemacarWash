package mz.uem.carwash.dtos;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record TopCarwashesResponse(
        List<CarwashStat> data) {
    public record CarwashStat(
            UUID carwashId,
            String carwashNome,
            long agendamentos,
            BigDecimal revenue) {
    }
}