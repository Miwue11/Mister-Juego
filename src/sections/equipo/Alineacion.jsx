// Tarjeta de la alineación: formación, campo con el once, banquillo y el resto de la plantilla.
// Con la jornada en juego se ve la alineación fijada (solo lectura) y el botón del comodín.
import { Icono } from "../../components/Iconos.jsx";
import { Card } from "../../components/Card.jsx";
import { Campo } from "../../components/Campo.jsx";
import { FORMACIONES, MAX_BANQUILLO } from "../../../shared/reglas.js";
import { FilaPlantilla } from "./FilaPlantilla.jsx";
import { enElOnce } from "../../lib/partidos/onces.js";

// Marca de la ficha según la alineación de Mister de su equipo: visto bueno si es titular (verde si confirmada, ámbar si
// probable) o una cruz si no sale en ella.
function MarcaOnce({ o }) {
  if (!o) return null;
  const txt = `${o.titular ? "Titular" : "No sale de titular"} (${o.confirmada ? "confirmada" : "probable"})`;
  return <span className={`fc-once ${o.titular ? "si" : "no"} ${o.confirmada ? "conf" : "prob"}`} role="img" aria-label={txt} title={txt}><Icono n={o.titular ? "check" : "cruz"} /></span>;
}

// La tarjeta de la alineación (editable o fijada por la jornada).
export function Alineacion({ j, ed, fija, enVenta, onJugador, onHueco, onComodin, onGuardar }) {
  const { al, porId, plantilla, sucio, acciones } = ed;
  const vista = fija || al;
  const banquillo = vista.banquillo.filter(id => porId[id]);
  // Los que no están ni en el once ni en el banquillo.
  const resto = plantilla.filter(p => !vista.titulares.includes(p.id) && !vista.banquillo.includes(p.id));
  const fila = p => <FilaPlantilla key={p.id} j={j} p={p} capitan={vista.capitan === p.id} enVenta={enVenta.has(p.id)} onClick={() => onJugador(p.id)} />;
  const partidos = j.actual?.partidos || [];
  const marca = p => <MarcaOnce o={enElOnce(partidos, p)} />;
  const hayOnces = partidos.some(m => m.estado === "fixture" && m.once);
  const puedeComodin = fija && !fija.cero && (j.miEquipo.saldo || 0) >= 0 && (j.miEquipo.cambiosUsados || 0) < j.config.comodines;

  return (
    <Card className="lineas">
      <div className="row">
        <h2>Alineación</h2>
        <select className="auto" disabled={!!fija} value={vista.formacion} onChange={e => acciones.formacion(e.target.value)} aria-label="Formación">
          {FORMACIONES.map(f => <option key={f}>{f}</option>)}
        </select>
      </div>

      {fija ? (
        <>
          <p className="note warn">Jornada {j.jornadaJuego.numero} en juego: alineación bloqueada.{fija.cero ? " Empezaste en negativo: puntúas 0." : ""}</p>
          <Campo formacion={fija.formacion} titulares={fija.titulares.filter(id => porId[id])} porId={porId} capitan={fija.capitan} conCapitan={j.config.capitan}
            onHueco={() => {}} onJugador={onJugador} soloVer marca={marca} />
          <div className="btns">
            {puedeComodin ? <button className="btn" onClick={onComodin}>Usar comodín (1 por temporada)</button>
              : <span className="note">{(j.miEquipo.cambiosUsados || 0) >= j.config.comodines ? (j.config.comodines ? "Ya usaste tus comodines de la temporada." : "Esta liga no tiene comodín.") : "En negativo no puedes usar el comodín."}</span>}
          </div>
        </>
      ) : (
        <Campo formacion={al.formacion} titulares={al.titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
          onHueco={onHueco} onJugador={onJugador} marca={marca} />
      )}
      {hayOnces && <p className="once-leyenda"><span className="fc-once si conf"><Icono n="check" /></span> titular confirmado <span className="fc-once si prob"><Icono n="check" /></span> probable <span className="fc-once no conf"><Icono n="cruz" /></span> no sale de titular</p>}

      {j.config.suplentes ? <>
        <h3><span>Banquillo</span><span>{banquillo.length}/{MAX_BANQUILLO}</span></h3>
        {banquillo.map(id => fila(porId[id]))}
        {resto.length > 0 && <h3><span>Fuera</span><span>{resto.length}</span></h3>}
        {resto.map(fila)}
      </> : <>
        <h3><span>Reservas</span><span>{plantilla.length - vista.titulares.length}</span></h3>
        <p className="note">Sin suplentes automáticos: solo puntúa el once.</p>
        {[...banquillo.map(id => porId[id]), ...resto].map(fila)}
      </>}

      {sucio && !fija && (
        <div className="btns guardar-fijo">
          <button className="btn ok cta" onClick={onGuardar}>Guardar alineación</button>
          <button className="btn ghost" onClick={acciones.deshacer}>Deshacer</button>
        </div>
      )}
    </Card>
  );
}
