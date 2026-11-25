// Comprueba que una dirección exista de verdad usando el buscador gratuito de OpenStreetMap (Nominatim).
// Reglas de uso de Nominatim: máximo 1 consulta por segundo e identificarse con User-Agent.
// Variables de entorno opcionales:
//   VALIDAR_DIRECCION=false   -> desactiva la consulta (solo se revisa el formato)
//   PAIS_DIRECCION=mx         -> país donde se busca (código ISO, por defecto México)

const URL_NOMINATIM = 'https://nominatim.openstreetmap.org/search';
let ultimaConsulta = 0;

async function esperarTurno() {
    const espera = ultimaConsulta + 1100 - Date.now();
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    ultimaConsulta = Date.now();
}

async function buscar(texto) {
    await esperarTurno();
    const params = new URLSearchParams({
        q: texto,
        format: 'jsonv2',
        limit: '1',
        addressdetails: '0',
        countrycodes: process.env.PAIS_DIRECCION || 'mx',
        'accept-language': 'es',
    });
    const res = await fetch(`${URL_NOMINATIM}?${params}`, {
        headers: { 'User-Agent': 'Smart-Parking/2.0 (proyecto escolar CECyT 9)' },
        signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`);
    const datos = await res.json();
    return datos[0] || null;
}

// Devuelve:
//   { encontrada: true, lugar: 'Avenida Insurgentes Sur, Del Valle, Ciudad de México...' }
//   { encontrada: false }                 -> la dirección no existe (se rechaza)
//   { encontrada: null }                  -> el servicio no respondió (no se bloquea al operador)
async function verificarDireccion(direccion) {
    if (process.env.VALIDAR_DIRECCION === 'false') return { encontrada: null };
    try {
        // 1) La dirección tal cual. 2) Sin el número exterior (OpenStreetMap no siempre tiene todos los números).
        let r = await buscar(direccion);
        if (!r) {
            const sinNumero = direccion.replace(/(#|no\.?|núm\.?|num\.?)?\s*\d+[a-z]?\b/gi, ' ').replace(/\s+/g, ' ').trim();
            if (sinNumero && sinNumero !== direccion) r = await buscar(sinNumero);
        }
        return r ? { encontrada: true, lugar: r.display_name } : { encontrada: false };
    } catch (error) {
        console.error('No se pudo verificar la dirección:', error.message);
        return { encontrada: null };
    }
}

module.exports = { verificarDireccion };
