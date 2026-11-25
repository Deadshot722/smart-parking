import Link from 'next/link';
import { pedirJSON } from '../../lib/api';
import useSesion from '../../hooks/useSesion';
import useSondeo from '../../hooks/useSondeo';
import { dinero, formatearFechaHora } from '../../lib/formato';

export default function PanelOperador() {
  const usuario = useSesion('Operador');
  const { datos: aforo, error } = useSondeo(() => pedirJSON('/operador/aforo'), 2000, Boolean(usuario));
  const { datos: recientes } = useSondeo(() => pedirJSON('/caseta/recientes'), 3000, Boolean(usuario));
  if (!usuario) return null;
  return (
    <main>
      <h1>Panel del operador</h1>
      <p className="pie">Solo ves los estacionamientos que tú creaste.</p>
      {error && <p className="error">{error}</p>}
      {aforo && aforo.estacionamientos.length === 0 && <p>Aún no has creado estacionamientos. Crea el primero en <Link href="/operador/estacionamientos">Gestión de estacionamientos</Link>.</p>}
      {aforo && aforo.estacionamientos.length > 0 && (
        <div className="numeros">
          <div className="numero verde"><strong>{aforo.libres}</strong>Libres</div>
          <div className="numero roja"><strong>{aforo.ocupados}</strong>Ocupados</div>
          <div className="numero"><strong>{aforo.total}</strong>Capacidad</div>
        </div>
      )}
      <h2>Accesos rápidos</h2>
      <div className="menu-grande">
        <Link href="/disponibilidad">Disponibilidad por nivel</Link>
        <Link href="/operador/estacionamientos">Gestión de estacionamientos</Link>
        <Link href="/operador/cajones">Ocupar / liberar cajones</Link>
        <Link href="/operador/tarifas">Tarifas y condiciones</Link>
        <Link href="/operador/cobro">Cobro y salida</Link>
      </div>
      <div className="encabezado-tabla">
        <h2>Últimos boletos</h2>
        <Link className="btn" href="/operador/boletos">Consultar todos los boletos</Link>
      </div>
      {recientes && recientes.length === 0 && <p>Todavía no hay boletos en tus estacionamientos.</p>}
      {recientes && recientes.length > 0 && (
        <div className="tabla-scroll">
          <table>
            <thead><tr><th>Folio</th><th>Entrada</th><th>Estado</th><th>Cajón</th><th>Monto a cobrar</th></tr></thead>
            <tbody>
              {recientes.map((b) => (
                <tr key={b.folio}>
                  <td>{b.folio}</td><td>{formatearFechaHora(b.entrada)}</td><td>{b.estado}</td>
                  <td>{b.cajon ? `${b.nivel} · ${b.cajon}` : '—'}</td>
                  <td>{b.estado === 'Finalizado' ? dinero(b.monto_total) : dinero(b.monto_a_cobrar)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
