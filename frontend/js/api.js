import { getToken } from './store.js';

const BASE_URL = 'http://localhost:8080/api';

/**
 * Faz um pedido HTTP ao backend, já com:
 * - JSON automático (Content-Type + stringify)
 * - token JWT (se existir no localStorage)
 * - tratamento de erro amigável
 */
export async function apiFetch(path, options = {}) {
    const token = getToken();

    const headers = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${path}`, {
        method: options.method || 'GET',
        headers,
        body: options.body,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `Erro ${response.status}`);
    }

    if (response.status === 204) return null;
    return response.json();
}

/**
 * Faz um pedido multipart/form-data (para upload de ficheiros).
 * NÃO define Content-Type — o browser fá-lo-á com o boundary correto.
 */
export async function apiUpload(path, formData, options = {}) {
    const token = getToken();

    const headers = {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
    };

    const response = await fetch(`${BASE_URL}${path}`, {
        method: options.method || 'POST',
        headers,
        body: formData,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || `Erro ${response.status}`);
    }

    if (response.status === 204) return null;
    return response.json();
}