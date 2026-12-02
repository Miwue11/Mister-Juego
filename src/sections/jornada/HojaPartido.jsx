// Hoja de un partido de cualquier jornada (desde la gráfica o el calendario): carga esa jornada y
// muestra el mismo partido que en la jornada en vigor.
import { useState } from "react";
import { useJuego } from "../../state/JuegoProvider.jsx";
import { puntosDe, useJornadaVista } from "../../state/jornadaVista.js";
import { Hoja } from "../../components/ui.jsx";
import { Partido } from "./Partido.jsx";
import { PuntosJugador } from "./PuntosJugador.jsx";

// Un partido de cualquier jornada (jugada, en juego o del calendario) con lo mismo que la jornada en
// vigor: marcador, quién juega de la liga, todos los jugadores con sus puntos y el desglose de cada uno.
// Se abre desde el calendario y desde la gráfica de puntos de un jugador.
export function HojaPartido({ n, partido, jugador, eq, onClose }) {
  const j0 = useJuego();
  const j = useJornadaVista(j0, n);
  const pts = puntosDe(j);
  const [ver, setVer] = useState(null);
  const ps = j.actual?.partidos || [];
  const m = (partido && ps.find(x => x.id === partido.id))
    || (jugador && ps.find(x => Object.values(x.jugadores || {}).some(l => l.some(p => p.id === jugador))))
    || (eq && ps.find(x => x.local === eq || x.visitante === eq))
    || partido;
  return (
    <Hoja title={`Jornada ${n}`} onClose={onClose}>
      {j.cargando ? <p className="note">Cargando…</p>
        : !m ? <p className="note">No hay datos de este partido.</p>
        : <Partido j={j} m={m} pts={pts} onVer={setVer} inicial="todos" />}
      {ver && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </Hoja>
  );
}
