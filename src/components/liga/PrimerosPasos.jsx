// Primeros pasos al entrar en una liga: instalar la app y activar los avisos. Cada fila se va al hacerla
// y la tarjeta desaparece cuando ya están las dos.
import { useAccion } from "../../hooks/useAccion.js";
import { useEstadoAvisos } from "../../hooks/useEstadoAvisos.js";
import { enablePush } from "../../services/push.js";
import { BotonInstalar, yaInstalada } from "../Instalar.jsx";
import { Icono } from "../Iconos.jsx";

// Qué decir de los avisos según el estado de este aparato (null: no hace falta la fila).
const TXT_AVISOS = {
  default: "Te llegan los fichajes, cláusulas, ofertas y el cierre de jornada.",
  "ios-install": "En iPhone se activan después de instalarla y abrirla desde el icono.",
  denied: "Están bloqueados: actívalos en los ajustes del navegador para esta web."
};

// Tarjeta con lo que falta por hacer en este aparato, o nada si ya está todo.
export function PrimerosPasos({ j }) {
  const [estado, refrescar] = useEstadoAvisos();
  const instalar = !yaInstalada();
  const avisos = TXT_AVISOS[estado];
  if (!instalar && !avisos) return null;
  return (
    <section className="pasos" aria-label="Primeros pasos">
      {instalar && <PasoInstalar />}
      {avisos && <PasoAvisos j={j} estado={estado} texto={avisos} refrescar={refrescar} />}
    </section>
  );
}

// Fila «Instala la app».
function PasoInstalar() {
  return (
    <div className="paso">
      <Icono n="descarga" t={22} />
      <div><b>Instala la app</b><p>Ábrela desde el icono, a pantalla completa.</p></div>
      <BotonInstalar className="btn ok sm">Instalar</BotonInstalar>
    </div>
  );
}

// Fila «Activa los avisos», con botón solo si el navegador puede pedirlos ya.
function PasoAvisos({ j, estado, texto, refrescar }) {
  const run = useAccion();
  return (
    <div className="paso">
      <Icono n="campana" t={22} />
      <div><b>Activa los avisos</b><p>{texto}</p></div>
      {estado === "default" && <button className="btn ok sm" onClick={() => run(() => enablePush(j.uid).then(refrescar), "Avisos activados")}>Activar</button>}
    </div>
  );
}
