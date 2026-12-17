// Barra superior fija: título de la sección con la liga debajo, ayuda y tu saldo. Se encoge al bajar.
import { tituloDe } from "../lib/navegacion.js";
import { BotonAyuda } from "./BotonAyuda.jsx";
import { Escudo } from "./Escudo.jsx";
import { formatMillions } from "../lib/format.js";
import { usePlegada } from "../hooks/usePlegada.js";

export function Cabecera({ j, activa, tab }) {
  const plegada = usePlegada();
  return (
    <header className={`app-header ${plegada ? "plegada" : ""}`}>
      {!activa && <Escudo t={28} titulo="" />}
      <div className="ab-tit">
        <h1>{activa ? tituloDe(tab) : "La Liguilla"}</h1>
        {activa && j.liga?.nombre && <small>{j.liga.nombre}</small>}
      </div>
      {activa && <BotonAyuda tab={tab} />}
      {j.miEquipo && <span className="saldo" aria-label="Tu saldo"><i aria-hidden="true" />{formatMillions(j.miEquipo.saldo)}</span>}
    </header>
  );
}
