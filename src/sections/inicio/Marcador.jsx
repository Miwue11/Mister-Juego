import { Cuenta } from "../../components/ui.jsx";

// Tu puesto, tus puntos y lo que falta para el cierre del mercado.
export function Marcador({ j, goTo }) {
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m, e]) => ({ m, total: e.total || 0, valor: j.valorPlantilla(m) }))
    .sort((a, b) => b.total - a.total || b.valor - a.valor);
  const i = filas.findIndex(f => f.m === j.me);
  const cierre = j.mercado?.cierre;
  return (
    <div className="act-marcador">
      <button onClick={() => goTo("jornada")}><small>Puesto</small><b>{i >= 0 ? `${i + 1}º` : "–"}</b><span>de {filas.length || "–"}</span></button>
      <button onClick={() => goTo("jornada")}><small>Puntos</small><b>{i >= 0 ? filas[i].total : "–"}</b><span>{j.actual?.numero ? `Jornada ${j.actual.numero}` : ""}</span></button>
      <button onClick={() => goTo("mercado")}><small>Cierre</small><b className="act-cuenta">{cierre && cierre > Date.now() ? <Cuenta hasta={cierre} /> : "–"}</b><span>mercado</span></button>
    </div>
  );
}
