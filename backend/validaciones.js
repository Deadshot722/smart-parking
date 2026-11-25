// Funciones de validación (se usan en los controladores). Mismas reglas que en web/lib/validaciones.js.
// Nota: la base de datos ya está protegida contra inyección SQL porque todas las consultas usan
// parámetros (?, $1...). Estas reglas además limitan qué caracteres se aceptan en cada campo.

// El nombre solo puede tener letras (con acentos y ñ) y espacios entre palabras. Sin números ni símbolos.
function validarNombre(nombre) {
    if (typeof nombre !== 'string') return false;
    const limpio = nombre.trim().replace(/\s+/g, ' ');
    return limpio.length >= 2 && limpio.length <= 100 && /^\p{L}+(?: \p{L}+)*$/u.test(limpio);
}

// Correo: un solo @, usuario con letras/números/. _ - +, dominio con al menos un punto (ej. gmail.com).
const REGEX_CORREO = /^[A-Za-z0-9_+-]+(?:\.[A-Za-z0-9_+-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
function validarCorreo(correo) {
    if (typeof correo !== 'string') return false;
    const c = correo.trim();
    return c.length <= 100 && (c.match(/@/g) || []).length === 1 && REGEX_CORREO.test(c);
}

// Contraseña: 8 a 72 caracteres; solo letras sin acento, números y los símbolos . _ - ! ? # *
// Debe tener al menos una letra y un número. No se permiten $ % & ' " ; < > espacios, etc.
const SIMBOLOS_CONTRASENA = '._-!?#*';
const REGEX_CONTRASENA = /^[A-Za-z0-9._\-!?#*]{8,72}$/;
function validarContrasena(contrasena) {
    return (
        typeof contrasena === 'string' &&
        REGEX_CONTRASENA.test(contrasena) &&
        /[A-Za-z]/.test(contrasena) &&
        /\d/.test(contrasena)
    );
}

const ROLES = ['Conductor', 'Operador'];
const validarRol = (rol) => ROLES.includes(rol);

// Hora en formato 24 h "HH:MM" (00:00 a 23:59). Devuelve los minutos desde medianoche o null.
function minutosDeHora(texto) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(texto || '').trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

// Horario del estacionamiento: "24 horas" o "HH:MM - HH:MM" con apertura antes del cierre
// y al menos 1 hora abierto (así no se puede guardar "00:00 - 00:00").
function validarHorario(horario) {
    if (typeof horario !== 'string' || !horario.trim()) return 'El horario es obligatorio';
    if (horario.trim() === '24 horas') return null;
    const m = /^(\d{2}:\d{2}) - (\d{2}:\d{2})$/.exec(horario.trim());
    if (!m) return 'El horario debe tener el formato HH:MM - HH:MM';
    const abre = minutosDeHora(m[1]);
    const cierra = minutosDeHora(m[2]);
    if (abre === null || cierra === null) return 'Las horas deben estar entre 00:00 y 23:59';
    if (cierra <= abre) return 'La hora de cierre debe ser posterior a la de apertura (si abre todo el día marca "24 horas")';
    if (cierra - abre < 60) return 'El estacionamiento debe abrir al menos 1 hora';
    return null;
}

// Dirección: revisión de formato (la existencia real se comprueba en util/geocodificar.js).
// - 10 a 200 caracteres; solo letras, números, espacios y . , # - / °
// - al menos 2 palabras de 3+ letras (calle y colonia/ciudad), más letras que números
// - sin el mismo carácter repetido 4 veces seguidas (ej. "aaaa", "1111", "....")
function validarDireccion(direccion) {
    if (typeof direccion !== 'string') return 'La dirección es obligatoria';
    const d = direccion.trim().replace(/\s+/g, ' ');
    if (d.length < 10) return 'La dirección debe tener al menos 10 caracteres';
    if (d.length > 200) return 'La dirección admite máximo 200 caracteres';
    if (!/^[\p{L}0-9 .,#\-/°]+$/u.test(d)) return 'La dirección solo puede tener letras, números, espacios y . , # - /';
    if (/(.)\1{3,}/u.test(d)) return 'La dirección no puede tener el mismo carácter repetido tantas veces';
    const palabras = d.match(/\p{L}{3,}/gu) || [];
    if (palabras.length < 2) return 'Escribe una dirección completa (calle, número, colonia y ciudad)';
    const letras = (d.match(/\p{L}/gu) || []).length;
    const digitos = (d.match(/\d/g) || []).length;
    if (letras <= digitos) return 'La dirección debe tener más letras que números';
    return null;
}

// RNF-8: la tarjeta debe tener 16 dígitos, vencimiento MM/AA vigente y CVV de 3 dígitos.
function validarTarjeta(numero) {
    return typeof numero === 'string' && /^\d{16}$/.test(numero.replace(/\s/g, ''));
}

function validarVencimiento(texto) {
    if (typeof texto !== 'string') return false;
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(texto.trim());
    if (!m) return false;
    const ahora = new Date();
    const anio = 2000 + Number(m[2]);
    const mes = Number(m[1]);
    return anio > ahora.getFullYear() || (anio === ahora.getFullYear() && mes >= ahora.getMonth() + 1);
}

function validarCVV(cvv) {
    return typeof cvv === 'string' && /^\d{3}$/.test(cvv);
}

function validarFolio(folio) {
    return typeof folio === 'string' && /^[A-Za-z0-9-]{1,20}$/.test(folio.trim());
}

function validarEnteroPositivo(valor) {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0;
}

module.exports = {
    validarNombre,
    validarCorreo,
    validarContrasena,
    SIMBOLOS_CONTRASENA,
    validarRol,
    validarHorario,
    validarDireccion,
    validarTarjeta,
    validarVencimiento,
    validarCVV,
    validarFolio,
    validarEnteroPositivo,
};
