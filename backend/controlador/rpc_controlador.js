// Endpoints REST que llaman al servicio gRPC (llamadas a procedimientos remotos).
// La web del operador los usa para mostrar cada llamada, su respuesta y su tiempo.
const { llamarMedido, httpDesdeGrpc } = require('../grpc/cliente');

const responder = (metodo, armarSolicitud) => async (req, res) => {
    let solicitud;
    try {
        solicitud = armarSolicitud(req);
    } catch (error) {
        return res.status(400).json({ error: error.message });
    }
    try {
        res.json(await llamarMedido(metodo, solicitud));
    } catch (error) {
        res.status(httpDesdeGrpc(error)).json({
            error: error.details || error.message,
            metodo,
            codigo_grpc: error.code,
        });
    }
};

const entero = (valor, nombre) => {
    const n = Number(valor);
    if (!Number.isInteger(n) || n < 0) throw new Error(`${nombre} debe ser un entero mayor o igual a 0`);
    return n;
};

// El operador solo consulta sus propios estacionamientos: se manda su id en cada solicitud
const estado = responder('ConsultarAforo', (req) => ({ id_operador: req.usuario.id_usuario }));
const disponibilidad = responder('ConsultarDisponibilidad', (req) => ({
    id_estacionamiento: entero(req.params.id, 'id_estacionamiento'),
    id_operador: req.usuario.id_usuario,
}));
const boleto = responder('ConsultarBoleto', (req) => ({ folio: String(req.params.folio || ''), id_operador: req.usuario.id_usuario }));
const cobro = responder('CalcularCobro', (req) => {
    const costo = Number(req.query.costo_hora);
    if (!(costo > 0)) throw new Error('costo_hora debe ser mayor a 0');
    return { minutos: entero(req.query.minutos, 'minutos'), costo_hora: costo };
});

module.exports = { estado, disponibilidad, boleto, cobro };
