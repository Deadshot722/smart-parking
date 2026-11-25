// Mismas reglas que valida el backend (backend/validaciones.js).

// Quita mientras se escribe todo lo que no sea letra (números, símbolos) y deja solo espacios simples.
export function soloLetras(texto) {
  return String(texto || '').replace(/[^\p{L} ]/gu, '').replace(/ {2,}/g, ' ');
}

// Solo letras (con acentos y ñ) y espacios entre palabras: sin números ni símbolos.
export function validarNombre(nombre) {
  const limpio = String(nombre || '').trim().replace(/\s+/g, ' ');
  return limpio.length >= 2 && limpio.length <= 100 && /^\p{L}+(?: \p{L}+)*$/u.test(limpio);
}

// ---------- Correo ----------
// Mientras se escribe: quita espacios y caracteres no válidos, y deja un solo @.
export function limpiarCorreo(texto) {
  const t = String(texto || '').replace(/[^A-Za-z0-9._+\-@]/g, '');
  const i = t.indexOf('@');
  return i === -1 ? t : t.slice(0, i + 1) + t.slice(i + 1).replace(/@/g, '');
}

const REGEX_CORREO = /^[A-Za-z0-9_+-]+(?:\.[A-Za-z0-9_+-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export function validarCorreo(correo) {
  const c = String(correo || '').trim();
  return c.length <= 100 && (c.match(/@/g) || []).length === 1 && REGEX_CORREO.test(c);
}

export const DOMINIOS_COMUNES = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com'];

// ---------- Contraseña ----------
// Solo letras sin acento, números y estos símbolos. No se permiten $ % & ' " ; < > ni espacios.
export const SIMBOLOS_CONTRASENA = '._-!?#*';
export const limpiarContrasena = (texto) => String(texto || '').replace(/[^A-Za-z0-9._\-!?#*]/g, '').slice(0, 72);

export function validarContrasena(contrasena) {
  return (
    typeof contrasena === 'string' &&
    /^[A-Za-z0-9._\-!?#*]{8,72}$/.test(contrasena) &&
    /[A-Za-z]/.test(contrasena) &&
    /\d/.test(contrasena)
  );
}

// ---------- Horario del estacionamiento ----------
const minutosDeHora = (h) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(h || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// Devuelve el texto de error o null. abre/cierra vienen de <input type="time"> ("HH:MM").
export function validarHoras(abre, cierra, todoElDia) {
  if (todoElDia) return null;
  if (!abre || !cierra) return 'Escribe la hora de apertura y la de cierre.';
  const a = minutosDeHora(abre);
  const c = minutosDeHora(cierra);
  if (a === null || c === null) return 'Las horas deben estar entre 00:00 y 23:59.';
  if (c <= a) return 'La hora de cierre debe ser posterior a la de apertura. Si abre todo el día marca "Abierto 24 horas".';
  if (c - a < 60) return 'El estacionamiento debe abrir al menos 1 hora.';
  return null;
}

export const armarHorario = (abre, cierra, todoElDia) => (todoElDia ? '24 horas' : `${abre} - ${cierra}`);

// "07:00 - 23:00" -> { abre: '07:00', cierra: '23:00', todoElDia: false }
export function separarHorario(horario) {
  if (horario === '24 horas') return { abre: '', cierra: '', todoElDia: true };
  const m = /^(\d{2}:\d{2}) - (\d{2}:\d{2})$/.exec(String(horario || ''));
  return m ? { abre: m[1], cierra: m[2], todoElDia: false } : { abre: '', cierra: '', todoElDia: false };
}

// ---------- Dirección (formato; el backend además comprueba que exista en el mapa) ----------
export function validarDireccion(direccion) {
  const d = String(direccion || '').trim().replace(/\s+/g, ' ');
  if (d.length < 10) return 'La dirección debe tener al menos 10 caracteres.';
  if (d.length > 200) return 'La dirección admite máximo 200 caracteres.';
  if (!/^[\p{L}0-9 .,#\-/°]+$/u.test(d)) return 'La dirección solo puede tener letras, números, espacios y . , # - /';
  if (/(.)\1{3,}/u.test(d)) return 'La dirección no puede tener el mismo carácter repetido tantas veces.';
  if ((d.match(/\p{L}{3,}/gu) || []).length < 2) return 'Escribe una dirección completa (calle, número, colonia y ciudad).';
  if ((d.match(/\p{L}/gu) || []).length <= (d.match(/\d/g) || []).length) return 'La dirección debe tener más letras que números.';
  return null;
}

export const soloDigitos = (texto, max) => String(texto || '').replace(/\D/g, '').slice(0, max);
