import { apiFetch, apiUpload } from './api.js';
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
    size: 9,
    totalPages: 0,
    totalElements: 0,
    carwashes: [],
    editingId: null,
    photoCarwashId: null,
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Proprietário';

    document.getElementById('btn-new-cw')
        .addEventListener('click', () => openCreateModal());

    document.getElementById('btn-prev')
        .addEventListener('click', () => loadCarwashes(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadCarwashes(state.page + 1));

    document.getElementById('cw-grid')
        .addEventListener('click', handleCardAction);

    document.getElementById('cw-modal')
        .addEventListener('click', handleModalClick);
    document.getElementById('cw-form')
        .addEventListener('submit', handleModalSubmit);
    document.addEventListener('keydown', handleKeyDown);

    // Modal de foto
    document.getElementById('photo-modal')
        .addEventListener('click', handlePhotoModalClick);
    document.getElementById('photo-form')
        .addEventListener('submit', handlePhotoSubmit);
    document.getElementById('photo-file')
        .addEventListener('change', handlePhotoFileChange);
    document.getElementById('btn-remove-photo')
        .addEventListener('click', handleRemovePhoto);

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    loadCarwashes(0);
}

/* ============ LOAD ============ */

async function loadCarwashes(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    document.getElementById('cw-grid').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/carwashes/my?page=${page}&size=${state.size}`);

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
                Ainda não tem CarWashes registados.<br>
                Clique em <strong>+ Novo CarWash</strong> para começar.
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
        <article class="cw-card ${cw.ativo ? '' : 'cw-card--inactive'}">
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

            <footer class="cw-card-footer">
                <button class="btn-ghost" data-action="photo" data-id="${cw.id}">
                    📷 Foto
                </button>
                <button class="btn-ghost" data-action="edit" data-id="${cw.id}">
                    ✏️ Editar
                </button>
                <button class="btn-ghost" data-action="services" data-id="${cw.id}">
                    🧾 Serviços
                </button>
                <button class="btn-icon" data-action="toggle" data-id="${cw.id}"
                        title="${cw.ativo ? 'Desativar' : 'Ativar'}">
                    ${cw.ativo ? '⏸' : '▶'}
                </button>
                <button class="btn-icon btn-icon--danger" data-action="delete" data-id="${cw.id}"
                        title="Remover">🗑</button>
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
    el.textContent = n === 1
        ? '1 CarWash registado'
        : `${n} CarWashes registados`;
}

/* ============ AÇÕES DOS CARDS ============ */

function handleCardAction(event) {
    const btn = event.target.closest('button[data-action]');
    if (!btn || btn.disabled) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'edit') {
        const cw = state.carwashes.find(c => c.id === id);
        if (cw) openEditModal(cw);
    } else if (action === 'toggle') {
        handleToggle(id);
    } else if (action === 'delete') {
        handleDelete(id);
    } else if (action === 'services') {
        window.location.href = `carwash-services.html?carwashId=${id}`;
    } else if (action === 'photo') {
        const cw = state.carwashes.find(c => c.id === id);
        if (cw) openPhotoModal(cw);
    }
}

async function handleToggle(id) {
    try {
        const updated = await apiFetch(`/carwashes/${id}/toggle-active`, {
            method: 'PATCH',
        });
        const msg = updated.ativo
            ? `${updated.nome} foi ativado.`
            : `${updated.nome} foi desativado.`;
        showToast(msg, 'success');
        loadCarwashes(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleDelete(id) {
    const cw = state.carwashes.find(c => c.id === id);
    if (!cw) return;

    const ok = window.confirm(
        `Remover definitivamente "${cw.nome}"?\n\nOs serviços associados também serão removidos.\n\nEsta ação não pode ser desfeita.`
    );
    if (!ok) return;

    try {
        await apiFetch(`/carwashes/${id}`, { method: 'DELETE' });
        showToast(`${cw.nome} foi removido.`, 'success');
        loadCarwashes(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ MODAL CARWASH ============ */

function openCreateModal() {
    state.editingId = null;
    document.getElementById('modal-title').textContent = 'Novo CarWash';
    document.getElementById('modal-submit').textContent = 'Criar';

    document.getElementById('cw-nome').value = '';
    document.getElementById('cw-endereco').value = '';
    document.getElementById('cw-telefone').value = '';
    document.getElementById('cw-descricao').value = '';
    document.getElementById('cw-hora-abertura').value = '08:00';
    document.getElementById('cw-hora-fecho').value = '18:00';

    document.getElementById('cw-modal').hidden = false;
    document.getElementById('cw-nome').focus();
}

function openEditModal(cw) {
    state.editingId = cw.id;
    document.getElementById('modal-title').textContent = 'Editar CarWash';
    document.getElementById('modal-submit').textContent = 'Guardar';

    document.getElementById('cw-nome').value = cw.nome || '';
    document.getElementById('cw-endereco').value = cw.endereco || '';
    document.getElementById('cw-telefone').value = cw.telefone || '';
    document.getElementById('cw-descricao').value = cw.descricao || '';
    document.getElementById('cw-hora-abertura').value = toInputTime(cw.horaAbertura);
    document.getElementById('cw-hora-fecho').value = toInputTime(cw.horaFecho);

    document.getElementById('cw-modal').hidden = false;
    document.getElementById('cw-nome').focus();
}

function closeModal() {
    document.getElementById('cw-modal').hidden = true;
    state.editingId = null;
}

function handleModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closeModal();
    }
}

function handleKeyDown(event) {
    if (!document.getElementById('cw-modal').hidden && event.key === 'Escape') {
        closeModal();
    }
    if (!document.getElementById('photo-modal').hidden && event.key === 'Escape') {
        closePhotoModal();
    }
}

async function handleModalSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('modal-submit');

    const nome = document.getElementById('cw-nome').value.trim();
    const endereco = document.getElementById('cw-endereco').value.trim();
    const telefone = document.getElementById('cw-telefone').value.trim();
    const descricao = document.getElementById('cw-descricao').value.trim();
    const horaAbertura = document.getElementById('cw-hora-abertura').value;
    const horaFecho = document.getElementById('cw-hora-fecho').value;

    if (!nome || !endereco || !horaAbertura || !horaFecho) {
        showToast('Preencha os campos obrigatórios', 'error');
        return;
    }

    if (horaAbertura >= horaFecho) {
        showToast('A hora de abertura deve ser anterior à hora de fecho', 'error');
        return;
    }

    const isEdit = state.editingId !== null;
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'A guardar...' : 'A criar...';

    const payload = {
        nome,
        endereco,
        descricao: descricao || null,
        telefone: telefone || null,
        horaAbertura,
        horaFecho,
    };

    try {
        if (isEdit) {
            await apiFetch(`/carwashes/${state.editingId}`, {
                method: 'PUT',
                body: JSON.stringify(payload),
            });
            showToast('CarWash atualizado.', 'success');
        } else {
            await apiFetch('/carwashes', {
                method: 'POST',
                body: JSON.stringify(payload),
            });
            showToast('CarWash criado.', 'success');
        }
        closeModal();
        loadCarwashes(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ MODAL FOTO ============ */

function openPhotoModal(cw) {
    state.photoCarwashId = cw.id;

    document.getElementById('photo-modal-title').textContent =
        `Foto de ${cw.nome}`;

    // Reset do formulário
    const fileInput = document.getElementById('photo-file');
    fileInput.value = '';

    document.getElementById('photo-preview-wrap').hidden = true;
    document.getElementById('photo-preview').src = '';

    // Botão "Remover foto atual" só aparece se já tem foto
    document.getElementById('photo-current-wrap').hidden = !cw.fotoUrl;

    document.getElementById('photo-modal').hidden = false;
    fileInput.focus();
}

function closePhotoModal() {
    document.getElementById('photo-modal').hidden = true;
    state.photoCarwashId = null;
}

function handlePhotoModalClick(event) {
    if (event.target.dataset.closeModal !== undefined) {
        closePhotoModal();
    }
}

function handlePhotoFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
        document.getElementById('photo-preview-wrap').hidden = true;
        return;
    }

    // Validação básica no cliente
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
        showToast('Formato não suportado (use JPG, PNG ou WebP)', 'error');
        event.target.value = '';
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        showToast('Imagem demasiado grande (máx 5 MB)', 'error');
        event.target.value = '';
        return;
    }

    // Preview com FileReader
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = document.getElementById('photo-preview');
        img.src = e.target.result;
        document.getElementById('photo-preview-wrap').hidden = false;
    };
    reader.readAsDataURL(file);
}

async function handlePhotoSubmit(event) {
    event.preventDefault();

    const fileInput = document.getElementById('photo-file');
    const file = fileInput.files?.[0];

    if (!file) {
        showToast('Escolha uma imagem', 'error');
        return;
    }

    const submitBtn = document.getElementById('photo-submit');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A enviar...';

    try {
        const formData = new FormData();
        formData.append('file', file);

        await apiUpload(`/carwashes/${state.photoCarwashId}/photo`, formData);

        showToast('Foto atualizada.', 'success');
        closePhotoModal();
        loadCarwashes(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

async function handleRemovePhoto() {
    if (!state.photoCarwashId) return;

    const ok = window.confirm('Remover a foto atual deste CarWash?');
    if (!ok) return;

    try {
        await apiFetch(`/carwashes/${state.photoCarwashId}/photo`, {
            method: 'DELETE',
        });
        showToast('Foto removida.', 'success');
        closePhotoModal();
        loadCarwashes(state.page);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ HELPERS ============ */

function formatTime(t) {
    if (!t) return '—';
    return t.length >= 5 ? t.substring(0, 5) : t;
}

function toInputTime(t) {
    if (!t) return '';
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