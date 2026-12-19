import { apiFetch } from './api.js';
import { isAuthenticated, getUser, hasRole, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();
if (!currentUser || !hasRole('ADMIN')) {
    window.location.replace('dashboard.html');
}

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Administrador';

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    // Carrega em paralelo
    try {
        const [overview, revenue, topCarwashes] = await Promise.all([
            apiFetch('/admin/reports/overview'),
            apiFetch('/admin/reports/revenue-by-month?months=6'),
            apiFetch('/admin/reports/top-carwashes?limit=5'),
        ]);

        renderKpis(overview);
        renderRevenueChart(revenue);
        renderStatusChart(overview.appointments);
        renderRolesChart(overview.users);
        renderTopCarwashesChart(topCarwashes);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ KPIs ============ */

function renderKpis(overview) {
    // Utilizadores
    document.getElementById('kpi-users').textContent = overview.users.total;
    document.getElementById('kpi-users-meta').textContent =
        `${overview.users.admins} admin, ${overview.users.proprietarios} prop., ${overview.users.clientes} clientes`;

    // Carwashes
    document.getElementById('kpi-carwashes').textContent = overview.carwashes.ativos;
    document.getElementById('kpi-carwashes-meta').textContent =
        `${overview.carwashes.inativos} inativos · ${overview.services.total} serviços`;

    // Agendamentos
    document.getElementById('kpi-appts').textContent = overview.appointments.concluidos;
    document.getElementById('kpi-appts-meta').textContent =
        `${overview.appointments.total} no total · ${overview.appointments.pendentes} pendentes`;

    // Receita
    document.getElementById('kpi-revenue').textContent = formatPreco(overview.revenue.mesAtual);
    document.getElementById('kpi-revenue-meta').textContent =
        `Total: ${formatPreco(overview.revenue.total)}`;
}

/* ============ GRÁFICO DE LINHA — Receita ============ */

function renderRevenueChart(revenueData) {
    const ctx = document.getElementById('chart-revenue').getContext('2d');
    const labels = revenueData.data.map(d => d.label);
    const values = revenueData.data.map(d => Number(d.revenue));

    // Gradiente para o preenchimento da linha
    const gradient = ctx.createLinearGradient(0, 0, 0, 280);
    gradient.addColorStop(0, 'rgba(14, 165, 233, 0.4)');
    gradient.addColorStop(1, 'rgba(14, 165, 233, 0)');

    new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Receita (MZN)',
                data: values,
                borderColor: '#38bdf8',
                backgroundColor: gradient,
                borderWidth: 2.5,
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#38bdf8',
                pointBorderColor: '#0f172a',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: '#38bdf8',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: (ctx) => ` ${formatPreco(ctx.parsed.y)}`,
                    },
                },
            },
            scales: {
                x: {
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: { color: '#94a3b8', font: { size: 12 } },
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: {
                        color: '#94a3b8',
                        font: { size: 12 },
                        callback: (v) => `${v} MZN`,
                    },
                },
            },
        },
    });
}

/* ============ GRÁFICO DE BARRAS — Agendamentos por estado ============ */

function renderStatusChart(appts) {
    const ctx = document.getElementById('chart-status').getContext('2d');

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Pendentes', 'Aceites', 'Concluídos', 'Cancelados', 'Rejeitados'],
            datasets: [{
                label: 'Agendamentos',
                data: [
                    appts.pendentes,
                    appts.aceites,
                    appts.concluidos,
                    appts.cancelados,
                    appts.rejeitados,
                ],
                backgroundColor: [
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(14, 165, 233, 0.7)',
                    'rgba(34, 197, 94, 0.7)',
                    'rgba(148, 163, 184, 0.6)',
                    'rgba(239, 68, 68, 0.7)',
                ],
                borderColor: [
                    '#f59e0b',
                    '#0ea5e9',
                    '#22c55e',
                    '#94a3b8',
                    '#ef4444',
                ],
                borderWidth: 2,
                borderRadius: 6,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: '#38bdf8',
                    borderWidth: 1,
                    padding: 12,
                },
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { size: 11 } },
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: {
                        color: '#94a3b8',
                        font: { size: 12 },
                        precision: 0,
                    },
                },
            },
        },
    });
}

/* ============ GRÁFICO DOUGHNUT — Utilizadores por role ============ */

function renderRolesChart(users) {
    const ctx = document.getElementById('chart-roles').getContext('2d');

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Admin', 'Proprietário', 'Funcionário', 'Cliente'],
            datasets: [{
                data: [
                    users.admins,
                    users.proprietarios,
                    users.funcionarios,
                    users.clientes,
                ],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.75)',
                    'rgba(14, 165, 233, 0.75)',
                    'rgba(168, 85, 247, 0.75)',
                    'rgba(34, 197, 94, 0.75)',
                ],
                borderColor: '#0f172a',
                borderWidth: 3,
                hoverOffset: 8,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#cbd5e1',
                        font: { size: 12 },
                        padding: 12,
                        usePointStyle: true,
                        pointStyle: 'circle',
                    },
                },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: '#38bdf8',
                    borderWidth: 1,
                    padding: 12,
                },
            },
        },
    });
}

/* ============ GRÁFICO DE BARRAS HORIZONTAL — Top CarWashes ============ */

function renderTopCarwashesChart(topData) {
    const ctx = document.getElementById('chart-top-carwashes').getContext('2d');

    if (topData.data.length === 0) {
        ctx.canvas.parentElement.innerHTML =
            '<p style="color:#94a3b8;text-align:center;padding:2rem;">Ainda não há agendamentos concluídos.</p>';
        return;
    }

    const labels = topData.data.map(d => d.carwashNome);
    const values = topData.data.map(d => d.agendamentos);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Agendamentos concluídos',
                data: values,
                backgroundColor: 'rgba(56, 189, 248, 0.7)',
                borderColor: '#38bdf8',
                borderWidth: 2,
                borderRadius: 6,
            }],
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: '#38bdf8',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        afterLabel: (ctx) => {
                            const item = topData.data[ctx.dataIndex];
                            return `Receita: ${formatPreco(item.revenue)}`;
                        },
                    },
                },
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: { color: 'rgba(148, 163, 184, 0.08)' },
                    ticks: {
                        color: '#94a3b8',
                        font: { size: 12 },
                        precision: 0,
                    },
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#cbd5e1', font: { size: 12 } },
                },
            },
        },
    });
}

/* ============ HELPERS ============ */

function formatPreco(preco) {
    if (preco == null) return '—';
    return `${Number(preco).toFixed(2)} MZN`;
}