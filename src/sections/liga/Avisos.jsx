// Avisos en el móvil: activar, desactivar y probar las notificaciones.
import { useEffect, useState } from "react";
import { Card } from "../../components/Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { disablePush, enablePush, probarAviso, pushStatus } from "../../services/push.js";

// Avisos al móvil de La Liguilla: se activan aquí, en cada móvil, y valen para todas tus ligas.
const TXT_AVISOS = {
  "ios-install": "En iPhone, primero instálala: Compartir → «Añadir a pantalla de inicio», y ábrela desde el icono.",
  unsupported: "Este navegador no admite avisos.",
  denied: "Están bloqueados en los ajustes del navegador para esta web."
};
// Activar o desactivar los avisos al móvil.
export function Avisos({ j }) {
  const run = useAccion();
  const [estado, setEstado] = useState(null);
  const refrescar = () => pushStatus().then(setEstado);
  useEffect(() => { refrescar(); }, []);
  return (
    <Card title="Avisos en el móvil">
      {TXT_AVISOS[estado] && <p className="note">{TXT_AVISOS[estado]}</p>}
      {estado === "granted" ? (
        <>
          <p className="note ok">Activados en este móvil: fichajes, pujas perdidas, clausulazos, ofertas, cesiones, votaciones, saldo negativo y jornadas.</p>
          <div className="btns">
            <button className="btn ghost" onClick={() => run(probarAviso, "Aviso de prueba enviado")}>Probar</button>
            <button className="btn ghost" onClick={() => run(() => disablePush(j.uid).then(refrescar), "Avisos quitados en este móvil")}>Quitar en este móvil</button>
          </div>
        </>
      ) : estado === "default" && (
        <div className="btns"><button className="btn ok" onClick={() => run(() => enablePush(j.uid).then(refrescar), "Avisos activados")}>Activar avisos</button></div>
      )}
    </Card>
  );
}
