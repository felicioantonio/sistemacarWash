import { apiFetch } from './api.js';
import { isAuthenticated, getUser, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();

/* ============ ID da URL ============ */

const urlParams = new URLSearchParams(window.location.search);
const carwashId = urlParams.get('id');

if (!carwashId) {
    showToast('CarWash não especificado', 'error');
    window.location.replace('carwashes.html');
}

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = getRoleLabel(currentUser.roles);

    document.getElementById('btn-back')
        .addEventListener('click', () => window.location.href = 'carwashes.html');

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    try {
        await Promise.all([
            loadCarwash(),
            loadServices(),
            loadRating(),
            loadReviews(),
        ]);
    } catch (err) {
        showError(err.message);
    }
}

/* ============ CARREGAR CARWASH ============ */

async function loadCarwash() {
    const cw = await apiFetch(`/carwashes/${carwashId}`);

    document.getElementById('cw-name-breadcrumb').textContent = cw.nome;

    const hero = document.getElementById('cw-hero');
    if (cw.fotoUrl) {
        hero.innerHTML = `<img src="http://localhost:8080${cw.fotoUrl}"
                              alt="Foto de ${escapeHtml(cw.nome)}">`;
    } else {
        hero.classList.add('cw-detail-hero--empty');
        hero.innerHTML = 'Sem foto';
    }

    document.getElementById('cw-title').textContent = cw.nome;
    document.getElementById('cw-address').textContent = cw.endereco;

    const statusEl = document.getElementById('cw-status');
    statusEl.textContent = cw.ativo ? 'Ativo' : 'Inativo';
    statusEl.classList.add(cw.ativo ? 'status--active' : 'status--inactive');

    document.getElementById('cw-hours').textContent =
        `${formatTime(cw.horaAbertura)} — ${formatTime(cw.horaFecho)}`;

    if (cw.telefone) {
        document.getElementById('cw-phone').textContent = cw.telefone;
        document.getElementById('info-phone').hidden = false;
    }

    if (cw.descricao) {
        document.getElementById('cw-descricao').textContent = cw.descricao;
        document.getElementById('cw-desc-section').hidden = false;
    }

    document.getElementById('cw-content').hidden = false;
}

/* ============ CARREGAR SERVIÇOS ============ */

async function loadServices() {
    const services = await apiFetch(`/carwashes/${carwashId}/services`);

    const listEl = document.getElementById('services-list');
    const countEl = document.getElementById('services-count');

    if (services.length === 0) {
        listEl.innerHTML = `
            <div class="services-empty">
                Este CarWash ainda não tem serviços disponíveis.
            </div>
        `;
        countEl.textContent = '';
        return;
    }

    countEl.textContent = services.length === 1
        ? '1 serviço'
        : `${services.length} serviços`;

    listEl.innerHTML = services.map(renderService).join('');
    listEl.addEventListener('click', handleServiceAction);
}

function renderService(s) {
    return `
        <article class="service-card">
            <div class="service-info">
                <h3>${escapeHtml(s.nome)}</h3>
                ${s.descricao ? `<p>${escapeHtml(s.descricao)}</p>` : ''}
            </div>

            <div class="service-meta">
                <span class="service-preco">${formatPreco(s.preco)}</span>
                <span class="service-duracao">⏱️ ${s.duracaoMinutos} min</span>
            </div>

            <button class="btn-primary" data-action="book" data-service-id="${s.id}">
                Agendar →
            </button>
        </article>
    `;
}

/* ============ RATING ============ */

async function loadRating() {
    try {
        const rating = await apiFetch(`/carwashes/${carwashId}/rating`);
        if (rating.total === 0) return;

        const el = document.getElementById('cw-rating');
        el.hidden = false;

        const rounded = Math.round(rating.media);
        document.getElementById('cw-rating-stars').textContent =
            '★'.repeat(rounded) + '☆'.repeat(5 - rounded);

        document.getElementById('cw-rating-text').innerHTML =
            `<strong>${rating.media.toFixed(1)}</strong> · ${rating.total} ${rating.total === 1 ? 'avaliação' : 'avaliações'}`;
    } catch (err) {
        // Silencioso
    }
}

/* ============ REVIEWS ============ */

async function loadReviews() {
    try {
        const data = await apiFetch(`/carwashes/${carwashId}/reviews?page=0&size=20`);
        const listEl = document.getElementById('cw-reviews-list');
        const countEl = document.getElementById('reviews-count');

        if (data.content.length === 0) {
            listEl.innerHTML = '<div class="services-empty">Ainda não há avaliações.</div>';
            countEl.textContent = '';
            return;
        }

        countEl.textContent = data.totalElements === 1
            ? '1 avaliação'
            : `${data.totalElements} avaliações`;

        listEl.innerHTML = data.content.map(renderReview).join('');
    } catch (err) {
        // Silencioso
    }
}

function renderReview(r) {
    const stars = '★'.repeat(r.nota) + '☆'.repeat(5 - r.nota);

    return `
        <article class="review-card">
            <header class="review-header">
                <span class="review-author">${escapeHtml(r.cliente.nome)}</span>
                <span class="review-date">${formatDate(r.dataCriacao)}</span>
            </header>

            <div class="reviews-stars">${stars}</div>

            ${r.comentario ? `
                <p class="review-view-comentario">"${escapeHtml(r.comentario)}"</p>
            ` : ''}

            ${r.respostaDono ? `
                <div class="reply-box">
                    <p class="reply-box-label">Resposta do CarWash</p>
                    <p class="reply-box-text">${escapeHtml(r.respostaDono)}</p>
                </div>
            ` : ''}
        </article>
    `;
}

/* ============ AÇÕES ============ */

function handleServiceAction(event) {
    const btn = event.target.closest('button[data-action="book"]');
    if (!btn) return;

    const serviceId = btn.dataset.serviceId;

    window.location.href = `appointment-new.html?carwashId=${carwashId}&serviceId=${serviceId}`;
}

/* ============ ERRO ============ */

function showError(message) {
    document.getElementById('cw-content').hidden = true;
    document.getElementById('cw-error').hidden = false;
    console.error('Erro ao carregar carwash:', message);
}

/* ============ HELPERS ============ */

function getRoleLabel(roles) {
    if (roles.includes('ADMIN')) return 'Administrador';
    if (roles.includes('PROPRIETARIO')) return 'Proprietário';
    if (roles.includes('FUNCIONARIO')) return 'Funcionário';
    if (roles.includes('CLIENTE')) return 'Cliente';
    return 'Utilizador';
}

function formatTime(t) {
    if (!t) return '—';
    return t.length >= 5 ? t.substring(0, 5) : t;
}

function formatDate(iso) {
    if (!iso) return '';
    const [datePart] = iso.split('T');
    const [yyyy, mm, dd] = datePart.split('-');
    return `${dd}/${mm}/${yyyy}`;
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