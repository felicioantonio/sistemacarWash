import { getUser, isAuthenticated, clearAuth } from './store.js';
import { showToast } from './components/toast.js';

// ===== GUARD: sem token → login =====
if (!isAuthenticated()) {
    window.location.replace('login.html');
}

document.addEventListener('DOMContentLoaded', init);

function init() {
    const user = getUser();
    if (!user) {
        clearAuth();
        window.location.replace('login.html');
        return;
    }

    renderUserInfo(user);
    renderModules(user);
    initLogout();
}

/* ============ Render do utilizador ============ */

function renderUserInfo(user) {
    document.getElementById('user-greeting').textContent = `Olá, ${user.nome}`;

    const roleLabel = getRoleLabel(user.roles);
    const roleBadge = document.getElementById('user-role');
    roleBadge.textContent = roleLabel;

    document.getElementById('welcome-title').textContent = `Bem-vindo, ${user.nome}!`;
    document.getElementById('welcome-subtitle').textContent = getWelcomeSubtitle(user.roles);
}

function getRoleLabel(roles) {
    if (roles.includes('ADMIN')) return 'Administrador';
    if (roles.includes('PROPRIETARIO')) return 'Proprietário';
    if (roles.includes('CLIENTE')) return 'Cliente';
    if (roles.includes('FUNCIONARIO')) return 'Funcionário';
    return 'Utilizador';
}

function getWelcomeSubtitle(roles) {
    if (roles.includes('ADMIN')) {
        return 'Gerir utilizadores, relatórios e configurações da plataforma.';
    }
    if (roles.includes('PROPRIETARIO')) {
        return 'Gerir os seus CarWashes, serviços e agendamentos.';
    }
    if (roles.includes('FUNCIONARIO')) {
        return 'Ver e gerir os agendamentos do seu CarWash.';
    }
    if (roles.includes('CLIENTE')) {
        return 'Encontrar CarWashes e agendar serviços.';
    }
    return 'Bem-vindo à SmartWash.';
}

/* ============ Módulos ============ */

function getPerfilModule() {
    return {
        title: 'Perfil',
        description: 'Editar os seus dados pessoais e palavra-passe.',
        status: 'available',
        statusLabel: 'Disponível',
        href: 'profile.html',
    };
}

function renderModules(user) {
    const grid = document.getElementById('modules-grid');
    const modules = getModulesForUser(user.roles);

    grid.innerHTML = modules
        .map(m => {
            const inner = `
                <header>
                    <h3>${m.title}</h3>
                    <span class="module-status">${m.statusLabel}</span>
                </header>
                <p>${m.description}</p>
            `;

            if (m.href) {
                return `<a class="module-card module-card--link" href="${m.href}" data-status="${m.status}">${inner}</a>`;
            }
            return `<article class="module-card" data-status="${m.status}">${inner}</article>`;
        })
        .join('');
}

function getModulesForUser(roles) {
    if (roles.includes('ADMIN')) {
        return [
            {
                title: 'Utilizadores',
                description: 'Criar, editar e desativar contas de utilizadores.',
                status: 'available',
                statusLabel: 'Disponível',
                href: 'admin-users.html',
            },
            {
    title: 'Relatórios',
    description: 'Serviços realizados, receitas e estatísticas.',
    status: 'available',
    statusLabel: 'Disponível',
    href: 'admin-reports.html',
},
            {
                title: 'Configurações',
                description: 'Parâmetros globais do sistema.',
                status: 'soon',
                statusLabel: 'Em breve',
            },
            getPerfilModule(),
        ];
    }

    if (roles.includes('PROPRIETARIO')) {
        return [
            {
                title: 'Meus CarWashes',
                description: 'Registar e gerir os seus estabelecimentos, serviços e horários.',
                status: 'available',
                statusLabel: 'Disponível',
                href: 'my-carwashes.html',
            },
            {
                title: 'Agendamentos',
                description: 'Aceitar, rejeitar e concluir agendamentos.',
                status: 'available',
                statusLabel: 'Disponível',
                href: 'appointments-manage.html',
            },
            {
                title: 'Avaliações',
                description: 'Ver as avaliações dos seus CarWashes e responder aos clientes.',
                status: 'available',
                statusLabel: 'Disponível',
                href: 'reviews-manage.html',
            },
            getPerfilModule(),
        ];
    }

    if (roles.includes('FUNCIONARIO')) {
        return [
            {
                title: 'Agendamentos',
                description: 'Ver os agendamentos do seu CarWash.',
                status: 'soon',
                statusLabel: 'Em breve',
            },
            getPerfilModule(),
        ];
    }

    // CLIENTE (default)
       
    return [
        {
            title: 'Pesquisar CarWash',
            description: 'Encontrar estabelecimentos e ver serviços disponíveis.',
            status: 'available',
            statusLabel: 'Disponível',
            href: 'carwashes.html',
        },
        {
            title: 'Meus Agendamentos',
            description: 'Ver o histórico e o estado dos pedidos.',
            status: 'available',
            statusLabel: 'Disponível',
            href: 'my-appointments.html',
        },
        {
            title: 'Meus Pagamentos',
            description: 'Histórico de pagamentos e reembolsos.',
            status: 'available',
            statusLabel: 'Disponível',
            href: 'my-payments.html',
        },
        getPerfilModule(),
    ];
}

/* ============ Logout ============ */

function initLogout() {
    const btn = document.getElementById('logout-btn');
    if (!btn) return;

    btn.addEventListener('click', () => {
        clearAuth();
        showToast('Sessão terminada. Até breve!', 'success');
        setTimeout(() => window.location.replace('login.html'), 800);
    });
}
