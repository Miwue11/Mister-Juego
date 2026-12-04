// Próximo rival del equipo de un jugador.
import { useJuego } from "../../state/JuegoProvider.jsx";
import { Escudo } from "./Escudo.jsx";

// Próximo rival del equipo del jugador («vs» en casa, «@» fuera).
export function Rival({ eq }) {
  const j = useJuego();
  const r = j?.rivales?.[eq];
  if (!r || r.estado === "played") return null;
  return <span className="rival" title="Próximo rival">{r.casa ? "vs" : "@"} <Escudo eq={r.rival} size={14} /></span>;
}
