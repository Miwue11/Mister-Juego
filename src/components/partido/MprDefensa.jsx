// Bloque experimental «MPR defensa» de la hoja de un jugador: nota defensiva de 0 a 10 con datos de ESPN.
// Es un método aparte (mpr/j{n}): no entra en ninguna fórmula de liga ni cambia los puntos. Sin datos del jugador, no se pinta.
import { useDoc } from "../../hooks/useDoc.js";
import { coma } from "../../lib/partidos/partidos.js";

const entero = v => Math.round(v);

// Una línea con lo que explica la nota: peligro encajado en sus minutos y disciplina.
function detalle(r) {
  if (r.rol === "portero") return `${r.golesEvitados >= 0 ? "Evita" : "Concede de más"} ${coma(Math.abs(r.golesEvitados ?? 0).toFixed(1))} goles`;
  const partes = [];
  if (r.xg != null) partes.push(`xG encajado ${coma(r.xg.toFixed(1))}`, `${r.goles} ${r.goles === 1 ? "gol" : "goles"}`);
  if (r.faltas != null) partes.push(`${r.faltas} ${r.faltas === 1 ? "falta" : "faltas"} (normal ${coma(r.faltasEsperadas)})`);
  return partes.join(" · ");
}

export function MprDefensa({ numero, id }) {
  const { data } = useDoc(numero ? "mpr/j" + numero : null);
  const r = data?.jugadores?.[id];
  if (!r) return null;
  const pendiente = r.nota == null;
  return (
    <div className="pj-mezcla">
      <div className="pj-tit"><b>MPR defensa</b><small>experimental</small></div>
      <div className="pj-fila">
        <span>Nota defensiva <small>({r.minutos} min · confianza {entero(r.confianza)} %)</small></span>
        {pendiente ? <b><small>pendiente</small></b> : <b>{coma(r.nota.toFixed(1))}</b>}
      </div>
      <p className="note">
        {pendiente ? "Faltan minutos o estadísticas de ESPN." : detalle(r)}
        {!pendiente && r.parcial && " · sin remates del partido"}
        {!pendiente && r.provisional && " · provisional"}
        {" · No cuenta para los puntos."}
      </p>
    </div>
  );
}
