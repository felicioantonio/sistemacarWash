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
    totalPages: 0,
    totalElements: 0,
    reviews: [],
    currentReviewId: null,
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Proprietário';

    document.getElementById('btn-prev')
        .addEventListener('click', () => loadReviews(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadReviews(state.page + 1));

    document.getElementById('reviews-list')
        .addEventListener('click', handleCardAction);

    document.getElementById('reply-modal')
        .addEventListener('click', handleModalClick);
    document.getElementById('reply-form')
        .addEventListener('submit', handleReplySubmit);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('reply-modal').hidden) {
            closeReplyModal();
        }
    });

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    loadReviews(0);
}

/* ============ LOAD ============ */

async function loadReviews(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    document.getElementById('reviews-list').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/reviews/manage?page=${page}&size=${state.size}`);

        state.page = data.page;
        state.totalPages = data.totalPages;
        state.totalElements = data.totalElements;
        state.reviews = data.content;

        renderList(data.content);
        renderPagination();
        renderTotal();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('reviews-list').innerHTML =
            '<div class="cw-empty">Erro ao carregar avaliações.</div>';
    }
}

/* ============ RENDER ============ */

function renderList(reviews) {
    const listEl = document.getElementById('reviews-list');

    if (reviews.length === 0) {
        listEl.innerHTML = '<div class="cw-empty">Ainda não há avaliações.</div>';
        return;
    }

    listEl.innerHTML = reviews.map(renderCard).join('');
}

function renderCard(r) {
    const stars = '★'.repeat(r.nota) + '☆'.repeat(5 - r.nota);

    return `
        <article class="appt-card">
            <header class="appt-card-header">
                <div>
                    <h3>${escapeHtml(r.carwash.nome)}</h3>
                    <span class="appt-carwash-endereco">
                        ${escapeHtml(r.appointment.servicoNome)} ·
                        ${formatDateTime(r.appointment.dataHora)}
                    </span>
                </div>
                <span class="reviewer-line">${formatDate(r.dataCriacao)}</span>
            </header>

            <div class="reviews-stars">${stars}</div>

            <div class="reviewer-line">
                Avaliado por <strong>${escapeHtml(r.cliente.nome)}</strong>
            </div>

            ${r.comentario ? `
                <p class="review-view-comentario">"${escapeHtml(r.comentario)}"</p>
            ` : ''}

            ${r.respostaDono ? `
                <div class="reply-box">
                    <p class="reply-box-label">A sua resposta</p>
                    <p class="reply-box-text">${escapeHtml(r.respostaDono)}</p>
                </div>
            ` : `
                <footer class="appt-card-footer">
                    <button class="btn-action btn-review"
                            data-action="reply" data-id="${r.id}">
                        💬 Responder
                    </button>
                </footer>
            `}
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
    const el = document.getElementById('reviews-total');
    const n = state.totalElements;
    el.textContent = n === 1 ? '1 avaliação' : `${n} avaliações`;
}

/* ============ AÇÕES ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action="reply"]');
    if (!btn) return;

    const id = btn.dataset.id;
    const review = state.reviews.find(r => r.id === id);
    if (review) openReplyModal(review);
}

function openReplyModal(review) {
    state.currentReviewId = review.id;

    document.getElementById('reply-context').innerHTML = `
        <strong>${escapeHtml(review.cliente.nome)}</strong> · ${'★'.repeat(review.nota)}${'☆'.repeat(5 - review.nota)}
        ${review.comentario ? `<br><br>"${escapeHtml(review.comentario)}"` : ''}
    `;

    document.getElementById('reply-text').value = '';
    document.getElementById('reply-modal').hidden = false;
    document.getElementById('reply-text').focus();
}

function closeReplyModal() {
    document.getElementById('reply-modal').hidden = true;
    state.currentReviewId = null;
}

function handleModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closeReplyModal();
    }
}

async function handleReplySubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('reply-submit');
    const resposta = document.getElementById('reply-text').value.trim();

    if (!resposta || resposta.length < 2) {
        showToast('A resposta deve ter pelo menos 2 caracteres', 'error');
        return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A enviar...';

    try {
        await apiFetch(`/reviews/${state.currentReviewId}/reply`, {
            method: 'PATCH',
            body: JSON.stringify({ resposta }),
        });
        showToast('Resposta enviada.', 'success');
        closeReplyModal();
        loadReviews(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ HELPERS ============ */

function formatDate(iso) {
    if (!iso) return '';
    const [datePart] = iso.split('T');
    const [yyyy, mm, dd] = datePart.split('-');
    return `${dd}/${mm}/${yyyy}`;
}

function formatDateTime(iso) {
    if (!iso) return '';
    const [datePart, timePart] = iso.split('T');
    const [yyyy, mm, dd] = datePart.split('-');
    const hhmm = (timePart || '').substring(0, 5);
    return `${dd}/${mm}/${yyyy} às ${hhmm}`;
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