const crypto = require('crypto');
const db = require('../db');

// Crea sesion, se guarda y da el token
async function crear(idUsuario) {
    const token = crypto.randomBytes(32).toString('hex'); // 64 caracteres
    await db.query('INSERT INTO sesion (id_usuario, token) VALUES (?, ?)', [idUsuario, token]);
    return token;
}

// La sesión vence sola después de SESION_DIAS días (por defecto 7): después hay que iniciar sesión otra vez.
const DIAS_SESION = Number(process.env.SESION_DIAS) || 7;

// Devuelve el token si sigue activo, si no es indefinido
async function usuarioPorToken(token) {
    const { rows } = await db.query(
        `SELECT u.id_usuario, u.nombre, u.correo, u.rol
           FROM sesion s JOIN usuario u ON u.id_usuario = s.id_usuario
          WHERE s.token = ? AND s.estado = 'Activa'
            AND s.fecha_inicio > NOW() - make_interval(days => ?::int)`,
        [token, DIAS_SESION]
    );
    return rows[0];
}

// Cierra sesion y pone la fecha de fin
async function cerrar(token) {
    await db.query("UPDATE sesion SET estado = 'Cerrada', fecha_fin = NOW() WHERE token = ?", [token]);
}

module.exports = { crear, usuarioPorToken, cerrar };
