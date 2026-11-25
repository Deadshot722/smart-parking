import { useState, useEffect } from 'react';
import { pedirJSON } from '../../lib/api';
import useSesion from '../../hooks/useSesion';
import { dinero } from '../../lib/formato';

// Servicio gRPC: cada botón hace una llamada a procedimiento remoto (la web → API REST → cliente gRPC → servidor gRPC)
function Resultado({ r }) {
  if (!r) return null;
  if (r.error) return <p className="error">✖ {r.error}{r.codigo_grpc !== undefined ? ` (código gRPC ${r.codigo_grpc})` : ''}</p>;
  return (
    <>
      <p className="pie">
        <strong>{r.metodo}</strong> → {r.destino} · respondió en <strong>{r.latencia_ms} ms</strong>
      </p>
      <details>
        <summary className="pie">Ver respuesta del procedimiento (JSON)</summary>
        <pre className="json">{JSON.stringify(r.respuesta, null, 2)}</pre>
      </details>
    </>
  );
}

async function llamar(ruta, setR, setCargando) {
  setCargando(true);
  try {
    setR(await pedirJSON(ruta));
  } catch (err) {
    setR({ error: err.message });
  } finally {
    setCargando(false);
  }
}

export default function ServicioRPC() {
  const usuario = useSesion('Operador');
  const [estado, setEstado] = useState(null);
  const [cobro, setCobro] = useState(null);
  const [disp, setDisp] = useState(null);
  const [boleto, setBoleto] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [minutos, setMinutos] = useState('95');
  const [costo, setCosto] = useState('20');
  const [idEst, setIdEst] = useState('');
  const [folio, setFolio] = useState('');
  const [lista, setLista] = useState([]);

  useEffect(() => {
    if (!usuario) return;
    llamar('/rpc/estado', setEstado, setCargando);
    pedirJSON('/operador/estacionamientos')
      .then((l) => { setLista(l); if (l[0]) setIdEst(String(l[0].id_estacionamiento)); })
      .catch(() => {});
  }, [usuario]);

  if (!usuario) return null;
  const a = estado && estado.respuesta;
  const c = cobro && cobro.respuesta;
  const d = disp && disp.respuesta;
  const b = boleto && boleto.respuesta;

  return (
    <main>
      <h1>Servicio gRPC</h1>
      <p>
        Llamadas a procedimientos remotos: la página llama a la API REST, que usa un cliente gRPC para ejecutar el procedimiento en el
        servidor gRPC de Smart-Parking (contrato <code>backend/grpc/smartparking.proto</code>).
      </p>

      <section className="panel">
        <h2>ConsultarAforo</h2>
        {a && <p>{a.libres} libres · {a.ocupados} ocupados · {a.total} cajones en {a.estacionamientos.length} estacionamiento(s)</p>}
        <Resultado r={estado} />
        <button disabled={cargando} onClick={() => llamar('/rpc/estado', setEstado, setCargando)}>Llamar de nuevo</button>
      </section>

      <section className="panel">
        <h2>CalcularCobro</h2>
        <form className="fila" onSubmit={(e) => { e.preventDefault(); llamar(`/rpc/cobro?minutos=${encodeURIComponent(minutos)}&costo_hora=${encodeURIComponent(costo)}`, setCobro, setCargando); }}>
          <label>Minutos<input type="number" min="0" value={minutos} onChange={(e) => setMinutos(e.target.value)} /></label>
          <label>Costo por hora<input type="number" min="1" step="0.5" value={costo} onChange={(e) => setCosto(e.target.value)} /></label>
          <button type="submit" disabled={cargando}>Llamar</button>
        </form>
        {c && <p>{c.horas_cobradas} hora(s) cobradas = <strong>{dinero(c.monto)}</strong> · {c.regla}</p>}
        <Resultado r={cobro} />
      </section>

      <section className="panel">
        <h2>ConsultarDisponibilidad</h2>
        <form className="fila" onSubmit={(e) => { e.preventDefault(); if (idEst) llamar(`/rpc/disponibilidad/${idEst}`, setDisp, setCargando); }}>
          <label>Estacionamiento
            <select value={idEst} onChange={(e) => setIdEst(e.target.value)}>
              {lista.map((e) => <option key={e.id_estacionamiento} value={e.id_estacionamiento}>{e.nombre}</option>)}
            </select>
          </label>
          <button type="submit" disabled={cargando || !idEst}>Llamar</button>
        </form>
        {d && (
          <table>
            <thead><tr><th>Nivel</th><th>Libres</th><th>Ocupados</th><th>Total</th></tr></thead>
            <tbody>
              {d.niveles.map((n) => (
                <tr key={n.id_nivel}><td>{n.nombre}{n.sin_disponibilidad ? ' (sin disponibilidad)' : ''}</td><td>{n.libres}</td><td>{n.ocupados}</td><td>{n.total}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <Resultado r={disp} />
      </section>

      <section className="panel">
        <h2>ConsultarBoleto</h2>
        <form className="fila" onSubmit={(e) => { e.preventDefault(); if (folio.trim()) llamar(`/rpc/boleto/${encodeURIComponent(folio.trim())}`, setBoleto, setCargando); }}>
          <label>Folio<input value={folio} maxLength={20} placeholder="000001" onChange={(e) => setFolio(e.target.value.replace(/[^A-Za-z0-9-]/g, ''))} /></label>
          <button type="submit" disabled={cargando || !folio.trim()}>Llamar</button>
        </form>
        {b && <p>{b.estacionamiento} · {b.estado} · {b.nivel} {b.cajon} · a cobrar {dinero(b.monto_a_cobrar)}</p>}
        <Resultado r={boleto} />
      </section>

      <p className="pie">El flujo en tiempo real (VigilarDisponibilidad, streaming) se prueba desde la terminal con <code>npm run rpc:demo</code>.</p>
    </main>
  );
}
