// Cliente de demostración por terminal: llama a cada procedimiento remoto y muestra la respuesta.
// Uso (con el servidor gRPC corriendo en otra terminal: npm run rpc:servidor):
//   npm run rpc:demo
//   npm run rpc:demo -- 000001            -> además consulta ese folio
//   GRPC_DESTINO=192.168.1.20:50051 npm run rpc:demo   -> servidor en otra computadora
require('dotenv').config();
const { grpc, smartparking, DESTINO } = require('./cargar');

const cliente = new smartparking.SmartParking(DESTINO, grpc.credentials.createInsecure());
const folio = process.argv[2];

function llamar(metodo, solicitud) {
    return new Promise((resolve) => {
        const inicio = Date.now();
        cliente[metodo](solicitud, { deadline: Date.now() + 10000 }, (error, respuesta) => {
            const ms = Date.now() - inicio;
            console.log(`\n▶ ${metodo}(${JSON.stringify(solicitud)})  [${ms} ms]`);
            if (error) console.log(`  ✖ error ${error.code} (${grpc.status[error.code]}): ${error.details}`);
            else console.log(JSON.stringify(respuesta, null, 2).replace(/^/gm, '  '));
            resolve(error ? null : respuesta);
        });
    });
}

function vigilar(idEstacionamiento, repeticiones) {
    return new Promise((resolve) => {
        console.log(`\n▶ VigilarDisponibilidad(estacionamiento ${idEstacionamiento})  [streaming, ${repeticiones} actualizaciones]`);
        const flujo = cliente.VigilarDisponibilidad({ id_estacionamiento: idEstacionamiento, intervalo_ms: 2000, repeticiones });
        flujo.on('data', (d) => {
            const resumen = d.niveles.map((n) => `${n.nombre}: ${n.libres} libres / ${n.ocupados} ocupados`).join(' | ');
            console.log(`  ${new Date(d.actualizado).toLocaleTimeString('es-MX')}  ${d.nombre} → ${resumen}`);
        });
        flujo.on('error', (e) => {
            console.log(`  ✖ error ${e.code}: ${e.details}`);
            resolve();
        });
        flujo.on('end', () => {
            console.log('  (fin del flujo)');
            resolve();
        });
    });
}

(async () => {
    console.log(`Cliente gRPC de Smart-Parking → servidor ${DESTINO}`);
    const aforo = await llamar('ConsultarAforo', {});
    if (!aforo) {
        console.log('\n¿Está corriendo el servidor? En otra terminal: npm run rpc:servidor');
        process.exit(1);
    }
    await llamar('CalcularCobro', { minutos: 95, costo_hora: 20 });
    await llamar('CalcularCobro', { minutos: -5, costo_hora: 20 }); // muestra un error INVALID_ARGUMENT

    const primero = aforo.estacionamientos[0];
    if (primero) {
        await llamar('ConsultarDisponibilidad', { id_estacionamiento: primero.id_estacionamiento });
        await vigilar(primero.id_estacionamiento, 3);
    }
    await llamar('ConsultarBoleto', { folio: folio || '999999' }); // sin folio muestra un error NOT_FOUND
    cliente.close();
})();
