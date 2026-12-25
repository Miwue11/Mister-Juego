// Tarjeta de la alineación: formación, campo con el once (con la media de puntos de cada uno) y, debajo,
// toda la plantilla con el papel de cada jugador.
// Con la jornada en juego se ve la alineación fijada (solo lectura) y el botón del comodín.
import { Card } from "../../components/Card.jsx";
import { Campo } from "../../components/Campo.jsx";
import { FORMACIONES } from "../../../shared/reglas.js";
import { FilaPlantilla } from "./FilaPlantilla.jsx";
import { enElOnce } from "../../lib/partidos/onces.js";
import { AlineacionFija } from "./AlineacionFija.jsx";
import { ListaPlantilla } from "../../components/ListaPlantilla.jsx";
import { LeyendaOnce } from "./LeyendaOnce.jsx";
import { MarcaOnce } from "./MarcaOnce.jsx";
import { Media } from "../../components/jugador/index.js";
import { EquipoVacio } from "./EquipoVacio.jsx";

// La tarjeta de la alineación (editable o fijada por la jornada); sin jugadores, la invitación a fichar.
export function Alineacion({ j, ed, fija, enVenta, onJugador, onHueco, onComodin, onGuardar, onMercado }) {
  const { al, porId, plantilla, sucio, acciones } = ed;
  if (!plantilla.length) return <EquipoVacio onMercado={onMercado} />;
  const vista = fija || al;
  const fila = (p, papel) => <FilaPlantilla key={p.id} j={j} p={p} papel={papel} capitan={vista.capitan === p.id} enVenta={enVenta.has(p.id)} onClick={() => onJugador(p.id)} />;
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
      {sucio && !fija && (
        <div className="guardar-fijo">
          <button className="btn ok cta" onClick={onGuardar}>Guardar alineación</button>
          <button className="btn ghost" onClick={acciones.deshacer}>Deshacer</button>
        </div>
      )}
      {hayFuera && <LeyendaOnce />}
      <ListaPlantilla pl={plantilla} titulares={vista.titulares} banquillo={vista.banquillo.filter(id => porId[id])} conSuplentes={!!j.config.suplentes} fila={fila} />
    </Card>
  );
}
