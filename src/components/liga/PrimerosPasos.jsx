// Primeros pasos al entrar en una liga: dar a conocer que se puede instalar la app y activar avisos. Nada es
// obligatorio: cada fila se va al hacerla o al rechazar el permiso, y «Ahora no» la quita para siempre en este
// aparato, diciendo dónde quedan las dos cosas.
import { useState } from "react";
import { useAccion } from "../../hooks/useAccion.js";
import { useEstadoAvisos } from "../../hooks/useEstadoAvisos.js";
import { enablePush } from "../../services/push.js";
import { BotonInstalar } from "../BotonInstalar.jsx";
import { yaInstalada } from "../Instalar.jsx";
import { Icono } from "../Iconos.jsx";

// Qué decir de los avisos según el estado de este aparato (null: no hace falta la fila).
const TXT_AVISOS = {
  default: "Te llegan los fichajes, cláusulas, ofertas y el cierre de jornada.",
  "ios-install": "En iPhone se activan después de instalarla y abrirla desde el icono."
};
const CLAVE = "liguillaPrimerosPasos";

// ¿Ya cerró la tarjeta en este aparato?
function cerrada() {
  try { return localStorage.getItem(CLAVE) === "1"; } catch { return false; }
}

// Recuerda en este aparato que no hay que volver a enseñarla.
function cerrar() {
  try { localStorage.setItem(CLAVE, "1"); } catch { /* sin almacenamiento: volverá a salir */ }
}

// Tarjeta con lo que falta por hacer en este aparato, o nada si ya está todo.
export function PrimerosPasos({ j }) {
  const [estado, refrescar] = useEstadoAvisos();
  const [oculta, setOculta] = useState(cerrada);
  const instalar = !yaInstalada();
  const avisos = TXT_AVISOS[estado];
  if (oculta || (!instalar && !avisos)) return null;
  const ahoraNo = () => { cerrar(); setOculta(true); };
  return (
    <section className="pasos" aria-label="Primeros pasos">
      {instalar && <PasoInstalar />}
      {avisos && <PasoAvisos j={j} estado={estado} texto={avisos} refrescar={refrescar} />}
      <footer className="pasos-pie">
        <span>Lo tienes siempre en el menú: <b>Instalar en tu móvil</b> y <b>Liga</b> → Avisos.</span>
        <button className="btn ghost sm" onClick={ahoraNo}>Ahora no</button>
      </footer>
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
      {estado === "default" && <button className="btn ok sm" onClick={() => run(() => enablePush(j.uid).finally(refrescar), "Avisos activados")}>Activar</button>}
    </div>
  );
}
