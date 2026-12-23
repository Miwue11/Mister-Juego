// Arma el valor del contexto del juego a partir de la sesión y de los datos en tiempo real (función pura salvo los colores).
import { aplicarMezcla, cfg, conPagados, jornadasClausulas, jornadasVivas, mapaPuntos, pesosDe, pujaMaxima, valorJuego } from "../../shared/reglas.js";
import { mercadoVisto, ofertasPendientesPara, pendientesDeCierre, plantillaDeMiembro, rivalesDe, saldoFuturo, valorPlantillaDe } from "./derivados.js";
import { setColores } from "../lib/members.js";

export function construirValor(ses, d) {
  const { uid, authError, codigo, liga, cambiarLiga, irAPortada, portada, acc } = ses;
  const { usuario, config, mercado, valores, pool, estadoMister, fotos, actual, laliga, calendario, arbitro, temporada, equiposRows, fichajesRows,
    miSaldo, misFavoritos, pujasRows, ofertasRows, cesionesRows, ventasRows, perfilesRows, jornadaJuego, abiertasRows, notas } = d;
  const pesos = pesosDe(config);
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
  const plantillaDe = m => plantillaDeMiembro(m, fichajes, porId, valorDe, c);
  const valorPlantilla = m => valorPlantillaDe(m, fichajes, valorDe);
  const miEquipo = me && equipos[me] ? { ...equipos[me], saldo: miSaldo?.saldo ?? 0, limite: miSaldo?.limite ?? 0 } : null;
  // Mercado tal y como lo verás en unos minutos (con tus ventas y respuestas recientes).
  const merc = mercadoVisto(mercado, ventasRows, fichajes);
  const pendientes = pendientesDeCierre(abiertasRows, actual?.numero);
  const ready = uid != null && usuario !== undefined && pool !== undefined && (!codigo || (liga !== undefined && config !== undefined && (!me || (equiposRows !== undefined && fichajesRows !== undefined && miSaldo !== undefined))));
  return {
    favoritos: new Set((misFavoritos?.ids || []).map(String)),
    fotosMiembros: Object.fromEntries((perfilesRows || []).map(r => [r.id, r.foto])),
    ready, uid, authError, me, miembros, codigo, liga, cambiarLiga, irAPortada, portada, acc, misLigas: usuario?.ligas || [], ligasSinAvisos: usuario?.ligasSinAvisos || [],
    esAdmin: !!(me && miembrosLiga[me]?.admin), config: c, configRaw: config, mercado: merc, pool: jugadores, porId, valorDe,
    // Fuente de los datos de Mister: respaldo de FutbolFantasy si la sesión ha caído, y cuándo caduca.
    fuenteValores: pool?.fuente || "mister", misterOk: estadoMister?.ok !== false, misterCaduca: estadoMister?.caduca || null,
    fichajes, equipos, miEquipo, plantillaDe, valorPlantilla, laliga, calendario, actual, jornadaJuego, arbitro, temporada: temporada || null,
    // Total de la temporada de un miembro, con las jornadas jugadas que aún no se han cerrado.
    totalDe: m => (equipos[m]?.total || 0) + (pendientes.puntos[m] || 0), jornadasPendientes: pendientes.numeros,
    misPujas: (pujasRows || []).filter(p => p.member === me),
    misVentas: (merc?.items || []).filter(i => me && i.vendedor === me),
    ofertas: ofertasRows || [], cesiones: cesionesRows || [],
    ofertasRecibidas: ofertasPendientesPara(me, ofertasRows, cesionesRows, merc?.items),
    pujaMax: me && miEquipo ? pujaMaxima(miEquipo.saldo, valorPlantilla(me), c) : 0,
    // Saldo futuro (como Mister): lo que tendrás al cierre si se cumplen tus pujas y las ventas aceptadas.
    saldoFuturo: me && miEquipo ? saldoFuturo(me, miEquipo.saldo, pujasRows, merc?.items) : 0,
    fotos: fotos?.jugadores || {},
    puntosEnVivo: actual ? conPagados(aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, pesos), jornadaJuego) : {},
    pesos,
    // Otras jornadas en juego, que empiezan pronto (también por adelantados) o acaban de terminar.
    enCurso: jornadasVivas(calendario?.jornadas, actual?.numero || 0, Date.now()),
    // Para saber si los clausulazos están cerrados (las 24 h antes de que empiece cada jornada).
    jornadasClausulas: jornadasClausulas(actual, calendario?.jornadas),
    // Próximo rival de cada equipo de LaLiga en la jornada actual: { idEquipo: { rival, casa, ts, estado } }
    rivales: rivalesDe(actual?.partidos)
  };
}
