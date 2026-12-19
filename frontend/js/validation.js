/**
 * Validação visual em tempo real dos campos de formulário.
 * Não substitui a validação do backend — apenas dá feedback imediato.
 */

export function initValidation(form) {
    if (!form) return;

    // 1. Validar todos os campos que já têm valor ao carregar
    validateAll(form);

    // 2. Validar cada campo quando o utilizador sai (blur)
    form.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('blur', () => validateField(input));
        input.addEventListener('input', () => {
            // Se o campo já estava inválido, revalida enquanto escreve
            if (input.dataset.touched === 'true') {
                validateField(input);
            }
        });
    });

    // 3. Validar a senha + confirmar juntos
    const senha = form.querySelector('[name="senha"]');
    const confirmar = form.querySelector('[name="confirmar"]');

    if (senha && confirmar) {
        senha.addEventListener('input', () => {
            if (confirmar.value) validateField(confirmar);
        });
        confirmar.addEventListener('input', () => validateField(confirmar));
    }
}

/**
 * Valida um campo individual. Mostra ou esconde a mensagem de erro.
 * @returns {boolean} true se válido
 */
export function validateField(input) {
    const errorEl = document.getElementById(`${input.id}-error`);
    const isValid = checkFieldValidity(input);

    if (!errorEl) return isValid;

    if (isValid) {
        input.classList.remove('invalid');
        errorEl.textContent = '';
        errorEl.hidden = true;
    } else {
        input.classList.add('invalid');
        errorEl.textContent = getErrorMessage(input);
        errorEl.hidden = false;
    }

    input.dataset.touched = 'true';
    return isValid;
}

/**
 * Valida todos os campos de um form.
 * @returns {boolean} true se todos forem válidos
 */
export function validateAll(form) {
    const inputs = form.querySelectorAll('input, select, textarea');
    let allValid = true;
    inputs.forEach(input => {
        if (input.type === 'radio') return; // radios não têm validação individual
        if (!validateField(input)) allValid = false;
    });
    return allValid;
}

/* ============ Helpers ============ */

function checkFieldValidity(input) {
    // Validação HTML5 nativa
    if (!input.checkValidity()) return false;

    // Regras customizadas
    if (input.name === 'confirmar') {
        const senha = document.getElementById('reg-senha');
        if (senha && input.value !== senha.value) return false;
    }

    return true;
}

function getErrorMessage(input) {
    // Mensagens customizadas por campo
    if (input.validity.valueMissing) {
        return `O campo é obrigatório`;
    }
    if (input.validity.typeMismatch && input.type === 'email') {
        return `Introduza um e-mail válido (ex.: nome@dominio.com)`;
    }
    if (input.validity.tooShort) {
        return `Mínimo ${input.minLength} caracteres`;
    }
    if (input.validity.tooLong) {
        return `Máximo ${input.maxLength} caracteres`;
    }
    if (input.name === 'confirmar') {
        return `As palavras-passe não coincidem`;
    }
    return `Valor inválido`;
}