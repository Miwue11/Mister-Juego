// Alineación fijada por la jornada en juego: aviso de bloqueo, el campo en solo lectura y el comodín
// (o por qué no se puede usar).
import { Campo } from "../../components/Campo.jsx";
import { ComodinUsado } from "../../components/jornada/ComodinUsado.jsx";

// Texto de por qué no se puede usar el comodín.
function sinComodin(j) {
  if (!j.config.comodines) return "Esta liga no tiene comodín.";
  return "En negativo no puedes usar el comodín.";
}

export function AlineacionFija({ j, fija, porId, marca, onJugador, onComodin }) {
  const gastado = j.config.comodines > 0 && (j.miEquipo.cambiosUsados || 0) >= j.config.comodines;
  const puedeComodin = !fija.cero && (j.miEquipo.saldo || 0) >= 0 && (j.miEquipo.cambiosUsados || 0) < j.config.comodines;
  return (
    <>
      <p className="note warn">Jornada {j.jornadaJuego.numero} en juego: alineación bloqueada.{fija.cero ? " Empezaste en negativo: puntúas 0." : ""}</p>
      <Campo formacion={fija.formacion} titulares={fija.titulares.filter(id => porId[id])} porId={porId} capitan={fija.capitan} conCapitan={j.config.capitan}
        onHueco={() => {}} onJugador={onJugador} soloVer marca={marca} />
      <div className="btns">
        {gastado ? <ComodinUsado j={j} /> : puedeComodin ? <button className="btn" onClick={onComodin}>Usar comodín (1 por temporada)</button> : <span className="note">{sinComodin(j)}</span>}
      </div>
    </>
  );
}
