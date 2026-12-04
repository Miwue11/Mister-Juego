// Todo lo que la app necesita del juego, en tiempo real.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { aplicarMezcla, cfg, clausulaDe, jornadasClausulas, jornadasVivas, mapaPuntos, pesosDe, pujaMaxima, usaNotas, valorJuego } from "../../shared/reglas.js";
import { watchSession } from "../services/session.js";
import { watchCollection, watchDoc } from "../services/store.js";
import { getLiga, setLiga } from "../lib/liga.js";
import { accionesDe } from "../services/acciones/index.js";
import { setColores } from "../lib/members.js";

const Ctx = createContext(null);

// Escucha un documento. Si falla (sin sesión todavía, red caída al volver de otra app…) reintenta
// unas veces en vez de quedarse vacío hasta recargar: antes, un nuevo usuario que entraba desde
// WhatsApp se quedaba sin la lista de jugadores (pool vacío) y no podía rellenar su equipo.
// El valor va unido a la ruta que lo dio: al cambiar de ruta (por ejemplo, al llegar la sesión) no se
// ve nunca el valor de la ruta anterior. Devuelve undefined mientras carga, null si no existe.
export function useWatchDocInfo(path) {
  const [st, setSt] = useState({ p: null, v: undefined, existe: undefined, error: false });
  const [intento, setIntento] = useState(0);
  useEffect(() => setIntento(0), [path]);
  useEffect(() => {
    if (!path) return;
    let t;
    const off = watchDoc(path, v => setSt({ p: path, v, existe: v !== null, error: false }), () => {
      setSt(x => (x.p === path && x.v !== undefined ? { ...x, error: true } : { p: path, v: null, existe: undefined, error: true }));
      if (intento < 6) t = setTimeout(() => setIntento(i => i + 1), 2000 * (intento + 1));
    });
    return () => { clearTimeout(t); off(); };
  }, [path, intento]);
  if (!path) return { v: null, existe: undefined, error: false };
  return st.p === path ? st : { v: undefined, existe: undefined, error: false };
}
// Solo el valor del documento (undefined mientras carga, null si no existe).
export const useWatchDoc = path => useWatchDocInfo(path).v;
// Una colección en tiempo real, con reintentos si falla (undefined mientras carga).
export function useWatchCol(path, filtro) {
  const [v, setV] = useState(undefined);
  const [intento, setIntento] = useState(0);
  const clave = filtro ? filtro.join("=") : "";
  useEffect(() => setIntento(0), [path, clave]);
  useEffect(() => {
    if (!path) { setV(undefined); return; }
    let t;
    const off = watchCollection(path, setV, () => { setV(x => x ?? []); if (intento < 6) t = setTimeout(() => setIntento(i => i + 1), 2000 * (intento + 1)); }, { filtro });
    return () => { clearTimeout(t); off(); };
  }, [path, clave, intento]);
  return v;
}

// Estado del juego para toda la app: sesión, liga elegida, sus datos en tiempo real y cálculos derivados.
export function JuegoProvider({ children }) {
  const [uid, setUid] = useState(null);
  const [authError, setAuthError] = useState(null);
  useEffect(() => watchSession(setUid, e => setAuthError(e.message)), []);

  const [codigo, setCodigoState] = useState(getLiga());
  const [portada, setPortada] = useState(null); // al salir a la portada, ¿abrir «Crear» o «Unirse»?
  // Acciones atadas a la liga abierta: si cambias de liga, las nuevas van a la nueva y las que estaban
  // en marcha terminan en la suya.
  const acc = useMemo(() => (codigo ? accionesDe(codigo) : null), [codigo]);
  const cambiarLiga = c => { setLiga(c); setCodigoState(c || null); };
  const irAPortada = modo => { setPortada(modo || null); cambiarLiga(null); };
  const ligaInfo = useWatchDocInfo(uid && codigo ? `ligas/${codigo}` : null);
  const liga = ligaInfo.v;
  // La liga ya no existe (la ha borrado el admin): de vuelta a «Mis ligas». Solo si Firestore ha
  // confirmado que no existe, nunca por un error de lectura (sin red, cuota…).
  useEffect(() => { if (ligaInfo.existe === false && !ligaInfo.error) cambiarLiga(null); }, [ligaInfo.existe, ligaInfo.error]);
  const usuario = useWatchDoc(uid ? `usuarios/${uid}` : null);
  const L = p => (uid && codigo ? `ligas/${codigo}/${p}` : null);
  const config = useWatchDoc(L("juego/config"));
  const mercado = useWatchDoc(L("juego/mercado"));
  const valores = useWatchDoc(L("juego/valores"));
  const pool = useWatchDoc(uid ? "pool/actual" : null);
  const estadoMister = useWatchDoc(uid ? "mister/estado" : null);   // sesión de Mister: ok, caducidad
  const fotos = useWatchDoc(uid ? "fotos/actual" : null);
  const actual = useWatchDoc(uid ? "jornada/actual" : null);
  const laliga = useWatchDoc(uid ? "jornada/laliga" : null);
  // Calendario de todas las jornadas (lo guarda la app de cláusulas leyendo Mister), con adelantados y aplazados.
  const calendario = useWatchDoc(uid ? "jornada/calendario" : null);
  const arbitro = useWatchDoc(L("juego/arbitro"));

  const equiposRows = useWatchCol(L("juegoEquipos"));
  const fichajesRows = useWatchCol(L("juegoFichajes"));
  // Quién soy en esta liga (para leer solo mi saldo y mis pujas, que nadie más puede ver).
  const yo = Object.entries(liga?.miembros || {}).find(([, m]) => (m.uids || []).includes(uid))?.[0] || null;
  const miSaldo = useWatchDoc(yo ? L("juegoSaldos/" + yo) : null);
  const pujasRows = useWatchCol(yo ? L("juegoPujas") : null, yo ? ["member", yo] : null);
  // Solo las pendientes: las aceptadas, rechazadas y caducadas no se enseñan en ningún sitio y, si se
  // leyeran todas, cada vez que alguien abre la app se pagaría una lectura por cada una del historial.
  const ofertasRows = useWatchCol(L("juegoOfertas"), ["estado", ["pendiente", "acordada"]]);
  const cesionesRows = useWatchCol(L("juegoCesiones"), ["estado", "pendiente"]);
  const ventasRows = useWatchCol(L("juegoVentas"));
  const perfilesRows = useWatchCol(L("juegoPerfiles"));
  const n = actual?.numero;
  const jornadaJuego = useWatchDoc(n ? L("juegoJornadas/" + n) : null);
  const pesos = pesosDe(config);
  const notas = useWatchDoc(uid && n && usaNotas(pesos) ? "notas/j" + n : null);

  const value = useMemo(() => {
    // Quién soy en esta liga: el miembro que tiene el uid de este móvil.
    const miembrosLiga = liga?.miembros || {};
    const me = Object.entries(miembrosLiga).find(([, m]) => (m.uids || []).includes(uid))?.[0] || null;
    setColores(Object.fromEntries(Object.entries(miembrosLiga).map(([k, m]) => [k, m.color])));
    const miembros = Object.keys(miembrosLiga).sort((a, b) => (miembrosLiga[a].unido || 0) - (miembrosLiga[b].unido || 0));
    const ajuste = valores?.ajuste || {};
    const jugadores = pool?.jugadores || [];
    const porId = Object.fromEntries(jugadores.map(p => [p.id, p]));
    // El valor que publica el árbitro es el que comprueban las reglas de la base de datos al cobrar y pagar.
    const valorDe = id => valores?.valor?.[String(id)] ?? valorJuego(porId[id]?.v, ajuste[id]);
    const fichajes = Object.fromEntries((fichajesRows || []).map(f => [f.id, f]));
    const equipos = Object.fromEntries((equiposRows || []).map(e => [e.id, e]));
    const c = cfg(config);
    const plantillaDe = m => Object.values(fichajes).filter(f => f.dueno === m || (f.cesion?.a === m)).map(f => ({ ...porId[f.id], ...f, id: f.id, valor: valorDe(f.id), clausula: clausulaDe(f, valorDe(f.id), c), cedidoA: f.cesion?.a || null, cedidoPor: f.cesion?.a === m ? f.dueno : null }));
    const valorPlantilla = m => Object.values(fichajes).filter(f => f.dueno === m).reduce((a, f) => a + valorDe(f.id), 0);
    const miEquipo = me && equipos[me] ? { ...equipos[me], saldo: miSaldo?.saldo ?? 0, limite: miSaldo?.limite ?? 0 } : null;
    // Mercado tal y como lo verás en unos minutos: tus ventas pedidas (juegoVentas) ya aparecen,
    // las que has quitado desaparecen y tu respuesta a la oferta de la liga se ve al momento.
    const ventas = Object.fromEntries((ventasRows || []).map(v => [String(v.id), v]));
    const merc = mercado ? (() => {
      const items = (mercado.items || []).filter(i => !i.vendedor || ventas[String(i.id)]?.vendedor === i.vendedor).map(i => {
        const r = i.vendedor && ventas[String(i.id)]?.respuesta;
        return r && i.oferta?.estado === "pendiente" && r.ts >= (i.oferta.ts || 0) ? { ...i, oferta: { ...i.oferta, estado: r.estado } } : i;
      });
      const ya = new Set(items.map(i => String(i.id)));
      for (const v of ventasRows || []) if (!ya.has(String(v.id)) && fichajes[v.id]?.dueno === v.vendedor) items.push({ id: fichajes[v.id].id ?? v.id, desde: v.desde, hasta: null, vendedor: v.vendedor, pendiente: true });
      return { ...mercado, items };
    })() : mercado;
    const ready = uid != null && usuario !== undefined && pool !== undefined && (!codigo || (liga !== undefined && config !== undefined && (!me || (equiposRows !== undefined && fichajesRows !== undefined && miSaldo !== undefined))));
    return {
      fotosMiembros: Object.fromEntries((perfilesRows || []).map(r => [r.id, r.foto])),
      ready, uid, authError, me, miembros, codigo, liga, cambiarLiga, irAPortada, portada, acc, misLigas: usuario?.ligas || [],
      esAdmin: !!(me && miembrosLiga[me]?.admin), config: c, configRaw: config, mercado: merc, pool: jugadores, porId, valorDe,
      // Fuente de los datos de Mister: respaldo de FutbolFantasy si la sesión ha caído, y cuándo caduca.
      fuenteValores: pool?.fuente || "mister", misterOk: estadoMister?.ok !== false, misterCaduca: estadoMister?.caduca || null,
      fichajes, equipos, miEquipo, plantillaDe, valorPlantilla, laliga, calendario, actual, jornadaJuego, arbitro,
      misPujas: (pujasRows || []).filter(p => p.member === me),
      misVentas: (merc?.items || []).filter(i => me && i.vendedor === me),
      ofertas: ofertasRows || [], cesiones: cesionesRows || [],
      ofertasRecibidas: me ? [...(ofertasRows || []), ...(cesionesRows || [])].filter(o => o.estado === "pendiente" && o.a === me).length
        + (merc?.items || []).filter(i => i.vendedor === me && i.oferta?.estado === "pendiente").length : 0,
      pujaMax: me && miEquipo ? pujaMaxima(miEquipo.saldo, valorPlantilla(me), c) : 0,
      // Saldo futuro (como Mister): lo que tendrás al cierre si se cumplen tus pujas y las ventas aceptadas.
      saldoFuturo: me && miEquipo ? (miEquipo.saldo || 0) - (pujasRows || []).filter(p => p.member === me).reduce((a, p) => a + p.cantidad, 0)
        + (merc?.items || []).filter(i => i.vendedor === me && i.oferta?.estado === "aceptada").reduce((a, i) => a + i.oferta.cantidad, 0) : 0,
      fotos: fotos?.jugadores || {},
      puntosEnVivo: actual ? aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, pesos) : {},
      pesos,
      // Otras jornadas en juego, que empiezan pronto (también por adelantados) o acaban de terminar.
      enCurso: jornadasVivas(calendario?.jornadas, actual?.numero || 0, Date.now()),
      // Para saber si los clausulazos están cerrados (las 24 h antes de que empiece cada jornada).
      jornadasClausulas: jornadasClausulas(actual, calendario?.jornadas),
      // Próximo rival de cada equipo de LaLiga en la jornada actual: { idEquipo: { rival, casa, ts, estado } }
      rivales: Object.fromEntries((actual?.partidos || []).flatMap(m => [
        [m.local, { rival: m.visitante, casa: true, ts: m.ts, estado: m.estado }],
        [m.visitante, { rival: m.local, casa: false, ts: m.ts, estado: m.estado }]
      ]))
    };
  }, [uid, authError, codigo, liga, usuario, config, mercado, valores, pool, actual, laliga, calendario, arbitro, estadoMister, equiposRows, fichajesRows, pujasRows, ofertasRows, cesionesRows, ventasRows, perfilesRows, jornadaJuego, notas, fotos, portada, miSaldo, acc]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// Acceso al estado del juego desde cualquier componente.
export const useJuego = () => useContext(Ctx);
