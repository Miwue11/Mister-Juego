// El equipo de un miembro: su once en el campo, el banquillo y el resto de la plantilla.
// Lo usan Rivales (mercado) y la hoja de equipo de la Clasificación.
import { Campo } from "./Campo.jsx";
import { Jugador, M } from "./ui.jsx";

// Plantilla de un miembro repartida en once, banquillo y fuera, según su alineación guardada.
export function repartoEquipo(j, m) {
  const pl = j.plantillaDe(m).filter(p => p.dueno === m || p.cedidoPor).sort((a, b) => a.pos - b.pos || b.valor - a.valor);
  const porId = Object.fromEntries(pl.map(p => [p.id, p]));
  const al = j.equipos[m]?.alineacion || { formacion: "4-4-2", titulares: [], banquillo: [] };
  const titulares = (al.titulares || []).filter(id => porId[id]);
  const banquillo = (al.banquillo || []).filter(id => porId[id]);
  const resto = pl.filter(p => !titulares.includes(p.id) && !banquillo.includes(p.id));
  return { pl, porId, al, titulares, banquillo, resto };
}

// Campo + banquillo + fuera. `fila(p)` pinta cada jugador de las listas y `dato(p)` lo que sale bajo cada ficha del campo.
export function EquipoMiembro({ j, m, onJugador, dato, fila }) {
  const { porId, al, titulares, banquillo, resto } = repartoEquipo(j, m);
  const pinta = fila || (p => <Jugador key={p.id} p={p} right={<M v={p.valor} />} onClick={onJugador ? () => onJugador(p) : undefined} />);
  return (
    <>
      <Campo formacion={al.formacion} titulares={titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
        onHueco={() => {}} onJugador={id => onJugador?.(porId[id])} dato={dato} soloVer />
      {banquillo.length > 0 && <h3><span>Banquillo</span><span>{banquillo.length}</span></h3>}
      {banquillo.map(id => pinta(porId[id]))}
      {resto.length > 0 && <h3><span>No convocados</span><span>{resto.length}</span></h3>}
      {resto.map(pinta)}
    </>
  );
}
