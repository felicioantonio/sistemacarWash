import { apiFetch } from './api.js';
import { isAuthenticated, getUser, hasRole, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();
if (!currentUser || !hasRole('CLIENTE')) {
    window.location.replace('dashboard.html');
}

/* ============ ESTADO ============ */

const state = {
    page: 0,
    size: 10,
    status: '',         // '' = todos
    totalPages: 0,
    totalElements: 0,
    appointments: [],
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Cliente';

    // Tabs de status
    document.querySelectorAll('.status-tab').forEach(tab => {
        tab.addEventListener('click', () => handleStatusTab(tab));
    });

    // Paginação
    document.getElementById('btn-prev')
        .addEventListener('click', () => loadAppointments(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadAppointments(state.page + 1));

    // Ações nos cards (delegação)
    document.getElementById('appt-list')
        .addEventListener('click', handleCardAction);

    // Logout
    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    // Carrega a primeira página
    loadAppointments(0);
}

/* ============ FILTRO POR STATUS ============ */

function handleStatusTab(tab) {
    document.querySelectorAll('.status-tab')
        .forEach(t => t.classList.remove('status-tab--active'));

    tab.classList.add('status-tab--active');
    state.status = tab.dataset.status;

    loadAppointments(0);
}

/* ============ LOAD ============ */

async function loadAppointments(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    const params = new URLSearchParams();
    params.set('page', page);
    params.set('size', state.size);
    if (state.status) params.set('status', state.status);

    document.getElementById('appt-list').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/appointments/my?${params.toString()}`);

        state.page = data.page;
        state.totalPages = data.totalPages;
        state.totalElements = data.totalElements;
        state.appointments = data.content;

        renderList(data.content);
        renderPagination();
        renderTotal();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('appt-list').innerHTML =
            '<div class="cw-empty">Erro ao carregar agendamentos.</div>';
    }
}

/* ============ RENDER ============ */

function renderList(appointments) {
    const listEl = document.getElementById('appt-list');

    if (appointments.length === 0) {
        listEl.innerHTML = `
            <div class="cw-empty">
                ${state.status
                    ? 'Nenhum agendamento com este estado.'
                    : 'Ainda não tem agendamentos.'}<br>
                <a href="carwashes.html" class="btn-primary" style="display:inline-block;margin-top:1rem;text-decoration:none;">
                    Encontrar CarWash
                </a>
            </div>
        `;
        return;
    }

    listEl.innerHTML = appointments.map(renderCard).join('');
}

function renderCard(a) {
    const statusLabel = formatStatus(a.status);
    const canCancel = a.status === 'PENDENTE' || a.status === 'ACEITE';

    return `
        <article class="appt-card">
            <header class="appt-card-header">
                <div>
                    <h3>${escapeHtml(a.carwash.nome)}</h3>
                    <span class="appt-carwash-endereco">📍 ${escapeHtml(a.carwash.endereco)}</span>
                </div>
                <span class="status-badge status-badge--${a.status}">
                    ${statusLabel}
                </span>
            </header>

            <div class="appt-card-body">
                <div class="appt-field">
                    <span class="appt-field-label">Serviço</span>
                    <span class="appt-field-value">${escapeHtml(a.servico.nome)}</span>
                </div>

                <div class="appt-field">
                    <span class="appt-field-label">Data / Hora</span>
                    <span class="appt-field-value">
                        ${formatDateTime(a.dataHora)}
                        <br>
                        <small style="color:var(--text-on-dark-muted);font-weight:400;">
                            até às ${formatTime(a.dataHoraFim)}
                        </small>
                    </span>
                </div>

                <div class="appt-field">
                    <span class="appt-field-label">Preço</span>
                    <span class="appt-field-value">
                        <strong>${formatPreco(a.servico.preco)}</strong>
                    </span>
                </div>
            </div>

            ${a.observacoes ? `
                <div class="appt-obs">
                    "${escapeHtml(a.observacoes)}"
                </div>
            ` : ''}

            <footer class="appt-card-footer">
                <button class="btn-cancel"
                        data-action="cancel"
                        data-id="${a.id}"
                        data-carwash="${escapeHtml(a.carwash.nome)}"
                        data-datetime="${escapeHtml(formatDateTime(a.dataHora))}"
                        ${canCancel ? '' : 'disabled'}
                        title="${canCancel ? 'Cancelar agendamento' : 'Este agendamento já não pode ser cancelado'}">
                    ${canCancel ? '✕ Cancelar' : 'Não cancelável'}
                </button>
            </footer>
        </article>
    `;
}

function renderPagination() {
    const info = document.getElementById('pagination-info');
    const prev = document.getElementById('btn-prev');
    const next = document.getElementById('btn-next');

    if (state.totalPages === 0) {
        info.textContent = 'Página 1 de 1';
        prev.disabled = true;
        next.disabled = true;
        return;
    }

    info.textContent = `Página ${state.page + 1} de ${state.totalPages}`;
    prev.disabled = state.page <= 0;
    next.disabled = state.page >= state.totalPages - 1;
}

function renderTotal() {
    const el = document.getElementById('appt-total');
    const n = state.totalElements;
    el.textContent = n === 1
        ? '1 agendamento'
        : `${n} agendamentos`;
}

/* ============ AÇÕES ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action="cancel"]');
    if (!btn || btn.disabled) return;

    const id = btn.dataset.id;
    const carwash = btn.dataset.carwash;
    const datetime = btn.dataset.datetime;

    handleCancel(id, carwash, datetime);
}

async function handleCancel(id, carwash, datetime) {
    const ok = window.confirm(
        `Cancelar o agendamento de "${carwash}" em ${datetime}?\n\nO horário será libertado.`
    );
    if (!ok) return;

    try {
        await apiFetch(`/appointments/${id}/cancel`, { method: 'PATCH' });
        showToast('Agendamento cancelado.', 'success');
        loadAppointments(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ HELPERS ============ */

function formatStatus(status) {
    switch (status) {
        case 'PENDENTE': return 'Pendente';
        case 'ACEITE': return 'Aceite';
        case 'CONCLUIDO': return 'Concluído';
        case 'CANCELADO': return 'Cancelado';
        case 'REJEITADO': return 'Rejeitado';
        default: return status;
    }
}

function formatTime(t) {
    if (!t) return '';
    // Se for "HH:mm:ss" → "HH:mm"
    if (t.includes(':')) {
        return t.substring(0, 5);
    }
    // Se for ISO "2026-12-20T10:30:00" → "10:30"
    if (t.includes('T')) {
        return t.split('T')[1].substring(0, 5);
    }
    return t;
}

function formatDateTime(iso) {
    if (!iso) return '';
    const [datePart, timePart] = iso.split('T');
    const [yyyy, mm, dd] = datePart.split('-');
    const hhmm = (timePart || '').substring(0, 5);
    return `${dd}/${mm}/${yyyy} às ${hhmm}`;
}

function formatPreco(preco) {
    if (preco == null) return '—';
    return `${Number(preco).toFixed(2)} MZN`;
}

function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}