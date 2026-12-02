import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatSigned, formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { PALETAS, getPaletaPref, getThemePref, setPaletaPref, setThemePref } from "../lib/theme.js";
import { watchCollection } from "../services/store.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { Invitar } from "../components/Invitar.jsx";
import { BorrarLiga } from "../components/BorrarLiga.jsx";
import { useToast } from "../state/ToastProvider.jsx";
import { cerrarLiga, salirLiga } from "../services/ligas.js";
import { pesosDe, textoPuntuacion } from "../../shared/reglas.js";
import { M, OpcionesLiga } from "./liga/Opciones.jsx";
import { Avisos } from "./liga/Avisos.jsx";
import { TuPin } from "./liga/Pin.jsx";

export function Liga({ goTo }) {
  const j = useJuego();
  return (
    <>
      <TuLiga j={j} goTo={goTo} />
      <Movimientos j={j} />
      <TuPin j={j} />
      <Avisos j={j} />
      {j.esAdmin && <OpcionesLiga j={j} />}
      <Reglas j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      {j.esAdmin && <CerrarLiga j={j} />}
      {j.esAdmin && <BorrarLiga j={j} />}
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"}
      </p>
    </>
  );
}

// Tu liga: nombre, código para invitar, jugadores y cambiar o salir.
function TuLiga({ j, goTo }) {
  const run = useAccion();
  const toast = useToast();
  return (
    <Card title={j.liga.nombre}>
      <div className="row"><span className="sub">Código</span><b className="codigo-mini">{j.codigo}</b></div>
      <div className="miembros">{j.miembros.map(m => <span key={m} className="miembro" style={memberStyle(m)}><i />{displayName(m)}{m === j.me && <small> · tú</small>}</span>)}</div>
      <Invitar j={j} />
      <div className="btns">
        <button className="btn ghost" onClick={() => (goTo ? goTo("ligas") : j.irAPortada(null))}>Cambiar de liga</button>
        <button className="btn ghost" onClick={() => run(() => salirLiga(j.uid, j.codigo, j.me), "Has salido de la liga", () => j.cambiarLiga(null))}>Salir</button>
      </div>
    </Card>
  );
}

function Movimientos({ j }) {
  const [rows, setRows] = useState([]);
  // Solo tus movimientos: los de los demás no se pueden leer.
  useEffect(() => (j.me ? watchCollection(`ligas/${j.codigo}/juegoMovs`, setRows, () => setRows([]), { filtro: ["member", j.me] }) : undefined), [j.me, j.codigo]);
  const mios = [...rows].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
  return (
    <Card title={`${displayName(j.me)} · ${formatMillions(j.miEquipo?.saldo || 0)}`}>
      {mios.map(r => (
        <div key={r.id} className="row pl">
          <span><span className="pn" style={{ fontSize: 15 }}>{r.concepto}</span><br /><span className="sub">{formatWhen(r.ts)}</span></span>
          <b className={`mono ${r.cantidad < 0 ? "err" : "up"}`}>{formatSigned(r.cantidad)}</b>
        </div>
      ))}
      {!mios.length && <p className="note">Sin movimientos.</p>}
    </Card>
  );
}

function Reglas({ j }) {
  const c = j.config;
  const items = [
    ["Saldo inicial", formatMillions(c.saldoInicial)],
    ["Mercado", `${c.tamMercado} jugadores · 48 h · cierra a las ${c.cierreHora}:00`],
    ["Puja máxima", `saldo + ${c.pujaExtraPct} % de tu plantilla`],
    ["Cláusula", `${(c.clausulaPct / 100).toLocaleString("es-ES")} × su valor · cada subida +${c.subidaPct} % y cuesta el doble`],
    ["Blindaje", `${c.blindajeHoras} h tras fichar`],
    ["Puntuación", textoPuntuacion(pesosDe(c))],
    ["Capitán", c.capitan ? "Sí (×2)" : "No"],
    ["Huecos del once", c.onceAuto ? "se rellenan solos al empezar la jornada" : "cuentan −4"],
    ["Capitán automático", c.capitan && c.capitanAuto ? "si no eliges, el de mejor media" : "No"],
    ["Banquillo", c.suplentes ? "entra si un titular no juega (misma posición)" : "no puntúa; solo el comodín cambia el once"],
    ["Salarios", c.salarios ? `${c.salarioPct} % por jornada` : "No"],
    ["Venta inmediata", c.ventaInmediata ? `${c.ventaPct} % del valor` : "No"],
    ["Oferta al vender", `a las 5:00 y 17:00 · ${c.ofertaMaquina === "valor" ? "su valor" : "±5 % de su valor"}`],
    ["Plantilla", `máx. ${c.maxPlantilla}`],
    ["Premios", `${Array.from({ length: 5 }, (_, i) => M(Math.max(c.premioMin, c.premio1 - i * c.premioPaso))).join(" · ")} M${c.premioIdeal ? ` + ${M(c.premioIdeal)} M por once ideal` : ""}`],
    ["Saldo", c.negativoCero ? "en positivo 1 h antes del primer partido o 0 puntos" : "puedes jugar en negativo"],
    ["Alineación", "bloqueada con la jornada en juego"],
    ["Comodín", c.comodines ? `${c.comodines} cambio${c.comodines === 1 ? "" : "s"} por temporada en juego, solo en positivo` : "No"],
    ["Clausulazos", c.clausulasEnJornada ? "también con la jornada en juego" : "cerrados con la jornada en juego"],
    ["Ofertas", `entre vosotros, caducan a las ${c.ofertaHoras} h`]
  ];
  return (
    <Card title="Reglas">
      {items.map(([k, v]) => <div key={k} className="row pl"><span className="sub">{k}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
    </Card>
  );
}

// Cierra la liga y vuelve a la portada; al pulsar «Jugar» otra vez se empieza de cero.
function CerrarLiga({ j }) {
  const run = useAccion();
  const [paso, setPaso] = useState(0);
  const cerrar = () => run(() => cerrarLiga(j.codigo, j.me), "Liga cerrada");
  return (
    <Card title="Cerrar liga" className="zona-peligro">
      <p className="note">Vuelve a la sala de espera con el mismo código y los mismos jugadores. Al pulsar «Volver a empezar» se borra todo (equipos, dinero, fichajes).</p>
      <div className="btns">
        {paso === 0 && <button className="btn bad" onClick={() => setPaso(1)}>Cerrar liga</button>}
        {paso === 1 && <><button className="btn bad" onClick={cerrar}>Sí, cerrarla</button><button className="btn ghost" onClick={() => setPaso(0)}>Cancelar</button></>}
      </div>
    </Card>
  );
}

function Tema() {
  const [t, setT] = useState(getThemePref());
  const [pal, setPal] = useState(getPaletaPref());
  const ops = [["light", "Claro"], ["dark", "Oscuro"], ["auto", "Auto"]];
  return (
    <>
      <div className="seg seg3">{ops.map(([v, l]) => <button key={v} type="button" className={t === v ? "on" : ""} onClick={() => { setT(v); setThemePref(v); }}>{l}</button>)}</div>
      <div className="paletas" role="radiogroup" aria-label="Colores">
        {PALETAS.map(p => (
          <button key={p.id} type="button" role="radio" aria-checked={pal === p.id} className={`paleta ${pal === p.id ? "on" : ""}`}
            onClick={() => { setPal(p.id); setPaletaPref(p.id); }}>
            <i aria-hidden="true"><span style={{ background: p.fondo }} /><span style={{ background: p.acento }} /></i>
            {p.nombre}
          </button>
        ))}
      </div>
    </>
  );
}
