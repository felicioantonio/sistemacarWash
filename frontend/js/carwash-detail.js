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

    // Carrega o carwash + serviços em paralelo
    try {
        await Promise.all([
            loadCarwash(),
            loadServices(),
        ]);
    } catch (err) {
        showError(err.message);
    }
}

/* ============ CARREGAR CARWASH ============ */

async function loadCarwash() {
    const cw = await apiFetch(`/carwashes/${carwashId}`);

    document.getElementById('cw-name-breadcrumb').textContent = cw.nome;

    // Hero (foto ou placeholder)
    const hero = document.getElementById('cw-hero');
    if (cw.fotoUrl) {
        hero.innerHTML = `<img src="http://localhost:8080${cw.fotoUrl}"
                              alt="Foto de ${escapeHtml(cw.nome)}">`;
    } else {
        hero.classList.add('cw-detail-hero--empty');
        hero.innerHTML = 'Sem foto';
    }

    // Título + endereço
    document.getElementById('cw-title').textContent = cw.nome;
    document.getElementById('cw-address').textContent = cw.endereco;

    // Status
    const statusEl = document.getElementById('cw-status');
    statusEl.textContent = cw.ativo ? 'Ativo' : 'Inativo';
    statusEl.classList.add(cw.ativo ? 'status--active' : 'status--inactive');

    // Horário
    document.getElementById('cw-hours').textContent =
        `${formatTime(cw.horaAbertura)} — ${formatTime(cw.horaFecho)}`;

    // Telefone (se existir)
    if (cw.telefone) {
        document.getElementById('cw-phone').textContent = cw.telefone;
        document.getElementById('info-phone').hidden = false;
    }

    // Descrição (se existir)
    if (cw.descricao) {
        document.getElementById('cw-descricao').textContent = cw.descricao;
        document.getElementById('cw-desc-section').hidden = false;
    }

    // Mostra o conteúdo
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

    // Delegação de eventos: "Agendar" nos cards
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

/* ============ AÇÕES ============ */

function handleServiceAction(event) {
    const btn = event.target.closest('button[data-action="book"]');
    if (!btn) return;

    const serviceId = btn.dataset.serviceId;

    // Navega para a página de agendamento com o carwashId e serviceId na URL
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