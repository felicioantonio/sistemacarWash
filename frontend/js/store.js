const TOKEN_KEY = 'token';
const USER_KEY  = 'user';

/* ===== Token ===== */

export function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

/* ===== Utilizador ===== */

export function setUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getUser() {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
}

/* ===== Sessão ===== */

export function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

export function isAuthenticated() {
    return !!getToken();
}

export function hasRole(role) {
    const user = getUser();
    return user?.roles?.includes(role) ?? false;
}