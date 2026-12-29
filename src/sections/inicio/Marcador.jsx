// Tarjeta principal del inicio: la jornada que se juega (estado y cuánto falta), tus puntos en ella con tu
// puesto, cuántos titulares tuyos han jugado y, abajo, tu puesto en la general y el cierre del mercado.
import { Cuenta } from "../../components/Cuenta.jsx";
import { useAhora } from "../../components/dinero.jsx";
import { puntosDe } from "../../state/jornadaVista.js";
import { estadoJornada } from "../../lib/partidos/proxima.js";
import { yaJugando } from "../../lib/partidos/yaJugando.js";

// Puesto de cada miembro ordenando por una cifra (desempata la plantilla más valiosa).
function puestoDe(j, cifra) {
  const filas = Object.entries(j.equipos).filter(([, e]) => e.inicio)
    .map(([m]) => ({ m, v: cifra(m) ?? 0, valor: j.valorPlantilla(m) })).sort((a, b) => b.v - a.v || b.valor - a.valor);
  return { puesto: filas.findIndex(f => f.m === j.me) + 1, de: filas.length };
}

// Tarjeta «hero» de la jornada.
export function Marcador({ j, goTo }) {
  const ahora = useAhora(30000);
  const n = j.actual?.numero;
  const partidos = j.actual?.partidos || [];
  const estado = partidos.length ? estadoJornada(partidos, ahora) : null;
  const pts = puntosDe(j);
  const mio = pts?.[j.me];
  const general = puestoDe(j, j.totalDe);
  const enJornada = mio ? puestoDe(j, m => pts[m]?.total) : null;
  const titulares = (mio?.al.titulares || []).filter(id => j.porId[id]);
  const jugados = yaJugando(j, titulares);
  const cuantos = `${jugados} de ${titulares.length} titulares han jugado`;
  const cierre = j.mercado?.cierre;
  return (
    <section className="hero-j">
      <button className="hero-cab" onClick={() => n && goTo("jornada", { n })}>
        <span>{n ? `Jornada ${n}` : "Temporada"}</span>
        {estado && <span className={`hero-estado ${estado.tipo}`}>{estado.tipo === "directo" && <i aria-hidden="true" />}{estado.texto}</span>}
      </button>
      <button className="hero-pts" onClick={() => goTo("tabla", mio ? { vista: "jornada", n } : undefined)}>
        <b>{mio ? mio.total : general.puesto ? j.totalDe(j.me) : "–"}</b>
        <span>{mio ? `puntos, ${enJornada.puesto}º en la jornada` : `puntos, ${general.puesto || "–"}º de ${general.de} en la general`}</span>
      </button>
      {titulares.length > 0 && <div className="hero-barra" role="img" aria-label={cuantos}>
        <i style={{ width: `${Math.round((jugados / titulares.length) * 100)}%` }} /><small>{cuantos}</small>
      </div>}
      <div className="hero-pie">
        <button onClick={() => goTo("tabla")}><small>General</small><b>{general.puesto ? `${general.puesto}º` : "–"}<span> de {general.de}</span></b></button>
        <button onClick={() => goTo("mercado")}><small>Cierre del mercado</small><b>{cierre && cierre > ahora ? <Cuenta hasta={cierre} /> : "–"}</b></button>
      </div>
    </section>
  );
}
