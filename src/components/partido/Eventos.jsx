// Iconos de lo que hizo un jugador en un partido: goles, penaltis, asistencias, tarjetas y cambios.
import { Icono } from "../Iconos.jsx";

// Iconos de lo que hizo un jugador: un balón por gol y una portería por penalti (en verde; en rojo si es en propia puerta o penalti fallado), un guante por penalti parado, asistencias, tarjetas y cambios.
// `soloTarjetas`: solo amarilla y roja (la roja incluye la doble amarilla), para los sitios con poco espacio.
export function Eventos({ ev = [], soloTarjetas = false }) {
  const n = c => ev.filter(e => e.c === c).length;
  if (soloTarjetas) ev = ev.filter(e => ["yellow", "red", "second_yellow", "double"].includes(e.c));
  const goles = n("goal"), pen = n("penalty"), asis = n("assist"), pp = n("own_goal"), penFallo = n("penalty_failed") + n("missed_penalty"), amarilla = n("yellow"), doble = n("second_yellow") + n("double"), roja = n("red"), parado = n("saved_penalty");
  const entra = n("sub_in"), sale = n("sub_out");
  if (!goles && !pen && !asis && !pp && !penFallo && !parado && !amarilla && !doble && !roja && !entra && !sale) return null;
  return (
    <span className="eventos" aria-label="Eventos">
      {Array.from({ length: goles }, (_, k) => <i key={`g${k}`} className="ev gol" title="Gol" role="img" aria-label="Gol"><Icono n="balon" /></i>)}
      {Array.from({ length: pen }, (_, k) => <i key={`p${k}`} className="ev gol pen" title="Gol de penalti" role="img" aria-label="Gol de penalti"><Icono n="porteria" /></i>)}
      {Array.from({ length: pp }, (_, k) => <i key={`pp${k}`} className="ev malo" title="Gol en propia puerta" role="img" aria-label="Gol en propia puerta"><Icono n="balon" /></i>)}
      {Array.from({ length: penFallo }, (_, k) => <i key={`pf${k}`} className="ev malo" title="Penalti fallado" role="img" aria-label="Penalti fallado"><Icono n="porteria" /></i>)}
      {Array.from({ length: parado }, (_, k) => <i key={`pr${k}`} className="ev gol" title="Penalti parado" role="img" aria-label="Penalti parado"><Icono n="guante" /></i>)}
      {Array.from({ length: asis }, (_, k) => <i key={`a${k}`} className="ev asis" title="Asistencia" role="img" aria-label="Asistencia"><Icono n="pase" /></i>)}
      {amarilla > 0 && !doble && !roja && <i className="ev tarjeta" title="Amarilla" role="img" aria-label="Amarilla">🟨</i>}
      {doble > 0 && <i className="ev tarjeta" title="Doble amarilla: expulsado" role="img" aria-label="Doble amarilla, expulsado">🟨🟥</i>}
      {roja > 0 && <i className="ev tarjeta" title="Roja directa" role="img" aria-label="Roja directa">🟥</i>}
      {entra > 0 && <i className="ev entra" title="Entró desde el banquillo">▶</i>}
      {sale > 0 && <i className="ev sale" title="Fue cambiado">◀</i>}
    </span>
  );
}
