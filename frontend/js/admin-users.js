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

/* ============ ESTADO ============ */

const state = {
    page: 0,
    size: 10,
    search: '',
    role: '',
    ativo: '',
    totalPages: 0,
    totalElements: 0,
    users: [],              // utilizadores da página atual
    editingUserId: null,    // null = modo criar; UUID = modo editar
};

let searchDebounceTimer = null;

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Administrador';

    // Filtros
    document.getElementById('filter-search')
        .addEventListener('input', handleSearchInput);
    document.getElementById('filter-role')
        .addEventListener('change', handleFilterChange);
    document.getElementById('filter-ativo')
        .addEventListener('change', handleFilterChange);
    document.getElementById('btn-clear-filters')
        .addEventListener('click', handleClearFilters);

    // Paginação
    document.getElementById('btn-prev')
        .addEventListener('click', () => loadUsers(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadUsers(state.page + 1));

    // Botão "Novo"
    document.getElementById('btn-new-user')
        .addEventListener('click', () => openCreateModal());

    // Ações nas linhas (delegação de eventos)
    document.getElementById('users-tbody')
        .addEventListener('click', handleRowAction);

    // Modal
    document.getElementById('user-modal')
        .addEventListener('click', handleModalClick);
    document.getElementById('user-form')
        .addEventListener('submit', handleModalSubmit);
    document.addEventListener('keydown', handleKeyDown);

    // Logout
    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    // Carrega
    loadUsers(0);
}

/* ============ FILTROS ============ */

function handleSearchInput(event) {
    const value = event.target.value.trim();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
        state.search = value;
        loadUsers(0);
    }, 400);
}

function handleFilterChange() {
    state.role = document.getElementById('filter-role').value;
    state.ativo = document.getElementById('filter-ativo').value;
    loadUsers(0);
}

function handleClearFilters() {
    document.getElementById('filter-search').value = '';
    document.getElementById('filter-role').value = '';
    document.getElementById('filter-ativo').value = '';
    state.search = '';
    state.role = '';
    state.ativo = '';
    loadUsers(0);
}

/* ============ LOAD ============ */

async function loadUsers(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    const params = new URLSearchParams();
    params.set('page', page);
    params.set('size', state.size);
    if (state.search) params.set('search', state.search);
    if (state.role) params.set('role', state.role);
    if (state.ativo !== '') params.set('ativo', state.ativo);

    document.getElementById('users-tbody').innerHTML =
        '<tr><td colspan="6" class="table-empty">A carregar…</td></tr>';

    try {
        const data = await apiFetch(`/admin/users?${params.toString()}`);

        state.page = data.page;
        state.totalPages = data.totalPages;
        state.totalElements = data.totalElements;
        state.users = data.content;

        renderTable(data.content);
        renderPagination();
        renderTotal();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('users-tbody').innerHTML =
            '<tr><td colspan="6" class="table-empty">Erro ao carregar utilizadores.</td></tr>';
    }
}

/* ============ RENDER ============ */

function renderTable(users) {
    const tbody = document.getElementById('users-tbody');

    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="table-empty">
                    Nenhum utilizador encontrado.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = users.map(renderRow).join('');
}

function renderRow(user) {
    const rolesBadges = user.roles
        .map(r => `<span class="badge badge--${r.toLowerCase()}">${roleLabel(r)}</span>`)
        .join('');

    const statusClass = user.ativo ? 'status--active' : 'status--inactive';
    const statusLabel = user.ativo ? 'Ativo' : 'Inativo';
    const isSelf = user.id === currentUser.id;

    return `
        <tr>
            <td data-label="Utilizador">
                <div class="user-cell">
                    <strong>${escapeHtml(user.nome)}</strong>
                    <span>${escapeHtml(user.email)}</span>
                </div>
            </td>
            <td data-label="Telefone">${escapeHtml(user.telefone || '—')}</td>
            <td data-label="Roles">${rolesBadges}</td>
            <td data-label="Estado">
                <span class="status ${statusClass}">${statusLabel}</span>
            </td>
            <td data-label="Registo">${formatDate(user.dataRegisto)}</td>
            <td data-label="Ações" class="actions-cell">
                <button class="btn-icon" data-action="edit" data-id="${user.id}"
                        title="Editar">✏️</button>
                <button class="btn-icon" data-action="toggle" data-id="${user.id}"
                        title="${user.ativo ? 'Desativar' : 'Ativar'}"
                        ${isSelf ? 'disabled' : ''}>${user.ativo ? '⏸' : '▶'}</button>
                <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${user.id}"
                        title="Remover"
                        ${isSelf ? 'disabled' : ''}>🗑</button>
            </td>
        </tr>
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
    const el = document.getElementById('users-total');
    const n = state.totalElements;
    el.textContent = n === 1
        ? '1 utilizador encontrado'
        : `${n} utilizadores encontrados`;
}

/* ============ AÇÕES NAS LINHAS ============ */

function handleRowAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'edit') {
        const user = state.users.find(u => u.id === id);
        if (user) openEditModal(user);
    } else if (action === 'toggle') {
        handleToggle(id);
    } else if (action === 'delete') {
        handleDelete(id);
    }
}

async function handleToggle(id) {
    try {
        const updated = await apiFetch(`/admin/users/${id}/toggle-active`, {
            method: 'PATCH',
        });
        const msg = updated.ativo
            ? `${updated.nome} foi ativado.`
            : `${updated.nome} foi desativado.`;
        showToast(msg, 'success');
        loadUsers(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleDelete(id) {
    const user = state.users.find(u => u.id === id);
    if (!user) return;

    const ok = window.confirm(
        `Remover definitivamente "${user.nome}" (${user.email})?\n\nEsta ação não pode ser desfeita.`
    );
    if (!ok) return;

    try {
        await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });
        showToast(`${user.nome} foi removido.`, 'success');
        loadUsers(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ MODAL ============ */

function openCreateModal() {
    state.editingUserId = null;
    document.getElementById('modal-title').textContent = 'Novo utilizador';
    document.getElementById('modal-submit').textContent = 'Criar';

    // Mostra o campo de senha e marca como obrigatório
    const senhaField = document.getElementById('modal-senha-field');
    const senhaInput = document.getElementById('modal-senha');
    senhaField.hidden = false;
    senhaInput.required = true;
    senhaInput.value = '';

    // Limpa os outros campos
    document.getElementById('modal-nome').value = '';
    document.getElementById('modal-email').value = '';
    document.getElementById('modal-telefone').value = '';
    document.querySelectorAll('input[name="roles"]').forEach(cb => cb.checked = false);

    document.getElementById('user-modal').hidden = false;
    document.getElementById('modal-nome').focus();
}

function openEditModal(user) {
    state.editingUserId = user.id;
    document.getElementById('modal-title').textContent = 'Editar utilizador';
    document.getElementById('modal-submit').textContent = 'Guardar';

    // Esconde o campo de senha (não é editável)
    const senhaField = document.getElementById('modal-senha-field');
    const senhaInput = document.getElementById('modal-senha');
    senhaField.hidden = true;
    senhaInput.required = false;
    senhaInput.value = '';

    // Preenche os campos
    document.getElementById('modal-nome').value = user.nome || '';
    document.getElementById('modal-email').value = user.email || '';
    document.getElementById('modal-telefone').value = user.telefone || '';
    document.querySelectorAll('input[name="roles"]').forEach(cb => {
        cb.checked = user.roles.includes(cb.value);
    });

    document.getElementById('user-modal').hidden = false;
    document.getElementById('modal-nome').focus();
}

function closeModal() {
    document.getElementById('user-modal').hidden = true;
    state.editingUserId = null;
}

function handleModalClick(event) {
    // Fechar se clicou no backdrop, no X ou em Cancelar
    if (event.target.dataset.closeModal !== undefined) {
        closeModal();
    }
}

function handleKeyDown(event) {
    if (event.key === 'Escape' && !document.getElementById('user-modal').hidden) {
        closeModal();
    }
}

async function handleModalSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = document.getElementById('modal-submit');

    const nome = document.getElementById('modal-nome').value.trim();
    const email = document.getElementById('modal-email').value.trim();
    const telefone = document.getElementById('modal-telefone').value.trim();
    const senha = document.getElementById('modal-senha').value;

    const roles = Array.from(document.querySelectorAll('input[name="roles"]:checked'))
        .map(cb => cb.value);

    if (!nome || !email) {
        showToast('Preencha o nome e o e-mail', 'error');
        return;
    }
    if (roles.length === 0) {
        showToast('Selecione pelo menos uma role', 'error');
        return;
    }

    const isEdit = state.editingUserId !== null;
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'A guardar...' : 'A criar...';

    try {
        if (isEdit) {
            await apiFetch(`/admin/users/${state.editingUserId}`, {
                method: 'PUT',
                body: JSON.stringify({ nome, email, telefone: telefone || null, roles }),
            });
            showToast('Utilizador atualizado.', 'success');
        } else {
            if (!senha || senha.length < 6) {
                showToast('A senha deve ter pelo menos 6 caracteres', 'error');
                return;
            }
            await apiFetch('/admin/users', {
                method: 'POST',
                body: JSON.stringify({ nome, email, senha, telefone: telefone || null, roles }),
            });
            showToast('Utilizador criado.', 'success');
        }
        closeModal();
        loadUsers(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ HELPERS ============ */

function roleLabel(role) {
    switch (role) {
        case 'ADMIN': return 'Administrador';
        case 'PROPRIETARIO': return 'Proprietário';
        case 'FUNCIONARIO': return 'Funcionário';
        case 'CLIENTE': return 'Cliente';
        default: return role;
    }
}

function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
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