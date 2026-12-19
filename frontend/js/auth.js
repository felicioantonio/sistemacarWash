import { apiFetch } from './api.js';
import { setToken, setUser, isAuthenticated } from './store.js';
import { showToast } from './components/toast.js';
import { initValidation, validateAll } from './validation.js';

document.addEventListener('DOMContentLoaded', () => {
    initLogin();
    initRegister();
});

/* ============ LOGIN ============ */

function initLogin() {
    const form = document.getElementById('login-form');
    if (!form) return;

    // Guard: se já tem sessão, vai direto para o dashboard
    if (isAuthenticated()) {
        window.location.replace('dashboard.html');
        return;
    }

    initValidation(form);
    form.addEventListener('submit', handleLoginSubmit);
}

async function handleLoginSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!validateAll(form)) {
        showToast('Verifique os campos assinalados', 'error');
        return;
    }

    const email = document.getElementById('login-email').value.trim();
    const senha = document.getElementById('login-password').value;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A entrar...';

    try {
        const { token, user } = await apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, senha }),
        });

        setToken(token);
        setUser(user);

        showToast(`Bem-vindo, ${user.nome}!`, 'success');
        form.reset();

        setTimeout(() => window.location.replace('dashboard.html'), 800);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/* ============ REGISTO ============ */

function initRegister() {
    const form = document.getElementById('register-form');
    if (!form) return;

    // Guard: se já tem sessão, vai direto para o dashboard
    if (isAuthenticated()) {
        window.location.replace('dashboard.html');
        return;
    }

    initValidation(form);
    form.addEventListener('submit', handleRegisterSubmit);
}

async function handleRegisterSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');

    if (!validateAll(form)) {
        showToast('Verifique os campos assinalados', 'error');
        return;
    }

    const nome = document.getElementById('reg-nome').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const telefone = document.getElementById('reg-telefone').value.trim();
    const senha = document.getElementById('reg-senha').value;
    const role = form.querySelector('input[name="perfil"]:checked').value;

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'A criar conta...';

    try {
        const { token, user } = await apiFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                nome,
                email,
                senha,
                telefone: telefone || null,
                role,
            }),
        });

        setToken(token);
        setUser(user);

        showToast(`Conta criada! Bem-vindo, ${user.nome}!`, 'success');
        form.reset();

        setTimeout(() => window.location.replace('dashboard.html'), 800);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}