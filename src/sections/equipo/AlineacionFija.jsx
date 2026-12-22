// Alineación fijada por la jornada en juego: aviso de bloqueo, el campo en solo lectura con los puntos
// en directo de cada titular y tu total, y el comodín (o por qué no se puede usar).
import { Campo } from "../../components/Campo.jsx";
import { Dato, Pts } from "../../components/ui.jsx";
import { ComodinUsado } from "../../components/jornada/ComodinUsado.jsx";
import { Eventos } from "../../components/partido/Eventos.jsx";
import { eventosDe } from "../../lib/partidos/eventosDe.js";
import { pendienteDe } from "../../lib/partidos/pendiente.js";
import { puntosVisibles } from "../../lib/partidos/puntosVisibles.js";
import { puntosDe } from "../../state/jornadaVista.js";

// Texto de por qué no se puede usar el comodín.
function sinComodin(j, conTitulares) {
  if (!j.config.comodines) return "Esta liga no tiene comodín.";
  if (!conTitulares) return "No tienes titulares en esta jornada.";
  return "En negativo no puedes usar el comodín.";
}

// Caja de puntos en directo (y tarjetas) de un titular, en vez de su valor.
function datoEnDirecto(j) {
  return p => {
    const vp = j.puntosEnVivo?.[p.id];
    return <><Pts v={puntosVisibles(vp, vp?.pts)} pendiente={pendienteDe(j, p.id)} /><Eventos ev={eventosDe(j, p.id)} soloTarjetas /></>;
  };
}

// Tus puntos de la jornada con la fórmula de la liga (capitán y suplentes incluidos).
const totalMio = j => puntosDe(j)?.[j.me]?.total ?? 0;

// Cuántos de tus titulares ya han empezado su partido.
const yaJugando = (j, ids) => ids.filter(id => j.puntosEnVivo?.[id]?.empezado).length;

export function AlineacionFija({ j, fija, porId, marca, onJugador, onComodin }) {
  const gastado = j.config.comodines > 0 && (j.miEquipo.cambiosUsados || 0) >= j.config.comodines;
  // Sin titulares no hay nadie a quien cambiar: el comodín no se ofrece.
  const titulares = fija.titulares.filter(id => porId[id]);
  const conTitulares = titulares.length > 0;
  const puedeComodin = conTitulares && !fija.cero && (j.miEquipo.saldo || 0) >= 0 && (j.miEquipo.cambiosUsados || 0) < j.config.comodines;
  return (
    <>
      <p className="note warn">Jornada {j.jornadaJuego.numero} en juego: alineación bloqueada.{fija.cero ? " Empezaste en negativo: puntúas 0 y no cobras premio." : ""}</p>
      <div className="datos d2">
        <Dato k="Tus puntos" v={String(totalMio(j)).replace(".", ",")} />
        <Dato k="Han jugado" v={`${yaJugando(j, titulares)}/${titulares.length}`} />
      </div>
      <Campo formacion={fija.formacion} titulares={titulares} porId={porId} capitan={fija.capitan} conCapitan={j.config.capitan}
        onHueco={() => {}} onJugador={onJugador} soloVer marca={marca} dato={datoEnDirecto(j)} />
      <div className="btns">
        {gastado ? <ComodinUsado j={j} /> : puedeComodin ? <button className="btn" onClick={onComodin}>Usar comodín (1 por temporada)</button> : <span className="note">{sinComodin(j, conTitulares)}</span>}
      </div>
    </>
  );
}
