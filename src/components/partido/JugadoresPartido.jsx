// Jugadores de un partido en la vista elegida: Mi liga, Alineaciones (en el campo) o Todos.
// Tocar un jugador en Alineaciones abre su perfil; en Mi liga y Todos, su hoja de puntos en este partido
// (provisional si está en juego) encima de la hoja actual.
import { useState } from "react";
import { OnceEquipos } from "./OnceEquipos.jsx";
import { MiLiga } from "./MiLiga.jsx";
import { Todos } from "./Todos.jsx";
import { PuntosJugador } from "./PuntosJugador.jsx";
import { useAbrirJugador } from "../../state/pantallaJugador.js";

export function JugadoresPartido({ j, m, pts, vista }) {
  const [ver, setVer] = useState(null);
  const abrirPerfil = useAbrirJugador();
  return (
    <>
      {vista === "liga" ? <MiLiga j={j} m={m} pts={pts} onVer={setVer} /> : vista === "once" ? <OnceEquipos j={j} m={m} onVer={id => abrirPerfil(id, null, { encima: true })} /> : <Todos j={j} m={m} onVer={setVer} />}
      {ver != null && <PuntosJugador j={j} id={ver} onClose={() => setVer(null)} />}
    </>
  );
}
