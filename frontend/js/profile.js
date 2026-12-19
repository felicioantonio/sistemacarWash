import { apiFetch, apiUpload } from './api.js';
import { isAuthenticated, getUser, setUser, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

/* ============ GUARD ============ */

if (!isAuthenticated()) {
    window.location.replace('login.html');
}

const currentUser = getUser();

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = getRoleLabel(currentUser.roles);

    // Logout
    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    // Avatar
    document.getElementById('btn-upload-avatar')
        .addEventListener('click', () => document.getElementById('avatar-file').click());
    document.getElementById('avatar-file')
        .addEventListener('change', handleAvatarFileChange);
    document.getElementById('btn-remove-avatar')
        .addEventListener('click', handleRemoveAvatar);

    // Perfil
    document.getElementById('profile-form')
        .addEventListener('submit', handleProfileSubmit);

    // Senha
    document.getElementById('password-form')
        .addEventListener('submit', handlePasswordSubmit);

    // Carrega dados frescos do backend
    await loadProfile();
}

/* ============ LOAD ============ */

async function loadProfile() {
    try {
        const user = await apiFetch('/users/me');
        setUser(user);
        renderUser(user);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderUser(user) {
    document.getElementById('profile-nome').value = user.nome || '';
    document.getElementById('profile-telefone').value = user.telefone || '';
    document.getElementById('profile-email').value = user.email || '';

    renderAvatar(user.avatarUrl, user.nome);
}

function renderAvatar(avatarUrl, nome) {
    const display = document.getElementById('avatar-display');
    const removeBtn = document.getElementById('btn-remove-avatar');

    if (avatarUrl) {
        display.innerHTML = `<img src="http://localhost:8080${avatarUrl}" alt="Avatar">`;
        removeBtn.hidden = false;
    } else {
        const initial = (nome || '?').charAt(0).toUpperCase();
        display.innerHTML = `<span class="avatar-placeholder">${initial}</span>`;
        removeBtn.hidden = true;
    }
}

/* ============ PROFILE FORM ============ */

async function handleProfileSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('profile-submit');
    const nome = document.getElementById('profile-nome').value.trim();
    const telefone = document.getElementById('profile-telefone').value.trim();

    if (!nome) {
        showToast('O nome é obrigatório', 'error');
        return;
    }

    if (nome.length < 2) {
        showToast('O nome deve ter pelo menos 2 caracteres', 'error');
        return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A guardar...';

    try {
        const updated = await apiFetch('/users/me', {
            method: 'PUT',
            body: JSON.stringify({
                nome,
                telefone: telefone || null,
            }),
        });

        setUser(updated);
        document.getElementById('user-greeting').textContent = `Olá, ${updated.nome}`;
        showToast('Perfil atualizado.', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ AVATAR ============ */

function handleAvatarFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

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

    uploadAvatar(file);
    event.target.value = '';
}

async function uploadAvatar(file) {
    const formData = new FormData();
    formData.append('file', file);

    try {
        const updated = await apiUpload('/users/me/avatar', formData);

        setUser(updated);
        renderAvatar(updated.avatarUrl, updated.nome);
        showToast('Foto de perfil atualizada.', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleRemoveAvatar() {
    const ok = window.confirm('Remover a foto de perfil?');
    if (!ok) return;

    try {
        await apiFetch('/users/me/avatar', { method: 'DELETE' });
        setUser({ ...currentUser, avatarUrl: null });
        renderAvatar(null, currentUser.nome);
        showToast('Foto de perfil removida.', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/* ============ PASSWORD ============ */

async function handlePasswordSubmit(event) {
    event.preventDefault();

    const submitBtn = document.getElementById('password-submit');
    const senhaAtual = document.getElementById('pwd-current').value;
    const novaSenha = document.getElementById('pwd-new').value;
    const confirmar = document.getElementById('pwd-confirm').value;

    if (!senhaAtual || !novaSenha || !confirmar) {
        showToast('Preencha todos os campos', 'error');
        return;
    }

    if (novaSenha.length < 6) {
        showToast('A nova senha deve ter pelo menos 6 caracteres', 'error');
        return;
    }

    if (novaSenha !== confirmar) {
        showToast('As palavras-passe não coincidem', 'error');
        return;
    }

    if (novaSenha === senhaAtual) {
        showToast('A nova senha deve ser diferente da atual', 'error');
        return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A alterar...';

    try {
        await apiFetch('/users/me/password', {
            method: 'PUT',
            body: JSON.stringify({
                senhaAtual,
                novaSenha,
            }),
        });

        showToast('Palavra-passe alterada. Use-a no próximo login.', 'success');
        event.target.reset();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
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