import { apiFetch } from './api.js';
import { isAuthenticated, getUser, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();

/* ============ ESTADO ============ */

const state = {
    page: 0,
    size: 12,
    search: '',
    totalPages: 0,
    totalElements: 0,
    carwashes: [],
};

let searchDebounceTimer = null;

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = getRoleLabel(currentUser.roles);

    document.getElementById('filter-search')
        .addEventListener('input', handleSearchInput);

    document.getElementById('btn-clear-search')
        .addEventListener('click', handleClearSearch);

    document.getElementById('btn-prev')
        .addEventListener('click', () => loadCarwashes(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadCarwashes(state.page + 1));

    document.getElementById('cw-grid')
        .addEventListener('click', handleCardAction);

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    loadCarwashes(0);
}

/* ============ PESQUISA ============ */

function handleSearchInput(event) {
    const value = event.target.value.trim();

    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
        state.search = value;
        loadCarwashes(0);
    }, 400);
}

function handleClearSearch() {
    document.getElementById('filter-search').value = '';
    state.search = '';
    loadCarwashes(0);
}

/* ============ LOAD ============ */

async function loadCarwashes(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    const params = new URLSearchParams();
    params.set('page', page);
    params.set('size', state.size);
    if (state.search) params.set('search', state.search);

    document.getElementById('cw-grid').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/carwashes?${params.toString()}`);

        state.page = data.page;
        state.totalPages = data.totalPages;
        state.totalElements = data.totalElements;
        state.carwashes = data.content;

        renderGrid(data.content);
        renderPagination();
        renderTotal();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('cw-grid').innerHTML =
            '<div class="cw-empty">Erro ao carregar CarWashes.</div>';
    }
}

/* ============ RENDER ============ */

function renderGrid(carwashes) {
    const grid = document.getElementById('cw-grid');

    if (carwashes.length === 0) {
        grid.innerHTML = `
            <div class="cw-empty">
                Nenhum CarWash encontrado.
                ${state.search ? `<br>Tente outra pesquisa.` : ''}
            </div>
        `;
        return;
    }

    grid.innerHTML = carwashes.map(renderCard).join('');
}

function renderCard(cw) {
    const statusClass = cw.ativo ? 'status--active' : 'status--inactive';
    const statusLabel = cw.ativo ? 'Ativo' : 'Inativo';
    const hasPhoto = !!cw.fotoUrl;

    return `
        <article class="cw-card cw-card--client">
            ${hasPhoto ? `
                <div class="cw-card-photo">
                    <img src="http://localhost:8080${cw.fotoUrl}"
                         alt="Foto de ${escapeHtml(cw.nome)}">
                </div>
            ` : `
                <div class="cw-card-photo cw-card-photo--empty">
                    Sem foto
                </div>
            `}

            <header class="cw-card-header">
                <h3>${escapeHtml(cw.nome)}</h3>
                <span class="status ${statusClass}">${statusLabel}</span>
            </header>

            <div class="cw-card-body">
                <div class="cw-meta">
                    📍 <span>${escapeHtml(cw.endereco)}</span>
                </div>

                <div class="cw-meta">
                    🕒 <span>${formatTime(cw.horaAbertura)} — ${formatTime(cw.horaFecho)}</span>
                </div>

                ${cw.telefone ? `
                    <div class="cw-meta">
                        📞 <span>${escapeHtml(cw.telefone)}</span>
                    </div>
                ` : ''}

                ${cw.descricao ? `
                    <p class="cw-descricao">${escapeHtml(cw.descricao)}</p>
                ` : ''}
            </div>

            <footer class="cw-card-footer cw-card-footer--client">
                <button class="btn-primary" data-action="details" data-id="${cw.id}">
                    Ver detalhes →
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
    const el = document.getElementById('cw-total');
    const n = state.totalElements;

    if (state.search) {
        el.textContent = n === 1
            ? `1 resultado para "${state.search}"`
            : `${n} resultados para "${state.search}"`;
    } else {
        el.textContent = n === 1
            ? '1 CarWash disponível'
            : `${n} CarWashes disponíveis`;
    }
}

/* ============ AÇÕES ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'details') {
        window.location.href = `carwash-detail.html?id=${id}`;
    }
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

function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}