// Todo lo que la app necesita del juego, en tiempo real.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { aplicarMezcla, cfg, clausulaDe, mapaPuntos, pesosDe, pujaMaxima, usaNotas, valorJuego } from "../../shared/reglas.js";
import { watchSession } from "../services/session.js";
import { watchCollection, watchDoc } from "../services/store.js";
import { getLiga, setLiga } from "../lib/liga.js";
import { setColores } from "../lib/members.js";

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

  const [codigo, setCodigoState] = useState(getLiga());
  const cambiarLiga = c => { setLiga(c); setCodigoState(c || null); };
  const liga = useWatchDoc(uid && codigo ? `ligas/${codigo}` : null);
  const usuario = useWatchDoc(uid ? `usuarios/${uid}` : null);
  const L = p => (uid && codigo ? `ligas/${codigo}/${p}` : null);
  const config = useWatchDoc(L("juego/config"));
  const mercado = useWatchDoc(L("juego/mercado"));
  const valores = useWatchDoc(L("juego/valores"));
  const pool = useWatchDoc("pool/actual");
  const fotos = useWatchDoc("fotos/actual");
  const actual = useWatchDoc("jornada/actual");
  const laliga = useWatchDoc("jornada/laliga");
  const arbitro = useWatchDoc(L("juego/arbitro"));

  const equiposRows = useWatchCol(L("juegoEquipos"));
  const fichajesRows = useWatchCol(L("juegoFichajes"));
  const pujasRows = useWatchCol(L("juegoPujas"));
  const ofertasRows = useWatchCol(L("juegoOfertas"));
  const cesionesRows = useWatchCol(L("juegoCesiones"));
  const n = actual?.numero;
  const jornadaJuego = useWatchDoc(n ? L("juegoJornadas/" + n) : null);
  const pesos = pesosDe(config);
  const notas = useWatchDoc(n && usaNotas(pesos) ? "notas/j" + n : null);

  const value = useMemo(() => {
    // Quién soy en esta liga: el miembro que tiene el uid de este móvil.
    const miembrosLiga = liga?.miembros || {};
    const me = Object.entries(miembrosLiga).find(([, m]) => (m.uids || []).includes(uid))?.[0] || null;
    setColores(Object.fromEntries(Object.entries(miembrosLiga).map(([k, m]) => [k, m.color])));
    const miembros = Object.keys(miembrosLiga).sort((a, b) => (miembrosLiga[a].unido || 0) - (miembrosLiga[b].unido || 0));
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
    const ready = uid != null && usuario !== undefined && pool !== undefined && (!codigo || (liga !== undefined && config !== undefined && (!me || (equiposRows !== undefined && fichajesRows !== undefined))));
    return {
      ready, uid, authError, me, miembros, codigo, liga, cambiarLiga, misLigas: usuario?.ligas || [],
      esAdmin: !!(me && miembrosLiga[me]?.admin), config: c, configRaw: config, mercado, pool: jugadores, porId, valorDe,
      fichajes, equipos, miEquipo, plantillaDe, valorPlantilla, laliga, actual, jornadaJuego, arbitro,
      misPujas: (pujasRows || []).filter(p => p.member === me),
      misVentas: (mercado?.items || []).filter(i => me && i.vendedor === me),
      ofertas: ofertasRows || [], cesiones: cesionesRows || [],
      ofertasRecibidas: me ? [...(ofertasRows || []), ...(cesionesRows || [])].filter(o => o.estado === "pendiente" && o.a === me).length
        + (mercado?.items || []).filter(i => i.vendedor === me && i.oferta?.estado === "pendiente").length : 0,
      pujaMax: me && miEquipo ? pujaMaxima(miEquipo.saldo, valorPlantilla(me), c) : 0,
      // Saldo futuro (como Mister): lo que tendrás al cierre si se cumplen tus pujas y las ventas aceptadas.
      saldoFuturo: me && miEquipo ? (miEquipo.saldo || 0) - (pujasRows || []).filter(p => p.member === me).reduce((a, p) => a + p.cantidad, 0)
        + (mercado?.items || []).filter(i => i.vendedor === me && i.oferta?.estado === "aceptada").reduce((a, i) => a + i.oferta.cantidad, 0) : 0,
      fotos: fotos?.jugadores || {},
      puntosEnVivo: actual ? aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, pesos) : {},
      pesos,
      // Próximo rival de cada equipo de LaLiga en la jornada actual: { idEquipo: { rival, casa, ts, estado } }
      rivales: Object.fromEntries((actual?.partidos || []).flatMap(m => [
        [m.local, { rival: m.visitante, casa: true, ts: m.ts, estado: m.estado }],
        [m.visitante, { rival: m.local, casa: false, ts: m.ts, estado: m.estado }]
      ]))
    };
  }, [uid, authError, codigo, liga, usuario, config, mercado, valores, pool, actual, laliga, arbitro, equiposRows, fichajesRows, pujasRows, ofertasRows, cesionesRows, jornadaJuego, notas, fotos]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useJuego = () => useContext(Ctx);
