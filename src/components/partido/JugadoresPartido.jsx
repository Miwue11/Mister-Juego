// Jugadores de un partido en la vista elegida: Mi liga, Alineaciones (en el campo) o Todos.
// Tocar un jugador abre su hoja de puntos en este partido (provisional si está en juego) encima de la hoja actual.
import { useState } from "react";
import { OnceEquipos } from "./OnceEquipos.jsx";
import { MiLiga } from "./MiLiga.jsx";
import { Todos } from "./Todos.jsx";
import { PuntosJugador } from "./PuntosJugador.jsx";

export function JugadoresPartido({ j, m, pts, vista }) {
  const [ver, setVer] = useState(null);
  return (
    <>
      {vista === "liga" ? <MiLiga j={j} m={m} pts={pts} onVer={setVer} /> : vista === "once" ? <OnceEquipos j={j} m={m} onVer={setVer} /> : <Todos j={j} m={m} onVer={setVer} />}
      {ver != null && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </>
  );
}
