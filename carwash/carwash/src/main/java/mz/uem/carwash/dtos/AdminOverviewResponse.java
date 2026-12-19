package mz.uem.carwash.dtos;

import java.math.BigDecimal;

public record AdminOverviewResponse(
        UsersStats users,
        CarWashesStats carwashes,
        ServicesStats services,
        AppointmentsStats appointments,
        RevenueStats revenue) {
    public record UsersStats(
            long total,
            long admins,
            long proprietarios,
            long funcionarios,
            long clientes) {
    }

    public record CarWashesStats(
            long total,
            long ativos,
            long inativos) {
    }

    public record ServicesStats(
            long total) {
    }

    public record AppointmentsStats(
            long total,
            long pendentes,
            long aceites,
            long concluidos,
            long cancelados,
            long rejeitados) {
    }

    public record RevenueStats(
            BigDecimal total,
            BigDecimal mesAtual) {
    }
}