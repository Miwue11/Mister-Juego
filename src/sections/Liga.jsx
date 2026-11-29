import { useEffect, useState } from "react";
import { Card } from "../components/Card.jsx";
import { useAccion } from "../hooks/useAccion.js";
import { displayName, formatMillions, formatSigned, formatWhen } from "../lib/format.js";
import { memberStyle } from "../lib/members.js";
import { getThemePref, setThemePref } from "../lib/theme.js";
import { vincular } from "../services/acciones.js";
import { watchCollection } from "../services/store.js";
import { useJuego } from "../state/JuegoProvider.jsx";
import { APP_CLAUSULAS } from "../config/constants.js";
import { MIEMBROS } from "../../shared/reglas.js";

export function Liga() {
  const j = useJuego();
  return (
    <>
      {!j.me ? <Vincular j={j} /> : <Movimientos j={j} />}
      <Reglas j={j} />
      <Card title="Tema">
        <Tema />
      </Card>
      <p className="note">
        Árbitro: {j.arbitro?.ultimaRevision ? `revisado ${formatWhen(j.arbitro.ultimaRevision)}` : "aún sin revisar"} · <a href={APP_CLAUSULAS}>App de cláusulas</a>
      </p>
    </>
  );
}

function Vincular({ j }) {
  const run = useAccion();
  const libres = MIEMBROS.filter(m => !j.miembros.find(x => x.id === m)?.uid);
  return (
    <Card title="¿Quién eres?">
      <div className="btns">
        {libres.map(m => <button key={m} className="btn ghost" style={memberStyle(m)} onClick={() => run(() => vincular(m, j.uid), `Hola, ${displayName(m)}`)}>{displayName(m)}</button>)}
      </div>
      {!libres.length && <p className="note">Todos vinculados. Si eres tú, abre el juego en el móvil con el que usas la app de cláusulas.</p>}
    </Card>
  );
}

function Movimientos({ j }) {
  const [rows, setRows] = useState([]);
  useEffect(() => watchCollection("juegoMovs", setRows, () => setRows([]), { order: { field: "ts", dir: "desc" }, max: 300 }), []);
  const mios = rows.filter(r => r.member === j.me).slice(0, 40);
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
    ["Cláusula", "×1,5 · cada subida +20 % y cuesta el doble"],
    ["Blindaje", `${c.blindajeHoras} h tras fichar`],
    ["Capitán", c.capitan ? "Sí (×2)" : "No"],
    ["Salarios", c.salarios ? `${c.salarioPct} % por jornada` : "No"],
    ["Venta inmediata", c.ventaInmediata ? `${c.ventaPct} % del valor` : "No"],
    ["Plantilla", `máx. ${c.maxPlantilla}`],
    ["Premios", "7 · 6,5 · 6 · 5,5 · 5 M + 1 M por once ideal"],
    ["Saldo negativo", "0 puntos esa jornada"],
    ["Cambio en directo", "1 por temporada"]
  ];
  return (
    <Card title="Reglas">
      {items.map(([k, v]) => <div key={k} className="row pl"><span className="sub">{k}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
    </Card>
  );
}

function Tema() {
  const [t, setT] = useState(getThemePref());
  const ops = [["light", "Claro"], ["dark", "Oscuro"], ["auto", "Auto"]];
  return <div className="seg seg3">{ops.map(([v, l]) => <button key={v} type="button" className={t === v ? "on" : ""} onClick={() => { setT(v); setThemePref(v); }}>{l}</button>)}</div>;
}
