package mz.uem.carwash.dtos;

import java.math.BigDecimal;
import java.util.List;

public record RevenueByMonthResponse(
        int months,
        List<MonthlyRevenue> data) {
    public record MonthlyRevenue(
            String month, // "2026-01"
            String label, // "Jan 2026"
            BigDecimal revenue) {
    }
}