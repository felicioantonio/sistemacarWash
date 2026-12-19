import { apiFetch } from './api.js';
import { isAuthenticated, getUser, hasRole, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();
if (!currentUser || !hasRole('PROPRIETARIO')) {
    window.location.replace('dashboard.html');
}

/* ============ ESTADO ============ */

const state = {
    page: 0,
    size: 10,
    status: '',
    carwashId: '',
    totalPages: 0,
    totalElements: 0,
    appointments: [],
    carwashes: [],
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Proprietário';

    // Tabs de status
    document.querySelectorAll('.status-tab').forEach(tab => {
        tab.addEventListener('click', () => handleStatusTab(tab));
    });

    // Filtro de carwash
    document.getElementById('filter-carwash')
        .addEventListener('change', handleCarwashFilter);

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

    // Carrega os carwashes do dono para o filtro
    await loadCarwashesForFilter();

    // Carrega os agendamentos
    loadAppointments(0);
}

/* ============ CARWASHES PARA O FILTRO ============ */

async function loadCarwashesForFilter() {
    try {
        const data = await apiFetch('/carwashes/my?page=0&size=100');
        state.carwashes = data.content;

        const select = document.getElementById('filter-carwash');
        // Limpa opções (mantém a primeira "Todos")
        select.innerHTML = '<option value="">Todos os CarWashes</option>';

        state.carwashes.forEach(cw => {
            const opt = document.createElement('option');
            opt.value = cw.id;
            opt.textContent = cw.nome;
            select.appendChild(opt);
        });
    } catch (err) {
        console.error('Erro a carregar carwashes para filtro:', err);
        // Não bloqueia — os agendamentos podem carregar mesmo sem filtro
    }
}

/* ============ FILTROS ============ */

function handleStatusTab(tab) {
    document.querySelectorAll('.status-tab')
        .forEach(t => t.classList.remove('status-tab--active'));

    tab.classList.add('status-tab--active');
    state.status = tab.dataset.status;

    loadAppointments(0);
}

function handleCarwashFilter(event) {
    state.carwashId = event.target.value;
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
    if (state.carwashId) params.set('carwashId', state.carwashId);

    document.getElementById('appt-list').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/appointments/manage?${params.toString()}`);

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
                ${state.status || state.carwashId
                    ? 'Nenhum agendamento com estes filtros.'
                    : 'Ainda não há agendamentos.'}
            </div>
        `;
        return;
    }

    listEl.innerHTML = appointments.map(renderCard).join('');
}

function renderCard(a) {
    const statusLabel = formatStatus(a.status);
    const actions = renderActions(a);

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
                    <span class="appt-field-label">Cliente</span>
                    <div class="client-contact">
                        <strong style="color:var(--text-on-dark);">${escapeHtml(a.cliente.nome)}</strong>
                        ${a.cliente.telefone
                            ? `<a href="tel:${escapeHtml(a.cliente.telefone)}">📞 ${escapeHtml(a.cliente.telefone)}</a>`
                            : ''}
                        <a href="mailto:${escapeHtml(a.cliente.email)}">✉️ ${escapeHtml(a.cliente.email)}</a>
                    </div>
                </div>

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
                ${actions}
            </footer>
        </article>
    `;
}

function renderActions(a) {
    const id = a.id;
    const canDecide = a.status === 'PENDENTE';
    const canComplete = a.status === 'ACEITE';

    if (canDecide) {
        return `
            <button class="btn-action btn-accept"
                    data-action="accept" data-id="${id}"
                    title="Aceitar este agendamento">
                ✓ Aceitar
            </button>
            <button class="btn-action btn-reject"
                    data-action="reject" data-id="${id}"
                    title="Rejeitar este agendamento">
                ✕ Rejeitar
            </button>
        `;
    }

    if (canComplete) {
        return `
            <button class="btn-action btn-complete"
                    data-action="complete" data-id="${id}"
                    title="Marcar como concluído">
                ✓ Concluir
            </button>
        `;
    }

    // Estados finais: CONCLUIDO, CANCELADO, REJEITADO
    return `<span class="no-actions">Sem ações disponíveis</span>`;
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
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'accept') handleAccept(id);
    else if (action === 'reject') handleReject(id);
    else if (action === 'complete') handleComplete(id);
}

async function handleAccept(id) {
    const ok = window.confirm('Aceitar este agendamento? O cliente será notificado.');
    if (!ok) return;

    try {
        await apiFetch(`/appointments/${id}/accept`, { method: 'PATCH' });
        showToast('Agendamento aceite.', 'success');
        loadAppointments(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleReject(id) {
    const ok = window.confirm(
        'Rejeitar este agendamento?\n\nO horário será libertado e o cliente verá o estado REJEITADO.'
    );
    if (!ok) return;

    try {
        await apiFetch(`/appointments/${id}/reject`, { method: 'PATCH' });
        showToast('Agendamento rejeitado.', 'success');
        loadAppointments(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleComplete(id) {
    const ok = window.confirm(
        'Marcar este agendamento como CONCLUÍDO?\n\nEsta ação é final.'
    );
    if (!ok) return;

    try {
        await apiFetch(`/appointments/${id}/complete`, { method: 'PATCH' });
        showToast('Agendamento concluído.', 'success');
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
    if (t.includes(':')) return t.substring(0, 5);
    if (t.includes('T')) return t.split('T')[1].substring(0, 5);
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