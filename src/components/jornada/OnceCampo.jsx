// Once de un miembro en una jornada pintado en el campo, como en Mister: cada jugador con sus puntos
// en la caja de color de la escala, el capitán marcado y, debajo, el banquillo con los suyos.
import { Campo } from "../Campo.jsx";
import { Jugador, Pts } from "../ui.jsx";
import { useAbrirDesdeHoja } from "../../state/useAbrirDesdeHoja.js";
import { Eventos } from "../partido/Eventos.jsx";
import { eventosDe } from "../../lib/partidos/eventosDe.js";
import { pendienteDe } from "../../lib/partidos/pendiente.js";
import { puntosVisibles } from "../../lib/partidos/puntosVisibles.js";

// Titulares que han puntuado (con el cambio de comodín aplicado) y sus puntos, desde el detalle de la jornada.
export function titularesDe(r) {
  const tit = new Set(r.al?.titulares || []);
  const filas = (r.detalle || []).filter(d => tit.has(d.id));
  return { ids: filas.map(d => d.quien), pts: Object.fromEntries(filas.map(d => [d.quien, d.pts])), capitan: filas.find(d => d.cap)?.quien ?? null };
}

export function OnceCampo({ j, r }) {
  const abrir = useAbrirDesdeHoja();
  const { ids, pts, capitan } = titularesDe(r);
  const porId = Object.fromEntries(ids.map(id => [id, { ...j.porId[id], id }]));
  const jugaron = new Set((r.detalle || []).map(d => d.quien));
  const banquillo = (r.al?.banquillo || []).filter(id => !jugaron.has(id) && j.porId[id]);
  return (
    <>
      <Campo formacion={r.al?.formacion || "4-4-2"} titulares={ids} porId={porId} capitan={capitan} conCapitan={j.config.capitan}
        onHueco={() => {}} onJugador={abrir} soloVer dato={p => <><Pts v={puntosVisibles(j.puntosEnVivo[p.id], pts[p.id])} pendiente={pendienteDe(j, p.id)} /><Eventos ev={eventosDe(j, p.id)} soloTarjetas /></>} />
      {banquillo.length > 0 && <h3 className="titulo-cuenta"><span>Banquillo</span><span>{banquillo.length}</span></h3>}
      {banquillo.map(id => <Jugador key={id} p={{ ...j.porId[id], id }} onClick={() => abrir(id)}
        right={<><Eventos ev={eventosDe(j, id)} soloTarjetas /><Pts v={puntosVisibles(j.puntosEnVivo[id], j.puntosEnVivo[id]?.pts)} pendiente={pendienteDe(j, id)} /></>} />)}
    </>
  );
}
