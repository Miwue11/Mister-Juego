// Fila de jugador en una lista, al estilo Mister.
import { useAbrirDesdeHoja } from "../../state/useAbrirDesdeHoja.js";
import { nombreCorto } from "../../lib/format.js";
import { Foto } from "./Foto.jsx";
import { Escudo } from "./Escudo.jsx";
import { Delta, PosTag } from "./etiquetas.jsx";
import { Racha } from "./Racha.jsx";
import { Rival } from "./Rival.jsx";
import { Semaforo } from "./Semaforo.jsx";

// Fila de jugador en una lista: foto, nombre, rival, racha, puntos y lo de la derecha.
// tipo: "lista" (la de siempre), "columnas" (cifras alineadas en vertical, con la racha bajo el nombre) o
// "puntos" (solo quién es y lo de la derecha, sin racha, media ni valor).
export function Jugador({ p, sub, right, onClick, className = "", tipo = "lista" }) {
  const racha = <Racha r={p.r} />;
  const conCifras = tipo !== "puntos";
  const abrir = useAbrirDesdeHoja();   // sin otra acción, tocar la fila abre su perfil
  return (
    <button type="button" className={`jrow ${tipo !== "lista" ? `jrow-${tipo}` : ""} ${className}`} onClick={onClick || (() => abrir(p.id))}>
      <span className="jfoto"><Foto p={p} /><PosTag pos={p.pos} /><Semaforo p={p} /></span>
      <span className="jrow-main">
        <span className="pn">{nombreCorto(p.n || p.nombre) || p.id}</span>
        <span className="sub"><Escudo eq={p.eq} esc={p.esc} size={14} /><Rival eq={p.eq} />{sub}{tipo === "columnas" && racha}</span>
      </span>
      {tipo === "lista" && racha}
      {conCifras && <span className="jpts"><b>{p.pts ?? "–"}</b><small>{p.avg != null ? String(p.avg).replace(".", ",") : ""}</small></span>}
      <span className="jrow-r">{right}{conCifras && <Delta v={p.v} vp={p.vp} />}</span>
    </button>
  );
}
