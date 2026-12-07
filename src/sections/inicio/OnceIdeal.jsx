// Bloque de inicio «Once ideal»: con la jornada empezada, los 11 que más puntos llevan con la puntuación
// de la liga, en su mejor formación. Se actualiza solo mientras se juega y queda fijo al acabar.
import { useMemo } from "react";
import { Campo } from "../../components/Campo.jsx";
import { Avatar } from "../../components/Avatar.jsx";
import { Pts } from "../../components/ui.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";
import { onceIdeal } from "../../../shared/reglas.js";

// ¿Ha empezado algún partido de la jornada? ¿Y siguen jugándose?
const empezada = partidos => partidos.some(m => m.estado && m.estado !== "fixture");
const enJuego = partidos => partidos.some(m => m.estado && m.estado !== "fixture" && m.estado !== "played");

export function OnceIdeal({ j }) {
  const abrir = useAbrirJugador();
  const partidos = j.actual?.partidos || [];
  const once = useMemo(() => onceIdeal(j.puntosEnVivo), [j.puntosEnVivo]);
  if (!empezada(partidos) || !once) return null;
  // Fichas del campo: los datos del jugador con su puesto y sus puntos de la jornada.
  const porId = Object.fromEntries(once.jugadores.map(p => [p.id, { ...j.porId[p.id], id: p.id, pos: p.pos, pts: p.pts }]));
  const dueno = p => j.fichajes?.[p.id]?.dueno;
  return (
    <section className="once-ideal">
      <h2 className="act-titulo">Once ideal de la jornada {j.actual.numero}{enJuego(partidos) && <span className="tag a">En juego</span>}</h2>
      <Campo formacion={once.formacion} titulares={once.jugadores.map(p => p.id)} porId={porId} soloVer
        onHueco={() => {}} onJugador={id => abrir(id)} dato={p => <Pts v={p.pts} />} marca={p => dueno(p) ? <Avatar m={dueno(p)} mini /> : null} />
      <p className="vacio-corto">{once.total} puntos en {once.formacion}</p>
    </section>
  );
}
