// Todo lo que la app necesita del juego, en tiempo real.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { cfg, clausulaDe, mapaPuntos, pujaMaxima, valorJuego } from "../../shared/reglas.js";
import { watchSession } from "../services/session.js";
import { watchCollection, watchDoc } from "../services/store.js";

const Ctx = createContext(null);

function useWatchDoc(path) {
  const [v, setV] = useState(undefined);
  useEffect(() => { if (!path) { setV(null); return; } return watchDoc(path, setV, () => setV(null)); }, [path]);
  return v;
}
function useWatchCol(path) {
  const [v, setV] = useState(undefined);
  useEffect(() => { if (!path) { setV(undefined); return; } return watchCollection(path, setV, () => setV([])); }, [path]);
  return v;
}

export function JuegoProvider({ children }) {
  const [uid, setUid] = useState(null);
  const [authError, setAuthError] = useState(null);
  useEffect(() => watchSession(setUid, e => setAuthError(e.message)), []);

  const config = useWatchDoc("juego/config");
  const mercado = useWatchDoc("juego/mercado");
  const valores = useWatchDoc("juego/valores");
  const pool = useWatchDoc("pool/actual");
  const actual = useWatchDoc("jornada/actual");
  const laliga = useWatchDoc("jornada/laliga");
  const arbitro = useWatchDoc("juego/arbitro");
  const miembros = useWatchCol(uid ? "miembros" : null);
  const juegoMiembros = useWatchCol(uid ? "juegoMiembros" : null);
  const equiposRows = useWatchCol(uid ? "juegoEquipos" : null);
  const fichajesRows = useWatchCol(uid ? "juegoFichajes" : null);
  const pujasRows = useWatchCol(uid ? "juegoPujas" : null);
  const ofertasRows = useWatchCol(uid ? "juegoOfertas" : null);
  const cesionesRows = useWatchCol(uid ? "juegoCesiones" : null);
  const n = actual?.numero;
  const jornadaJuego = useWatchDoc(n ? "juegoJornadas/" + n : null);

  const value = useMemo(() => {
    // Primero lo elegido en el juego; si no, el vínculo de la app de cláusulas.
    const me = (juegoMiembros || []).find(m => (m.uids || []).includes(uid))?.id
      || (miembros || []).find(m => m.uid && m.uid === uid)?.id || null;
    const ajuste = valores?.ajuste || {};
    const jugadores = pool?.jugadores || [];
    const porId = Object.fromEntries(jugadores.map(p => [p.id, p]));
    const valorDe = id => valorJuego(porId[id]?.v, ajuste[id]);
    const fichajes = Object.fromEntries((fichajesRows || []).map(f => [f.id, f]));
    const equipos = Object.fromEntries((equiposRows || []).map(e => [e.id, e]));
    const c = cfg(config);
    const plantillaDe = m => Object.values(fichajes).filter(f => f.dueno === m || (f.cesion?.a === m)).map(f => ({ ...porId[f.id], ...f, id: f.id, valor: valorDe(f.id), clausula: clausulaDe(f, valorDe(f.id)), cedidoA: f.cesion?.a || null, cedidoPor: f.cesion?.a === m ? f.dueno : null }));
    const valorPlantilla = m => Object.values(fichajes).filter(f => f.dueno === m).reduce((a, f) => a + valorDe(f.id), 0);
    const miEquipo = me ? equipos[me] || null : null;
    const ready = config !== undefined && pool !== undefined && miembros !== undefined && juegoMiembros !== undefined && equiposRows !== undefined && fichajesRows !== undefined;
    return {
      ready, uid, authError, me, miembros: miembros || [], config: c, configRaw: config, mercado, pool: jugadores, porId, valorDe,
      fichajes, equipos, miEquipo, plantillaDe, valorPlantilla, laliga, actual, jornadaJuego, arbitro,
      misPujas: (pujasRows || []).filter(p => p.member === me),
      ofertas: ofertasRows || [], cesiones: cesionesRows || [],
      ofertasRecibidas: me ? [...(ofertasRows || []), ...(cesionesRows || [])].filter(o => o.estado === "pendiente" && o.a === me).length : 0,
      pujaMax: me && miEquipo ? pujaMaxima(miEquipo.saldo, valorPlantilla(me), c) : 0,
      puntosEnVivo: actual ? mapaPuntos(actual.partidos) : {},
      // Próximo rival de cada equipo de LaLiga en la jornada actual: { idEquipo: { rival, casa, ts, estado } }
      rivales: Object.fromEntries((actual?.partidos || []).flatMap(m => [
        [m.local, { rival: m.visitante, casa: true, ts: m.ts, estado: m.estado }],
        [m.visitante, { rival: m.local, casa: false, ts: m.ts, estado: m.estado }]
      ]))
    };
  }, [uid, authError, config, mercado, valores, pool, actual, laliga, arbitro, miembros, juegoMiembros, equiposRows, fichajesRows, pujasRows, ofertasRows, cesionesRows, jornadaJuego]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useJuego = () => useContext(Ctx);
