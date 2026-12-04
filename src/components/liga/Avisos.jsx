// Avisos en el móvil: activar, desactivar y probar las notificaciones, y elegir si recibir los de esta liga.
import { Card } from "../Card.jsx";
import { useAccion } from "../../hooks/useAccion.js";
import { useEstadoAvisos } from "../../hooks/useEstadoAvisos.js";
import { ligaSilenciada } from "../../../shared/reglas.js";
import { avisosDeLiga, disablePush, enablePush, probarAviso } from "../../services/push.js";

// Qué explicar cuando los avisos aún no se pueden activar en este aparato.
const TXT_AVISOS = {
  "ios-install": "En iPhone, primero instálala: Compartir → «Añadir a pantalla de inicio», y ábrela desde el icono.",
  unsupported: "Este navegador no admite avisos.",
  denied: "Están bloqueados en los ajustes del navegador para esta web."
};

// Activar o desactivar los avisos al móvil.
export function Avisos({ j }) {
  const run = useAccion();
  const [estado, refrescar] = useEstadoAvisos();
  return (
    <Card title="Avisos en el móvil">
      {TXT_AVISOS[estado] && <p className="note">{TXT_AVISOS[estado]}</p>}
      {estado === "granted" ? (
        <>
          <p className="note ok">Avisos activados en este móvil</p>
          <AvisosDeEstaLiga j={j} />
          <div className="btns">
            <button className="btn ghost" onClick={() => run(probarAviso, "Aviso de prueba enviado")}>Probar</button>
            <button className="btn ghost" onClick={() => run(() => disablePush(j.uid).then(refrescar), "Avisos quitados en este móvil")}>Quitar en este móvil</button>
          </div>
        </>
      ) : estado === "default" && (
        <div className="btns"><button className="btn ok" onClick={() => run(() => enablePush(j.uid).finally(refrescar), "Avisos activados")}>Activar avisos</button></div>
      )}
    </Card>
  );
}

// Interruptor para recibir o no los avisos de la liga abierta en este móvil.
function AvisosDeEstaLiga({ j }) {
  const run = useAccion();
  const activa = !ligaSilenciada(j.ligasSinAvisos, j.codigo);
  const cambiar = () => run(() => avisosDeLiga(j.uid, j.codigo, !activa), activa ? "Sin avisos de esta liga" : "Avisos de esta liga activados");
  return (
    <label className="interruptor">
      <span>Avisos de <b>{j.liga.nombre}</b></span>
      <input type="checkbox" role="switch" checked={activa} onChange={cambiar} />
    </label>
  );
}
