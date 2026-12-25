// El equipo de un miembro: su once en el campo y, debajo, toda la plantilla (titulares incluidos).
// Lo usan Rivales (mercado) y la hoja de equipo de la Clasificación.
import { Campo } from "./Campo.jsx";
import { Jugador, M } from "./ui.jsx";
import { ListaPlantilla } from "./ListaPlantilla.jsx";
import { PapelTag } from "./PapelTag.jsx";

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

// Toda la plantilla de un miembro en lista. `fila(p, papel)` pinta cada jugador (por defecto con su papel y su valor).
export function ListaMiembro({ j, m, onJugador, fila }) {
  const { pl, titulares, banquillo } = repartoEquipo(j, m);
  const pinta = fila || ((p, papel) => <Jugador key={p.id} p={p} sub={<PapelTag papel={papel} />} right={<M v={p.valor} />} onClick={onJugador ? () => onJugador(p) : undefined} />);
  return <ListaPlantilla pl={pl} titulares={titulares} banquillo={banquillo} conSuplentes={!!j.config.suplentes} fila={pinta} />;
}

// Campo + plantilla completa. `dato(p)` es lo que sale bajo cada ficha del campo.
export function EquipoMiembro({ j, m, onJugador, dato, fila }) {
  const { porId, al, titulares } = repartoEquipo(j, m);
  return (
    <>
      <Campo formacion={al.formacion} titulares={titulares} porId={porId} capitan={al.capitan} conCapitan={j.config.capitan}
        onHueco={() => {}} onJugador={id => onJugador?.(porId[id])} dato={dato} soloVer />
      <ListaMiembro j={j} m={m} onJugador={onJugador} fila={fila} />
    </>
  );
}
