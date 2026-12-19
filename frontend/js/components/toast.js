/**
 * Mostra uma notificação temporária no canto superior direito.
 *
 * @param {string} message - texto a mostrar
 * @param {'success' | 'error' | 'info'} type - tipo visual
 */
export function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    document.body.appendChild(toast);

    // Remove ao fim de 3 segundos (com animação de saída)
    setTimeout(() => {
        toast.classList.add('toast--hiding');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}