package mz.uem.carwash.services;

import mz.uem.carwash.dtos.AdminOverviewResponse;
import mz.uem.carwash.dtos.RevenueByMonthResponse;
import mz.uem.carwash.dtos.TopCarwashesResponse;
import mz.uem.carwash.models.Appointment;
import mz.uem.carwash.models.CarWash;
import mz.uem.carwash.models.enums.AppointmentStatus;
import mz.uem.carwash.models.enums.Role;
import mz.uem.carwash.repositories.AppointmentRepository;
import mz.uem.carwash.repositories.CarWashRepository;
import mz.uem.carwash.repositories.UserRepository;
import mz.uem.carwash.repositories.WashServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AdminReportService {

        private final UserRepository userRepository;
        private final CarWashRepository carWashRepository;
        private final WashServiceRepository washServiceRepository;
        private final AppointmentRepository appointmentRepository;

        public AdminReportService(UserRepository userRepository,
                        CarWashRepository carWashRepository,
                        WashServiceRepository washServiceRepository,
                        AppointmentRepository appointmentRepository) {
                this.userRepository = userRepository;
                this.carWashRepository = carWashRepository;
                this.washServiceRepository = washServiceRepository;
                this.appointmentRepository = appointmentRepository;
        }

        /* ============ OVERVIEW ============ */

        @Transactional(readOnly = true)
        public AdminOverviewResponse overview() {

                /* ---- Users ---- */
                Map<Role, Long> roleCounts = new HashMap<>();
                for (Object[] row : userRepository.countGroupedByRole()) {
                        roleCounts.put((Role) row[0], (Long) row[1]);
                }

                long admins = roleCounts.getOrDefault(Role.ADMIN, 0L);
                long proprietarios = roleCounts.getOrDefault(Role.PROPRIETARIO, 0L);
                long funcionarios = roleCounts.getOrDefault(Role.FUNCIONARIO, 0L);
                long clientes = roleCounts.getOrDefault(Role.CLIENTE, 0L);
                long totalUsers = userRepository.count();

                /* ---- CarWashes ---- */
                long totalCarwashes = carWashRepository.count();
                long ativosCarwashes = carWashRepository.countByAtivo(true);
                long inativosCarwashes = totalCarwashes - ativosCarwashes;

                /* ---- Services ---- */
                long totalServicos = washServiceRepository.count();

                /* ---- Appointments ---- */
                long totalAgendamentos = appointmentRepository.count();
                long pendentes = appointmentRepository.countByStatus(AppointmentStatus.PENDENTE);
                long aceites = appointmentRepository.countByStatus(AppointmentStatus.ACEITE);
                long concluidos = appointmentRepository.countByStatus(AppointmentStatus.CONCLUIDO);
                long cancelados = appointmentRepository.countByStatus(AppointmentStatus.CANCELADO);
                long rejeitados = appointmentRepository.countByStatus(AppointmentStatus.REJEITADO);

                /* ---- Revenue ---- */
                BigDecimal revenueTotal = appointmentRepository
                                .sumRevenueByStatus(AppointmentStatus.CONCLUIDO);
                if (revenueTotal == null)
                        revenueTotal = BigDecimal.ZERO;

                LocalDateTime startOfMonth = LocalDate.now()
                                .withDayOfMonth(1)
                                .atStartOfDay();

                BigDecimal revenueMonth = appointmentRepository
                                .sumRevenueByStatusSince(AppointmentStatus.CONCLUIDO, startOfMonth);
                if (revenueMonth == null)
                        revenueMonth = BigDecimal.ZERO;

                /* ---- Resposta ---- */
                return new AdminOverviewResponse(
                                new AdminOverviewResponse.UsersStats(
                                                totalUsers, admins, proprietarios, funcionarios, clientes),
                                new AdminOverviewResponse.CarWashesStats(
                                                totalCarwashes, ativosCarwashes, inativosCarwashes),
                                new AdminOverviewResponse.ServicesStats(totalServicos),
                                new AdminOverviewResponse.AppointmentsStats(
                                                totalAgendamentos, pendentes, aceites, concluidos, cancelados,
                                                rejeitados),
                                new AdminOverviewResponse.RevenueStats(revenueTotal, revenueMonth));
        }

        /* ============ REVENUE BY MONTH ============ */

        @Transactional(readOnly = true)
        public RevenueByMonthResponse revenueByMonth(int months) {
                if (months < 1)
                        months = 1;
                if (months > 24)
                        months = 24;

                YearMonth now = YearMonth.now();
                YearMonth firstMonth = now.minusMonths(months - 1);
                LocalDateTime since = firstMonth.atDay(1).atStartOfDay();

                List<Appointment> completed = appointmentRepository
                                .findByStatusSince(AppointmentStatus.CONCLUIDO, since);

                // Agrega por YearMonth
                Map<YearMonth, BigDecimal> byMonth = new HashMap<>();
                for (Appointment a : completed) {
                        YearMonth ym = YearMonth.from(a.getDataHora());
                        byMonth.merge(ym, a.getServico().getPreco(), BigDecimal::add);
                }

                // Constrói a resposta com TODOS os meses (mesmo os que têm 0)
                List<RevenueByMonthResponse.MonthlyRevenue> data = new ArrayList<>();
                for (int i = 0; i < months; i++) {
                        YearMonth ym = firstMonth.plusMonths(i);
                        BigDecimal rev = byMonth.getOrDefault(ym, BigDecimal.ZERO);
                        data.add(new RevenueByMonthResponse.MonthlyRevenue(
                                        ym.toString(),
                                        formatMonthLabel(ym),
                                        rev));
                }

                return new RevenueByMonthResponse(months, data);
        }

        private String formatMonthLabel(YearMonth ym) {
                String[] labels = { "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
                                "Jul", "Ago", "Set", "Out", "Nov", "Dez" };
                return labels[ym.getMonthValue() - 1] + " " + ym.getYear();
        }

        /* ============ TOP CARWASHES ============ */

        @Transactional(readOnly = true)
        public TopCarwashesResponse topCarwashes(int limit) {
                if (limit < 1)
                        limit = 1;
                if (limit > 20)
                        limit = 20;

                LocalDateTime since = LocalDateTime.of(2000, 1, 1, 0, 0);
                List<Appointment> completed = appointmentRepository
                                .findByStatusSince(AppointmentStatus.CONCLUIDO, since);

                // Agrega por carwash
                Map<UUID, TopCarwashesResponse.CarwashStat> stats = new HashMap<>();
                for (Appointment a : completed) {
                        CarWash cw = a.getCarwash();
                        UUID id = cw.getId();
                        BigDecimal preco = a.getServico().getPreco();

                        stats.merge(id,
                                        new TopCarwashesResponse.CarwashStat(id, cw.getNome(), 1, preco),
                                        (old, cur) -> new TopCarwashesResponse.CarwashStat(
                                                        id, cw.getNome(),
                                                        old.agendamentos() + 1,
                                                        old.revenue().add(preco)));
                }

                List<TopCarwashesResponse.CarwashStat> sorted = stats.values().stream()
                                .sorted(Comparator.comparingLong(TopCarwashesResponse.CarwashStat::agendamentos)
                                                .reversed())
                                .limit(limit)
                                .toList();

                return new TopCarwashesResponse(sorted);
        }
}