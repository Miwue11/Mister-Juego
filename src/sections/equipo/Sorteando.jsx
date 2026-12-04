// Aviso mientras el árbitro sortea tus 15 jugadores.
import { useEffect } from "react";
import { bloquearFondo, soltarFondo } from "../../components/ui.jsx";

// Mientras el árbitro sortea tu plantilla aleatoria no se puede usar el juego (ni pujar con los 50 M
// que aún no se han descontado): pantalla de espera que se quita sola cuando llegan los jugadores.
export function Sorteando() {
  useEffect(() => { bloquearFondo(); return soltarFondo; }, []);
  return (
    <div className="hoja-bg inicio-bg">
      <div className="hoja inicio" role="dialog" aria-modal="true" aria-labelledby="sorteo-t" aria-busy="true">
        <h2 id="sorteo-t">Sorteando tu plantilla…</h2>
        <p className="note">Sorteando tus 15 jugadores…</p>
        <div className="sorteo-barra" aria-hidden="true"><i /></div>
      </div>
    </div>
  );
}
