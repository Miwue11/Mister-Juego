// Barra superior fija: menú, título de la sección con la liga debajo, ayuda y tu saldo. Se encoge al bajar.
import { MenuLiga } from "./MenuLiga.jsx";
import { tituloDe } from "./Nav.jsx";
import { BotonAyuda } from "./BotonAyuda.jsx";
import { formatMillions } from "../lib/format.js";
import { usePlegada } from "../hooks/usePlegada.js";

export function Cabecera({ j, activa, tab, irA, avisos }) {
  const plegada = usePlegada();
  return (
    <header className={`app-header ${plegada ? "plegada" : ""}`}>
      {activa && j.ready && <MenuLiga tab={tab} setTab={irA} avisos={avisos} nombre={j.liga?.nombre} />}
      {!activa && <img className="logo-cab" src="liguilla-v2-192.png" alt="" width="30" height="30" />}
      <div className="ab-tit">
        <h1>{activa ? tituloDe(tab) : "La Liguilla"}</h1>
        {activa && j.liga?.nombre && <small>{j.liga.nombre}</small>}
      </div>
      {activa && <BotonAyuda tab={tab} />}
      {j.miEquipo && <span className="saldo" aria-label="Tu saldo"><i aria-hidden="true" />{formatMillions(j.miEquipo.saldo)}</span>}
    </header>
  );
}
