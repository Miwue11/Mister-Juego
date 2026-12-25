// Tu PIN: cambiarlo (reiniciar el de otro está en la pestaña Admin).
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { pinValido, ponerPin } from "../../services/ligas.js";
import { CampoPin } from "../../components/CampoPin.jsx";

// Cambiar tu PIN.
export function TuPin({ j }) {
  const run = useAccion();
  const [abierto, setAbierto] = useState(false);
  const [pin, setPin] = useState("");
  if (!j.liga?.miembros?.[j.me]?.pin) return null;
  return (
    <Card title="Tu PIN">
      {!abierto ? (
        <div className="btns"><button className="btn ghost" onClick={() => setAbierto(true)}>Cambiar PIN</button></div>
      ) : (
        <div className="form-liga">
          <CampoPin id="pin-cambio" valor={pin} cambiar={setPin} etiqueta="PIN nuevo" nuevo={false} crea />
          <div className="btns">
            <button className="btn confirma" disabled={!pinValido(pin)} onClick={() => run(() => ponerPin(j.codigo, j.me, pin), "PIN cambiado", () => { setPin(""); setAbierto(false); })}>Guardar</button>
            <button className="btn rechaza" onClick={() => { setPin(""); setAbierto(false); }}>Cancelar</button>
          </div>
        </div>
      )}
    </Card>
  );
}
