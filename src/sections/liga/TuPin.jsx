// Tu PIN: cambiarlo y, si eres admin, reiniciar a quien lo haya olvidado.
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { pinValido, ponerPin, reiniciarJugador } from "../../services/ligas.js";
import { CampoPin } from "../../components/CampoPin.jsx";


// Cambiar tu PIN y, si eres admin, reiniciar a quien lo haya olvidado.
export function TuPin({ j }) {
  const run = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [pin, setPin] = useState("");
  const [reiniciar, setReiniciar] = useState(null);
  if (!j.liga?.miembros?.[j.me]?.pin) return null;
  const otros = j.esAdmin ? j.miembros.filter(m => m !== j.me) : [];
  return (
    <Card title="Tu PIN">
      {!abierto ? (
        <div className="btns"><button className="btn ghost" onClick={() => setAbierto(true)}>Cambiar PIN</button></div>
      ) : (
        <div className="form-liga">
          <CampoPin id="pin-cambio" valor={pin} cambiar={setPin} etiqueta="PIN nuevo" nuevo={false} />
          <div className="btns">
            <button className="btn ok" disabled={!pinValido(pin)} onClick={() => run(() => ponerPin(j.codigo, j.me, pin), "PIN cambiado", () => { setPin(""); setAbierto(false); })}>Guardar</button>
            <button className="btn ghost" onClick={() => { setPin(""); setAbierto(false); }}>Cancelar</button>
          </div>
        </div>
      )}
      {otros.length > 0 && (
        <>
          <p className="note">¿Alguien ha olvidado su PIN? Reinícialo: se cierra su sesión en sus móviles y vuelve a entrar con su nombre y un PIN nuevo.</p>
          <div className="btns">
            {otros.map(m => reiniciar === m
              ? <button key={m} className="btn bad" onClick={() => run(() => reiniciarJugador(j.codigo, j.me, m, j.liga.miembros[m]?.uids), `${displayName(m)} reiniciado`, () => setReiniciar(null))}>¿Reiniciar a {displayName(m)}? Sí</button>
              : <button key={m} className="btn ghost sm" onClick={() => setReiniciar(m)}>Reiniciar a {displayName(m)}</button>)}
          </div>
        </>
      )}
    </Card>
  );
}
