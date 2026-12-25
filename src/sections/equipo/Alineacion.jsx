// Tarjeta de la alineación: formación, campo con el once (con la media de puntos de cada uno), banquillo
// y el resto de la plantilla.
// Con la jornada en juego se ve la alineación fijada (solo lectura) y el botón del comodín.
import { Card } from "../../components/Card.jsx";
import { Campo } from "../../components/Campo.jsx";
import { FORMACIONES } from "../../../shared/reglas.js";
import { FilaPlantilla } from "./FilaPlantilla.jsx";
import { enElOnce } from "../../lib/partidos/onces.js";
import { AlineacionFija } from "./AlineacionFija.jsx";
import { Reservas } from "./Reservas.jsx";
import { LeyendaOnce } from "./LeyendaOnce.jsx";
import { MarcaOnce } from "./MarcaOnce.jsx";
import { Media } from "../../components/jugador/index.js";
import { EquipoVacio } from "./EquipoVacio.jsx";

// La tarjeta de la alineación (editable o fijada por la jornada); sin jugadores, la invitación a fichar.
export function Alineacion({ j, ed, fija, enVenta, onJugador, onHueco, onComodin, onGuardar, onMercado }) {
  const { al, porId, plantilla, sucio, acciones } = ed;
  if (!plantilla.length) return <EquipoVacio onMercado={onMercado} />;
  const vista = fija || al;
  const banquillo = vista.banquillo.filter(id => porId[id]).map(id => porId[id]);
  const resto = plantilla.filter(p => !vista.titulares.includes(p.id) && !vista.banquillo.includes(p.id));
  const fila = p => <FilaPlantilla key={p.id} j={j} p={p} capitan={vista.capitan === p.id} enVenta={enVenta.has(p.id)} onClick={() => onJugador(p.id)} />;
  const partidos = j.actual?.partidos || [];
  const marca = p => <MarcaOnce o={enElOnce(partidos, p)} />;
  const hayFuera = vista.titulares.some(id => porId[id] && enElOnce(partidos, porId[id])?.titular === false);

  return (
    <Card className="lineas">
      <div className="row">
        <h2>Alineación</h2>
        <select className="auto" disabled={!!fija} value={vista.formacion} onChange={e => acciones.formacion(e.target.value)} aria-label="Formación">
          {FORMACIONES.map(f => <option key={f}>{f}</option>)}
        </select>
      </div>
      {fija ? <AlineacionFija j={j} fija={fija} porId={porId} marca={marca} onJugador={onJugador} onComodin={onComodin} />
        : <Campo formacion={al.formacion} titulares={al.titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan} onHueco={onHueco} onJugador={onJugador} marca={marca} dato={p => <Media v={p.avg} />} />}
      {hayFuera && <LeyendaOnce />}
      <Reservas conSuplentes={!!j.config.suplentes} banquillo={banquillo} resto={resto} enOnce={vista.titulares.length} total={plantilla.length} fila={fila} />
      {sucio && !fija && (
        <div className="btns guardar-fijo">
          <button className="btn ok cta" onClick={onGuardar}>Guardar alineación</button>
          <button className="btn ghost" onClick={acciones.deshacer}>Deshacer</button>
        </div>
      )}
    </Card>
  );
}
