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

/* ============ PARAMS DA URL ============ */

const urlParams = new URLSearchParams(window.location.search);
const carwashId = urlParams.get('carwashId');
const serviceId = urlParams.get('serviceId');

if (!carwashId || !serviceId) {
    showToast('Dados em falta. Volte a escolher um CarWash.', 'error');
    window.location.replace('carwashes.html');
}

/* ============ ESTADO ============ */

const state = {
    carwash: null,
    servico: null,
    date: null,
    selectedSlot: null,
    slots: [],
    availability: null,
};

/* ============ INIT ============ */

document.addEventListener('DOMContentLoaded', init);

async function init() {
    document.getElementById('user-greeting').textContent = `Olá, ${currentUser.nome}`;
    document.getElementById('user-role').textContent = 'Cliente';

    document.getElementById('btn-back')
        .addEventListener('click', () => {
            window.location.href = `carwash-detail.html?id=${carwashId}`;
        });

    document.getElementById('logout-btn')
        .addEventListener('click', () => {
            clearAuth();
            showToast('Sessão terminada. Até breve!', 'success');
            setTimeout(() => window.location.replace('login.html'), 800);
        });

    document.getElementById('date-input')
        .addEventListener('change', handleDateChange);

    document.getElementById('slots-grid')
        .addEventListener('click', handleSlotClick);

    document.getElementById('btn-confirm')
        .addEventListener('click', handleConfirm);

    // Preenche o min do input date (hoje ou amanhã)
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    document.getElementById('date-input').min = toInputDate(tomorrow);

    // Carrega o carwash + serviço em paralelo
    try {
        await Promise.all([loadCarwash(), loadServico()]);
        renderSummary();
    } catch (err) {
        showToast(err.message, 'error');
        setTimeout(() => window.location.href = 'carwashes.html', 1500);
    }
}

/* ============ CARREGAR ============ */

async function loadCarwash() {
    const cw = await apiFetch(`/carwashes/${carwashId}`);
    state.carwash = cw;

    document.getElementById('breadcrumb-carwash').textContent = cw.nome;
    document.getElementById('breadcrumb-carwash').href = `carwash-detail.html?id=${carwashId}`;
}

async function loadServico() {
    // Busca todos os serviços ativos do carwash e filtra pelo ID
    const services = await apiFetch(`/carwashes/${carwashId}/services`);
    const svc = services.find(s => s.id === serviceId);

    if (!svc) {
        throw new Error('Serviço não encontrado neste CarWash');
    }

    state.servico = svc;
}

/* ============ RESUMO ============ */

function renderSummary() {
    document.getElementById('summary-loading').hidden = true;
    document.getElementById('summary-content').hidden = false;

    document.getElementById('sum-carwash-nome').textContent = state.carwash.nome;
    document.getElementById('sum-carwash-endereco').textContent = state.carwash.endereco;
    document.getElementById('sum-servico-nome').textContent = state.servico.nome;
    document.getElementById('sum-servico-duracao').textContent = `${state.servico.duracaoMinutos} minutos`;
    document.getElementById('sum-servico-preco').textContent = formatPreco(state.servico.preco);
}

/* ============ DATA ============ */

async function handleDateChange(event) {
    const date = event.target.value;
    state.date = date;
    state.selectedSlot = null;

    document.getElementById('slots-selected').hidden = true;

    if (!date) {
        document.getElementById('slots-grid').hidden = true;
        document.getElementById('slots-empty').hidden = true;
        document.getElementById('slots-loading').hidden = false;
        document.getElementById('slots-loading').textContent = 'Escolha uma data primeiro.';
        updateConfirmButton();
        return;
    }

    document.getElementById('slots-loading').hidden = false;
    document.getElementById('slots-loading').textContent = 'A carregar horários…';
    document.getElementById('slots-grid').hidden = true;
    document.getElementById('slots-empty').hidden = true;

    try {
        const availability = await apiFetch(
            `/carwashes/${carwashId}/availability?servicoId=${serviceId}&date=${date}`
        );

        state.availability = availability;
        state.slots = availability.availableSlots || [];

        renderSlots();
    } catch (err) {
        showToast(err.message, 'error');
        document.getElementById('slots-loading').hidden = true;
        document.getElementById('slots-empty').hidden = false;
        document.getElementById('slots-empty').textContent = err.message;
    }

    updateConfirmButton();
}

function renderSlots() {
    document.getElementById('slots-loading').hidden = true;

    if (state.slots.length === 0) {
        document.getElementById('slots-grid').hidden = true;
        document.getElementById('slots-empty').hidden = false;
        return;
    }

    document.getElementById('slots-empty').hidden = true;
    document.getElementById('slots-grid').hidden = false;

    document.getElementById('slots-grid').innerHTML = state.slots
        .map(slot => `
            <button type="button"
                    class="slot-btn"
                    data-slot="${slot}">
                ${formatTime(slot)}
            </button>
        `)
        .join('');
}

function handleSlotClick(event) {
    const btn = event.target.closest('button.slot-btn');
    if (!btn) return;

    state.selectedSlot = btn.dataset.slot;

    // Atualiza classes
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('slot-btn--selected'));
    btn.classList.add('slot-btn--selected');

    // Mostra o selecionado
    document.getElementById('slots-selected').hidden = false;
    document.getElementById('slot-selected-value').textContent = formatTime(state.selectedSlot);

    updateConfirmButton();
}

function updateConfirmButton() {
    const btn = document.getElementById('btn-confirm');
    const hint = document.getElementById('confirm-hint');

    const ready = state.date && state.selectedSlot;

    btn.disabled = !ready;

    if (!state.date) {
        hint.textContent = 'Escolha uma data para continuar.';
    } else if (!state.selectedSlot) {
        hint.textContent = 'Escolha um horário disponível.';
    } else {
        hint.textContent = 'Tudo pronto para confirmar.';
    }
}

/* ============ CONFIRMAR ============ */

async function handleConfirm() {
    if (!state.date || !state.selectedSlot) return;

    const btn = document.getElementById('btn-confirm');
    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'A confirmar...';

    const observacoes = document.getElementById('obs-input').value.trim();
    const dataHora = `${state.date}T${state.selectedSlot}`;

    try {
        const appointment = await apiFetch('/appointments', {
            method: 'POST',
            body: JSON.stringify({
                carwashId,
                servicoId: serviceId,
                dataHora,
                observacoes: observacoes || null,
            }),
        });

        showToast(
            `Agendamento criado para ${formatDateTime(appointment.dataHora)}.`,
            'success'
        );

        // Redireciona para "Meus Agendamentos" (M5 — por agora, dashboard)
        setTimeout(() => window.location.href = 'my-appointments.html', 1200);
    } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = originalText;
    }
}

/* ============ HELPERS ============ */

function toInputDate(d) {
    // Date → "YYYY-MM-DD"
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function formatTime(t) {
    // "08:00:00" → "08:00"
    if (!t) return '';
    return t.length >= 5 ? t.substring(0, 5) : t;
}

function formatDateTime(iso) {
    // "2026-12-20T08:00:00" → "20/12/2026 às 08:00"
    if (!iso) return '';
    const [datePart, timePart] = iso.split('T');
    const [yyyy, mm, dd] = datePart.split('-');
    const hhmm = (timePart || '').substring(0, 5);
    return `${dd}/${mm}/${yyyy} às ${hhmm}`;
}

function formatPreco(preco) {
    if (preco == null) return '—';
    return `${Number(preco).toFixed(2)} MZN`;
}