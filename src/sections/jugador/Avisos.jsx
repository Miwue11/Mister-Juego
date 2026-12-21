// Avisos del jugador en tarjetas: lesión, de quién es y cuándo lo fichó, blindaje, cesión, si está a la venta y tu puja.
import { tipoLesion } from "../../../shared/reglas.js";
import { Icono } from "../../components/Iconos.jsx";
import { Eventos } from "../../components/partido/Eventos.jsx";
import { Avatar } from "../../components/Avatar.jsx";
import { displayName, formatMillions } from "../../lib/format.js";

const fechaCorta = ts => new Date(ts).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" });

// Una tarjeta de aviso con su icono (icono o avatar) y el texto.
const Aviso = ({ icono, children, tono = "" }) => <div className={`pj-aviso ${tono}`}><span className="pj-aviso-i" aria-hidden="true">{icono}</span><span>{children}</span></div>;

const AMARILLA = [{ c: "yellow" }];

// Lista de avisos que tocan para este jugador.
export function Avisos({ j, p, ficha, ciclo }) {
  const ahora = Date.now();
  const puja = j.misPujas?.find(x => String(x.playerId) === String(p.id));
  const lesion = ficha?.lesion || p.les;
  return (
    <div className="pj-avisos">
      {lesion && <Aviso icono={<Icono n={tipoLesion(lesion) || "lesion"} />} tono="mal"><b>{tipoLesion(lesion) === "duda" ? "En duda" : "Lesionado"}</b>: {lesion}</Aviso>}
      {ciclo?.sancionado && <Aviso icono={<Eventos ev={AMARILLA} />} tono="mal">Sancionado por acumulación: se pierde su próximo partido.</Aviso>}
      {ciclo?.apercibido && !ciclo.sancionado && <Aviso icono={<Eventos ev={AMARILLA} />} tono="mal">Apercibido: <b>{ciclo.resto} amarillas</b> en el ciclo, con otra se pierde el siguiente partido.</Aviso>}
      {p.dueno && <Aviso icono={<Avatar m={p.dueno} mini />}>De <b>{p.dueno === j.me ? "ti" : displayName(p.dueno)}</b>{p.fecha ? `, fichado el ${fechaCorta(p.fecha)}` : ""}{p.compra ? ` por ${formatMillions(p.compra)}` : ""}</Aviso>}
      {p.blindadoHasta > ahora && <Aviso icono={<Icono n="escudo" />}>Blindado hasta el {fechaCorta(p.blindadoHasta)}: no se puede clausular.</Aviso>}
      {p.cedidoA && <Aviso icono={<Icono n="cesion" />}>Cedido a <b>{displayName(p.cedidoA)}</b>.</Aviso>}
      {p.cedidoPor && <Aviso icono={<Icono n="cesion" />}>Cedido por <b>{displayName(p.cedidoPor)}</b>.</Aviso>}
      {p.item && <Aviso icono={<Icono n="etiqueta" />}>{p.item.vendedor ? <>Lo vende <b>{p.item.vendedor === j.me ? "ti" : displayName(p.item.vendedor)}</b></> : "En el mercado"}{p.item.hasta ? ` hasta el ${fechaCorta(p.item.hasta)}` : ""}.</Aviso>}
      {puja && <Aviso icono={<Icono n="check" />} tono="bien">Tu puja: <b>{formatMillions(puja.cantidad)}</b></Aviso>}
    </div>
  );
}
