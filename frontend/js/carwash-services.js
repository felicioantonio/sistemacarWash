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

/* ============ CARWASH ID (da URL) ============ */

const urlParams = new URLSearchParams(window.location.search);
const carwashId = urlParams.get('carwashId');

if (!carwashId) {
    showToast('CarWash não especificado', 'error');
    window.location.replace('my-carwashes.html');
}

/* ============ ESTADO ============ */

const state = {
    services: [],
    carwash: null,
    editingId: null,
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Proprietário';

    document.getElementById('btn-new-service')
        .addEventListener('click', () => openCreateModal());

    document.getElementById('services-grid')
        .addEventListener('click', handleCardAction);

    document.getElementById('service-modal')
        .addEventListener('click', handleModalClick);
    document.getElementById('service-form')
        .addEventListener('submit', handleModalSubmit);
    document.addEventListener('keydown', handleKeyDown);

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    // Carrega o carwash (para mostrar o nome) e os serviços
    await loadCarwash();
    await loadServices();
}

/* ============ LOAD ============ */

async function loadCarwash() {
    try {
        const cw = await apiFetch(`/carwashes/${carwashId}`);
        state.carwash = cw;

        document.getElementById('cw-name-breadcrumb').textContent = cw.nome;
        document.getElementById('cw-name-title').textContent = cw.nome;
    } catch (err) {
        showToast('CarWash não encontrado', 'error');
        setTimeout(() => window.location.replace('my-carwashes.html'), 1500);
    }
}

async function loadServices() {
    try {
        // /all → lista todos (inclui inativos) — só o dono
        const services = await apiFetch(`/carwashes/${carwashId}/services/all`);
        state.services = services;
        renderGrid(services);
        renderTotal(services);
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('services-grid').innerHTML =
            '<div class="cw-empty">Erro ao carregar serviços.</div>';
    }
}

/* ============ RENDER ============ */

function renderGrid(services) {
    const grid = document.getElementById('services-grid');

    if (services.length === 0) {
        grid.innerHTML = `
            <div class="cw-empty">
                Ainda não tem serviços registados.<br>
                Clique em <strong>+ Novo Serviço</strong> para começar.
            </div>
        `;
        return;
    }

    grid.innerHTML = services.map(renderCard).join('');
}

function renderCard(s) {
    const statusClass = s.ativo ? 'status--active' : 'status--inactive';
    const statusLabel = s.ativo ? 'Ativo' : 'Inativo';

    return `
        <article class="cw-card ${s.ativo ? '' : 'cw-card--inactive'}">
            <header class="cw-card-header">
                <h3>${escapeHtml(s.nome)}</h3>
                <span class="status ${statusClass}">${statusLabel}</span>
            </header>

            <div class="cw-card-body">
                <div class="svc-preco">${formatPreco(s.preco)}</div>

                <div class="svc-duracao">
                    ⏱️ ${s.duracaoMinutos} min
                </div>

                ${s.descricao ? `
                    <p class="svc-descricao">${escapeHtml(s.descricao)}</p>
                ` : ''}
            </div>

            <footer class="cw-card-footer">
                <button class="btn-ghost" data-action="edit" data-id="${s.id}">
                    ✏️ Editar
                </button>
                <button class="btn-icon" data-action="toggle" data-id="${s.id}"
                        title="${s.ativo ? 'Desativar' : 'Ativar'}">
                    ${s.ativo ? '⏸' : '▶'}
                </button>
                <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${s.id}"
                        title="Remover">🗑</button>
            </footer>
        </article>
    `;
}

function renderTotal(services) {
    const el = document.getElementById('services-total');
    const active = services.filter(s => s.ativo).length;
    const total = services.length;

    if (total === 0) {
        el.textContent = 'Nenhum serviço registado';
    } else if (total === 1) {
        el.textContent = active === 1
            ? '1 serviço ativo'
            : '1 serviço (inativo)';
    } else {
        el.textContent = `${active} de ${total} ${total === 1 ? 'serviço' : 'serviços'} ativos`;
    }
}

/* ============ AÇÕES DOS CARDS ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'edit') {
        const svc = state.services.find(s => s.id === id);
        if (svc) openEditModal(svc);
    } else if (action === 'toggle') {
        handleToggle(id);
    } else if (action === 'delete') {
        handleDelete(id);
    }
}

async function handleToggle(id) {
    try {
        const updated = await apiFetch(
            `/carwashes/${carwashId}/services/${id}/toggle-active`,
            { method: 'PATCH' }
        );
        const msg = updated.ativo
            ? `"${updated.nome}" foi ativado.`
            : `"${updated.nome}" foi desativado.`;
        showToast(msg, 'success');
        loadServices();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleDelete(id) {
    const svc = state.services.find(s => s.id === id);
    if (!svc) return;

    const ok = window.confirm(
        `Remover definitivamente "${svc.nome}"?\n\nEsta ação não pode ser desfeita.`
    );
    if (!ok) return;

    try {
        await apiFetch(`/carwashes/${carwashId}/services/${id}`, {
            method: 'DELETE',
        });
        showToast(`"${svc.nome}" foi removido.`, 'success');
        loadServices();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ MODAL ============ */

function openCreateModal() {
    state.editingId = null;
    document.getElementById('modal-title').textContent = 'Novo Serviço';
    document.getElementById('modal-submit').textContent = 'Criar';

    document.getElementById('svc-nome').value = '';
    document.getElementById('svc-descricao').value = '';
    document.getElementById('svc-preco').value = '';
    document.getElementById('svc-duracao').value = '';

    document.getElementById('service-modal').hidden = false;
    document.getElementById('svc-nome').focus();
}

function openEditModal(svc) {
    state.editingId = svc.id;
    document.getElementById('modal-title').textContent = 'Editar Serviço';
    document.getElementById('modal-submit').textContent = 'Guardar';

    document.getElementById('svc-nome').value = svc.nome || '';
    document.getElementById('svc-descricao').value = svc.descricao || '';
    document.getElementById('svc-preco').value = svc.preco != null ? Number(svc.preco).toFixed(2) : '';
    document.getElementById('svc-duracao').value = svc.duracaoMinutos || '';

    document.getElementById('service-modal').hidden = false;
    document.getElementById('svc-nome').focus();
}

function closeModal() {
    document.getElementById('service-modal').hidden = true;
    state.editingId = null;
}

function handleModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closeModal();
    }
}

function handleKeyDown(event) {
    if (event.key === 'Escape' && !document.getElementById('service-modal').hidden) {
        closeModal();
    }
}

async function handleModalSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('modal-submit');

    const nome = document.getElementById('svc-nome').value.trim();
    const descricao = document.getElementById('svc-descricao').value.trim();
    const precoRaw = document.getElementById('svc-preco').value;
    const duracaoRaw = document.getElementById('svc-duracao').value;

    if (!nome || !precoRaw || !duracaoRaw) {
        showToast('Preencha o nome, preço e duração', 'error');
        return;
    }

    const preco = parseFloat(precoRaw);
    const duracaoMinutos = parseInt(duracaoRaw, 10);

    if (isNaN(preco) || preco <= 0) {
        showToast('O preço deve ser um número positivo', 'error');
        return;
    }

    if (isNaN(duracaoMinutos) || duracaoMinutos <= 0) {
        showToast('A duração deve ser um número positivo', 'error');
        return;
    }

    const isEdit = state.editingId !== null;
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'A guardar...' : 'A criar...';

    const payload = {
        nome,
        descricao: descricao || null,
        preco,
        duracaoMinutos,
    };

    try {
        if (isEdit) {
            await apiFetch(`/carwashes/${carwashId}/services/${state.editingId}`, {
                method: 'PUT',
                body: JSON.stringify(payload),
            });
            showToast('Serviço atualizado.', 'success');
        } else {
            await apiFetch(`/carwashes/${carwashId}/services`, {
                method: 'POST',
                body: JSON.stringify(payload),
            });
            showToast('Serviço criado.', 'success');
        }
        closeModal();
        loadServices();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ HELPERS ============ */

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