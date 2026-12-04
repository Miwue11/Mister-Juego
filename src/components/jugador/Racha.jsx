// Barras de racha de las últimas jornadas de un jugador.
import { nivelPts } from "../../../shared/reglas.js";

// Barras de racha: últimas 5 jornadas (gris si no jugó).
export function Racha({ r, numeros }) {
  if (!r?.length) return null;
  return (
    <span className={`racha ${numeros ? "num" : ""}`} aria-label={`Últimas jornadas: ${r.map(x => x ?? "–").join(", ")}`}>
      {r.map((x, i) => (
        <i key={i} className={nivelPts(x)}
          style={{ height: numeros ? undefined : `${x == null ? 3 : Math.max(3, Math.min(16, 3 + x))}px` }}>{numeros ? (x ?? "–") : null}</i>
      ))}
    </span>
  );
}
