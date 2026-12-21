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
    status: '',
    totalPages: 0,
    totalElements: 0,
    appointments: [],
    // review
    currentReviewAppointmentId: null,
    selectedRating: 0,
    // pay
    currentPayAppointmentId: null,
    currentPayData: null,
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Cliente';

    document.querySelectorAll('.status-tab').forEach(tab => {
        tab.addEventListener('click', () => handleStatusTab(tab));
    });

    document.getElementById('btn-prev')
        .addEventListener('click', () => loadAppointments(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadAppointments(state.page + 1));

    document.getElementById('appt-list')
        .addEventListener('click', handleCardAction);

    // Modal de review
    document.getElementById('review-modal')
        .addEventListener('click', handleReviewModalClick);
    document.getElementById('review-form')
        .addEventListener('submit', handleReviewSubmit);
    document.querySelectorAll('.rating-star').forEach(star => {
        star.addEventListener('click', handleStarClick);
    });

    // Modal de pagamento
    document.getElementById('pay-modal')
        .addEventListener('click', handlePayModalClick);
    document.getElementById('pay-form')
        .addEventListener('submit', handlePaySubmit);

    // Escape fecha o modal aberto
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!document.getElementById('review-modal').hidden) closeReviewModal();
            if (!document.getElementById('pay-modal').hidden) closePayModal();
        }
    });

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    loadAppointments(0);
}

/* ============ FILTRO ============ */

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
    const isAceite = a.status === 'ACEITE';
    const isConcluido = a.status === 'CONCLUIDO';

    let footer = '';

    if (isConcluido) {
        footer = `
            <button class="btn-action btn-review"
                    data-action="review" data-id="${a.id}"
                    title="Avaliar este serviço">
                ⭐ Avaliar
            </button>
        `;
    } else if (isAceite) {
        footer = `
            <button class="btn-action btn-pay"
                    data-action="pay" data-id="${a.id}"
                    data-valor="${a.servico.preco}"
                    data-carwash="${escapeHtml(a.carwash.nome)}"
                    data-servico="${escapeHtml(a.servico.nome)}"
                    title="Pagar este agendamento">
                💳 Pagar
            </button>
            <button class="btn-cancel"
                    data-action="cancel"
                    data-id="${a.id}"
                    data-carwash="${escapeHtml(a.carwash.nome)}"
                    data-datetime="${escapeHtml(formatDateTime(a.dataHora))}">
                ✕ Cancelar
            </button>
        `;
    } else if (a.status === 'PENDENTE') {
        footer = `
            <button class="btn-cancel"
                    data-action="cancel"
                    data-id="${a.id}"
                    data-carwash="${escapeHtml(a.carwash.nome)}"
                    data-datetime="${escapeHtml(formatDateTime(a.dataHora))}">
                ✕ Cancelar
            </button>
        `;
    }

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

            ${footer ? `<footer class="appt-card-footer">${footer}</footer>` : ''}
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
    el.textContent = n === 1 ? '1 agendamento' : `${n} agendamentos`;
}

/* ============ AÇÕES ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'cancel') {
        handleCancel(id, btn.dataset.carwash, btn.dataset.datetime);
    } else if (action === 'review') {
        openReviewModal(id);
    } else if (action === 'pay') {
        openPayModal(id, {
            valor: btn.dataset.valor,
            carwash: btn.dataset.carwash,
            servico: btn.dataset.servico,
        });
    }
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

/* ============ REVIEW ============ */

async function openReviewModal(appointmentId) {
    state.currentReviewAppointmentId = appointmentId;
    state.selectedRating = 0;

    document.getElementById('review-modal').hidden = false;
    document.getElementById('review-form').hidden = true;
    document.getElementById('review-existing').hidden = true;

    try {
        const review = await apiFetch(`/appointments/${appointmentId}/review`);
        showExistingReview(review);
    } catch (err) {
        showReviewForm();
    }
}

function showReviewForm() {
    document.getElementById('review-modal-title').textContent = 'Avaliar serviço';
    document.getElementById('review-form').hidden = false;
    document.getElementById('review-existing').hidden = true;
    document.getElementById('review-comentario').value = '';
    updateStarsDisplay();
}

function showExistingReview(review) {
    document.getElementById('review-modal-title').textContent = 'A sua avaliação';
    document.getElementById('review-form').hidden = true;
    document.getElementById('review-existing').hidden = false;

    renderStars(document.getElementById('existing-stars'), review.nota);
    document.getElementById('existing-comentario').textContent =
        review.comentario || '(sem comentário)';

    if (review.respostaDono) {
        document.getElementById('existing-reply').hidden = false;
        document.getElementById('existing-reply-text').textContent = review.respostaDono;
    } else {
        document.getElementById('existing-reply').hidden = true;
    }
}

function renderStars(container, rating) {
    container.innerHTML = '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

function handleStarClick(event) {
    const star = event.target.closest('.rating-star');
    if (!star) return;

    state.selectedRating = parseInt(star.dataset.value, 10);
    updateStarsDisplay();
}

function updateStarsDisplay() {
    document.querySelectorAll('.rating-star').forEach(s => {
        const val = parseInt(s.dataset.value, 10);
        s.classList.toggle('rating-star--filled', val <= state.selectedRating);
    });

    const hint = document.getElementById('rating-hint');
    if (state.selectedRating === 0) hint.textContent = 'Escolha de 1 a 5 estrelas';
    else if (state.selectedRating === 1) hint.textContent = 'Muito mau';
    else if (state.selectedRating === 2) hint.textContent = 'Mau';
    else if (state.selectedRating === 3) hint.textContent = 'Razoável';
    else if (state.selectedRating === 4) hint.textContent = 'Bom';
    else hint.textContent = 'Excelente';
}

function closeReviewModal() {
    document.getElementById('review-modal').hidden = true;
    state.currentReviewAppointmentId = null;
    state.selectedRating = 0;
}

function handleReviewModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closeReviewModal();
    }
}

async function handleReviewSubmit(event) {
    event.preventDefault();

    if (state.selectedRating === 0) {
        showToast('Escolha uma classificação (1-5 estrelas)', 'error');
        return;
    }

    const submitBtn = document.getElementById('review-submit');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A enviar...';

    const comentario = document.getElementById('review-comentario').value.trim();

    try {
        await apiFetch(`/appointments/${state.currentReviewAppointmentId}/review`, {
            method: 'POST',
            body: JSON.stringify({
                nota: state.selectedRating,
                comentario: comentario || null,
            }),
        });

        showToast('Avaliação enviada. Obrigado!', 'success');
        closeReviewModal();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ PAY ============ */

function openPayModal(appointmentId, data) {
    state.currentPayAppointmentId = appointmentId;
    state.currentPayData = data;

    document.getElementById('pay-summary').innerHTML = `
        <div><strong>CarWash:</strong> ${escapeHtml(data.carwash)}</div>
        <div><strong>Serviço:</strong> ${escapeHtml(data.servico)}</div>
        <div class="pay-summary-valor"><strong>Valor:</strong> ${formatPreco(data.valor)}</div>
    `;

    document.getElementById('pay-metodo').value = 'MPESA';
    document.getElementById('pay-modal').hidden = false;
}

function closePayModal() {
    document.getElementById('pay-modal').hidden = true;
    state.currentPayAppointmentId = null;
    state.currentPayData = null;
}

function handlePayModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closePayModal();
    }
}

async function handlePaySubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('pay-submit');
    const metodo = document.getElementById('pay-metodo').value;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A processar...';

    try {
        const payment = await apiFetch(`/appointments/${state.currentPayAppointmentId}/pay`, {
            method: 'POST',
            body: JSON.stringify({ metodo }),
        });

        showToast(`Pagamento confirmado. Ref: ${payment.referencia}`, 'success');
        closePayModal();
        loadAppointments(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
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