// Bloque experimental «MPR» de la hoja de un jugador: nota única de 0 a 10 con creación, defensa y acciones decisivas (datos de ESPN).
// Es un método aparte (mpr/c{n}): no entra en ninguna fórmula de liga ni cambia los puntos. Sin datos del jugador, no se pinta.
import { useDoc } from "../../hooks/useDoc.js";
import { DimMpr, NotaMpr, Pts } from "../jugador/etiquetas.jsx";

const DIMENSIONES = [["C", "Creación"], ["D", "Defensa"], ["A", "Decisivas"]];
const PERFILES = { portero: "portero", central: "central", lateral: "lateral", mediocentroDefensivo: "pivote", mediocentro: "mediocentro", mediapunta: "mediapunta", extremo: "extremo", delantero: "delantero" };

// Una línea por dimensión: puntuación 0-100 (50 = jugador medio de su puesto) y el peso que tuvo en la nota.
function Dimensiones({ r }) {
  return DIMENSIONES.filter(([k]) => r.dim?.[k]).map(([k, nombre]) => (
    <div className="pj-fila" key={k}>
      <span>{nombre} <small>({r.pesos?.[k] ?? 0} % de la nota)</small></span>
      <DimMpr v={r.dim[k].s} />
    </div>
  ));
}

export function MprCompleto({ numero, id }) {
  const { data } = useDoc(numero ? "mpr/c" + numero : null);
  const r = data?.jugadores?.[id];
  if (!r) return null;
  const pendiente = r.nota == null;
  const faltan = (r.sin || []).filter(k => k === "P" || k === "E").length;
  return (
    <div className="pj-mezcla">
      <div className="pj-tit"><b>MPR</b><small>experimental</small></div>
      <div className="pj-fila">
        <span>Nota MPR <small>({PERFILES[r.perfil] || "puesto sin fijar"}{r.aprox ? ", aproximado" : ""} · {r.minutos} min · confianza {Math.round(r.confianza)} %)</small></span>
        {pendiente ? <b><small>pendiente</small></b> : <NotaMpr v={r.nota} className="big" />}
      </div>
      {!pendiente && <Dimensiones r={r} />}
      {!pendiente && r.pts && (
        <div className="pj-fila">
          <span>Puntos MPR <small>(nota {r.pts.nota >= 0 ? "+" : ""}{r.pts.nota} · eventos {r.pts.eventos >= 0 ? "+" : ""}{r.pts.eventos} · asistencias {r.pts.asistencias >= 0 ? "+" : ""}{r.pts.asistencias} · castigos {r.pts.castigos})</small></span>
          <Pts v={r.pts.total} />
        </div>
      )}
      {!pendiente && r.destacados?.length > 0 && <p className="note">{r.destacados.map(d => (d.s > 0 ? "+ " : "– ") + d.t).join(" · ")}</p>}
      <p className="note">
        {pendiente ? "Faltan minutos o estadísticas de ESPN." : faltan ? "Sin progresión ni eficacia (ESPN no las da): su peso se reparte entre lo demás." : ""}
        {!pendiente && r.parcial && " · sin remates del partido"}
        {!pendiente && r.provisional && " · provisional"}
        {" · Solo puntúa en las ligas que lo elijan."}
      </p>
    </div>
  );
}
