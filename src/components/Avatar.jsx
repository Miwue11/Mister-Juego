// Avatar de un miembro (inicial y su color) o del mercado/la liga, y su nombre para mostrar.
import { displayName } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { useJuego } from "../state/JuegoProvider.jsx";

// Su foto de perfil si la ha subido o, si no, un círculo con la inicial y su color; el mercado, la máquina y la liga llevan un icono.
export function Avatar({ m, mini = false }) {
  const foto = useJuego()?.fotosMiembros?.[m];
  if (!m || m === "mercado" || m === "maquina" || m === "liga") {
    return (
      <span className={`act-av sis ${mini ? "mini" : ""}`} title={m === "liga" ? "La liga" : "Mercado"}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4h16v16H4zM4 12h16M12 4v16M9 4v4h6V4M9 20v-4h6v4" /></svg>
      </span>
    );
  }
  if (foto) return <img className={`act-av foto ${mini ? "mini" : ""}`} src={foto} alt="" width="40" height="40" title={displayName(m)} />;
  return <span className={`act-av ${mini ? "mini" : ""}`} style={memberStyle(m)} title={displayName(m)}>{displayName(m).charAt(0).toUpperCase()}</span>;
}
// Nombre para mostrar de un miembro, o «Mercado» / «La liga».
export const nombreDe = m => (!m || m === "mercado" || m === "maquina" ? "Mercado" : m === "liga" ? "La liga" : displayName(m));
