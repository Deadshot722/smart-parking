// La sesión se guarda en localStorage (token + datos del usuario). Todo va en try/catch por si el navegador lo bloquea.
const CLAVE = 'smart-parking-sesion';

// Devuelve la sesión, null si no lo lee
export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || null;
  } catch {
    return null;
  }
}

//Devuelve el token, vacía si no hay
export const leerToken = () => (leerSesion() || {}).token || '';

// GUarda en el navegador
export function guardarSesion(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {}
}

// Borra sesion de ese navegador
export function cerrarLocal() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {}
}
