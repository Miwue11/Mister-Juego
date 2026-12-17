// Barra superior fija: escudo de la sección, su título y un dato vivo debajo, ayuda y tu saldo. Lleva el
// material de la sección (secciones.css) y se encoge al bajar.
import { identidadDe, tituloDe } from "../lib/navegacion.js";
import { datoCabecera } from "../lib/datoCabecera.js";
import { EscudoSeccion } from "./EscudoSeccion.jsx";
import { BotonAyuda } from "./BotonAyuda.jsx";
import { Escudo } from "./Escudo.jsx";
import { formatMillions } from "../lib/format.js";
import { usePlegada } from "../hooks/usePlegada.js";

export function Cabecera({ j, activa, tab }) {
  const plegada = usePlegada();
  return (
    <header className={`app-header ${plegada ? "plegada" : ""}`}>
      {!activa && <Escudo t={28} titulo="" />}
      {activa && <EscudoSeccion seccion={identidadDe(tab)} />}
      <div className="ab-tit">
        <h1>{activa ? tituloDe(tab) : "La Liguilla"}</h1>
        {activa && <small>{datoCabecera(tab, { liga: j.liga, config: j.config, jornada: j.jornadaJuego?.numero, jugadores: j.pool?.length })}</small>}
      </div>
      {activa && <BotonAyuda tab={tab} />}
      {j.miEquipo && <span className="saldo" aria-label="Tu saldo"><i aria-hidden="true" />{formatMillions(j.miEquipo.saldo)}</span>}
    </header>
  );
}
