// Barra superior fija: escudo de la sección, su título y un dato vivo debajo, ayuda y tu saldo. Lleva el
// material de la sección (secciones.css) y se encoge al bajar.
import { ETIQUETA_BARRA, identidadDe, tituloDe } from "../lib/navegacion.js";
import { datoCabecera } from "../lib/datoCabecera.js";
import { EscudoSeccion } from "./EscudoSeccion.jsx";
import { BotonAyuda } from "./BotonAyuda.jsx";
import { Escudo } from "./Escudo.jsx";
import { formatMillions } from "../lib/format.js";
import { usePlegada } from "../hooks/usePlegada.js";
import { useAhora } from "./dinero.jsx";

// Saldo: al tocarlo lleva a tus movimientos de dinero (Liga → Liga).
export function Cabecera({ j, activa, tab, goTo }) {
  const plegada = usePlegada();
  const ahora = useAhora(60000);
  const jj = j.jornadaJuego;
  const titulo = activa ? tituloDe(tab) : "La Liguilla";
  // En móvil, los títulos que no caben («Clasificación») usan la etiqueta corta de la barra de abajo.
  const corto = activa ? ETIQUETA_BARRA[tab] : null;
  return (
    <header className={`app-header ${plegada ? "plegada" : ""}`}>
      {!activa && <Escudo t={28} titulo="" />}
      {activa && <EscudoSeccion seccion={identidadDe(tab)} />}
      <div className="ab-tit">
        <h1>{corto ? <><span className="t-largo">{titulo}</span><span className="t-corto">{corto}</span></> : titulo}</h1>
        {activa && <small>{datoCabecera(tab, { liga: j.liga, config: j.config, jornada: jj?.numero, enJuego: !!jj?.alineaciones && !jj.cerrada, calendario: j.calendario?.jornadas, jugadores: j.pool?.length, ahora })}</small>}
      </div>
      {activa && <BotonAyuda tab={tab} />}
      {j.ready && j.miEquipo && <button className="saldo" aria-label="Tu saldo: ver movimientos" onClick={() => goTo?.("liga", { vista: "liga" })}><i aria-hidden="true" />{formatMillions(j.miEquipo.saldo)}</button>}
    </header>
  );
}
