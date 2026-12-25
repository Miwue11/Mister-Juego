// Aviso para poner tu PIN (jugadores de antes del PIN). Sale arriba en cualquier pantalla.
import { useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { displayName } from "../../lib/format.js";
import { pinValido, ponerPin } from "../../services/ligas.js";
import { CampoPin } from "../../components/CampoPin.jsx";


// Aviso para quien aún no tiene PIN (jugadores de antes del PIN). Sale arriba en cualquier pantalla.
export function PonerPin({ j }) {
  const run = useAccion();
  const [pin, setPin] = useState("");
  return (
    <Card title="Pon tu PIN">
      <p className="note">Así nadie puede entrar como {displayName(j.me)} desde otro móvil. Tu usuario es tu nombre y tu contraseña este PIN.</p>
      <div className="form-liga">
        <CampoPin id="pin-nuevo" valor={pin} cambiar={setPin} etiqueta="Tu PIN" nuevo={false} crea />
        <button className="btn confirma cta" disabled={!pinValido(pin)} onClick={() => run(() => ponerPin(j.codigo, j.me, pin), "PIN guardado", () => setPin(""))}>Guardar PIN</button>
      </div>
    </Card>
  );
}
