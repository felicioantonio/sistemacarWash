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
    totalPages: 0,
    totalElements: 0,
    payments: [],
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Cliente';

    document.getElementById('btn-prev')
        .addEventListener('click', () => loadPayments(state.page - 1));
    document.getElementById('btn-next')
        .addEventListener('click', () => loadPayments(state.page + 1));

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    loadPayments(0);
}

/* ============ LOAD ============ */

async function loadPayments(page) {
    if (page < 0) return;
    if (state.totalPages > 0 && page >= state.totalPages) return;

    document.getElementById('pay-list').innerHTML =
        '<div class="cw-empty">A carregar…</div>';

    try {
        const data = await apiFetch(`/payments/my?page=${page}&size=${state.size}`);

        state.page = data.page;
        state.totalPages = data.totalPages;
        state.totalElements = data.totalElements;
        state.payments = data.content;

        renderList(data.content);
        renderPagination();
        renderTotal();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('pay-list').innerHTML =
            '<div class="cw-empty">Erro ao carregar pagamentos.</div>';
    }
}

/* ============ RENDER ============ */

function renderList(payments) {
    const listEl = document.getElementById('pay-list');

    if (payments.length === 0) {
        listEl.innerHTML = `
            <div class="cw-empty">
                Ainda não tem pagamentos registados.<br>
                <a href="my-appointments.html" class="btn-primary"
                   style="display:inline-block;margin-top:1rem;text-decoration:none;">
                    Ver os meus agendamentos
                </a>
            </div>
        `;
        return;
    }

    listEl.innerHTML = payments.map(renderCard).join('');
}

function renderCard(p) {
    const statusLabel = formatPaymentStatus(p.status);

    return `
        <article class="payment-card">
            <header class="payment-header">
                <div>
                    <h3>${escapeHtml(p.carwash.nome)}</h3>
                    <span class="payment-ref">${escapeHtml(p.referencia)}</span>
                </div>
                <span class="pay-badge pay-badge--${p.status}">
                    ${statusLabel}
                </span>
            </header>

            <div class="payment-body">
                <div class="payment-field">
                    <span class="payment-field-label">Valor</span>
                    <span class="payment-valor">${formatPreco(p.valor)}</span>
                </div>

                <div class="payment-field">
                    <span class="payment-field-label">Método</span>
                    <span class="payment-method">${formatMethod(p.metodo)}</span>
                </div>

                <div class="payment-field">
                    <span class="payment-field-label">Data do pagamento</span>
                    <span class="payment-field-value">${formatDateTime(p.dataPagamento)}</span>
                </div>

                ${p.dataReembolso ? `
                    <div class="payment-field">
                        <span class="payment-field-label">Reembolsado em</span>
                        <span class="payment-field-value">${formatDateTime(p.dataReembolso)}</span>
                    </div>
                ` : ''}
            </div>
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
    const el = document.getElementById('pay-total');
    const n = state.totalElements;
    el.textContent = n === 1 ? '1 pagamento' : `${n} pagamentos`;
}

/* ============ HELPERS ============ */

function formatPaymentStatus(status) {
    switch (status) {
        case 'PAGO': return 'Pago';
        case 'REEMBOLSADO': return 'Reembolsado';
        default: return status;
    }
}

function formatMethod(method) {
    switch (method) {
        case 'SIMULADO': return '💳 Simulado';
        case 'MPESA': return '📱 M-Pesa';
        case 'EMOLA': return '📱 e-Mola';
        case 'CARD': return '💳 Cartão';
        default: return method;
    }
}

function formatDateTime(iso) {
    if (!iso) return '—';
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