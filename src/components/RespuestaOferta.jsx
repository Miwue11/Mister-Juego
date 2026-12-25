// Botones para rechazar o aceptar la oferta de la liga por un jugador tuyo en venta. La respuesta elegida se marca
// y se puede cambiar hasta el cierre del mercado (aceptada cuenta ya en tu saldo futuro y en lo que puedes gastar).
import { Icono } from "./Iconos.jsx";
import { useAccion } from "../hooks/useAccion.js";

// Respuesta a la oferta de la liga: `estado` es pendiente, aceptada o rechazada.
export function RespuestaOferta({ j, id, estado }) {
  const run = useAccion();
  const responder = (acepta, ok, deshacer) => {
    if (estado === (acepta ? "aceptada" : "rechazada")) return;
    run(() => j.acc.responderOfertaMaquina(j.me, id, acepta, j), ok, null, deshacer);
  };
  return (
    <div className="oferta-acc">
      <button className={`btn ${estado === "rechazada" ? "bad" : "ghost"}`} aria-label="Rechazar" aria-pressed={estado === "rechazada"} onClick={() => responder(false, "Oferta rechazada")}><Icono n="cruz" /></button>
      <button className={`btn ${estado === "aceptada" ? "ok" : "ghost"}`} aria-label="Aceptar" aria-pressed={estado === "aceptada"}
        onClick={() => responder(true, `Aceptada: cuenta ya en tu saldo futuro y se cobra a las ${j.config.cierreHora}:00`, () => j.acc.responderOfertaMaquina(j.me, id, false, j))}><Icono n="check" /></button>
    </div>
  );
}
