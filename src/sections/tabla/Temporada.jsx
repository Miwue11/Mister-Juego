// Pestaña «Temporada» de Clasificación: la crónica de la última jornada, récords, puntos por millón de cada
// plantilla, mejores y peores fichajes y tu cara a cara con cada rival. Todo sale de juego/temporada,
// que el árbitro rehace al cerrar cada jornada (el móvil lee un solo documento).
import { VerJugador } from "../../components/VerJugador.jsx";
import { EnlaceMiembro } from "../../components/VerEquipo.jsx";
import { Card, Empty } from "../../components/Card.jsx";
import { Dato } from "../../components/ui.jsx";
import { Cronica } from "../../components/jornada/Cronica.jsx";
import { formatMillions, nombreCorto, plural } from "../../lib/format.js";

const coma = x => String(x ?? "–").replace(".", ",");

// Récord de una jornada y quién ha ganado más.
function Records({ t }) {
  const { jornada, ganadas } = t.records || {};
  return (
    <div className="temp-datos">
      <Dato k="Récord en una jornada" v={jornada ? <><EnlaceMiembro m={jornada.m} /> {coma(jornada.pts)}</> : "–"} />
      <Dato k="Más jornadas ganadas" v={ganadas ? <><EnlaceMiembro m={ganadas.m} /> {ganadas.n}</> : "–"} />
    </div>
  );
}

// Puntos de la temporada y puntos por millón del valor de cada plantilla.
function PorMillon({ t }) {
  const filas = Object.entries(t.miembros || {}).sort((a, b) => (b[1].porMillon ?? -1) - (a[1].porMillon ?? -1));
  return (
    <Card title="Puntos por millón">
      {filas.map(([m, r]) => (
        <div key={m} className="temp-fila">
          <EnlaceMiembro m={m} /><span className="sub">{coma(r.pts)} pts, {plural(r.ganadas, "ganada", "ganadas")}</span>
          <span className="temp-n">{coma(r.porMillon)}<small>pts/M</small></span>
        </div>
      ))}
    </Card>
  );
}

// Lista de fichajes (mejores o peores) con lo que costaron y lo que han dado.
function Fichajes({ j, titulo, lista }) {
  if (!lista?.length) return null;
  return (
    <Card title={titulo}>
      {lista.map(f => (
        <div key={f.id} className="temp-fila">
          <span><VerJugador id={f.id}><b>{nombreCorto(j.porId[f.id]?.n || "?")}</b></VerJugador><br /><span className="sub">{formatMillions(f.precio)}, {coma(f.pts)} pts</span></span>
          <EnlaceMiembro m={f.m} />
          <span className="temp-n">{coma(f.porM)}<small>pts/M</small></span>
        </div>
      ))}
    </Card>
  );
}

// Tu cara a cara: jornadas en las que sacaste más que cada rival, y al revés.
function CaraACara({ j, t }) {
  const rivales = j.miembros.filter(m => m !== j.me && t.miembros?.[m]);
  if (!j.me || !rivales.length) return null;
  return (
    <Card title="Cara a cara">
      <table className="temp-cara">
        <thead><tr><th>Rival</th><th>Tú</th><th>Rival</th></tr></thead>
        <tbody>
          {rivales.map(m => {
            const yo = t.cara?.[j.me]?.[m] || 0, el = t.cara?.[m]?.[j.me] || 0;
            return <tr key={m}><td><EnlaceMiembro m={m} /></td><td className={yo > el ? "gana" : ""}>{yo}</td><td className={el > yo ? "gana" : ""}>{el}</td></tr>;
          })}
        </tbody>
      </table>
    </Card>
  );
}

export function Temporada({ j }) {
  const t = j.temporada;
  if (!t?.jornadas) return <Empty>La temporada se resume al cerrar la primera jornada.</Empty>;
  return (
    <>
      {t.cronica && <Cronica j={j} c={t.cronica} />}
      <Records t={t} />
      <PorMillon t={t} />
      <Fichajes j={j} titulo="Mejores fichajes" lista={t.fichajes?.mejores} />
      <Fichajes j={j} titulo="Peores fichajes" lista={t.fichajes?.peores} />
      <CaraACara j={j} t={t} />
    </>
  );
}
