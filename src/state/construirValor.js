// Arma el valor del contexto del juego a partir de la sesión y de los datos en tiempo real (función pura salvo los colores).
import { aplicarMezcla, cfg, conPagados, deudaConVentas, deudaMaxima, jornadasClausulas, jornadasVivas, mapaPuntos, pesosDe, plantillaLlena, pujaMaxima, valorJuego, ventasAceptadas } from "../../shared/reglas.js";
import { mercadoVisto, ofertasPendientesPara, pendientesDeCierre, plantillaDeMiembro, rivalesDe, saldoFuturo, valorPlantillaDe } from "./derivados.js";
import { setColores } from "../lib/members.js";
import { conMiBorrador, equiposVisibles, oncePrivado } from "../lib/onceVisible.js";

// Quién soy en esta liga (el miembro que tiene el uid de este móvil) y los miembros por orden de entrada.
function miembrosYYo(liga, uid) {
  const miembrosLiga = liga?.miembros || {};
  const me = Object.entries(miembrosLiga).find(([, m]) => (m.uids || []).includes(uid))?.[0] || null;
  setColores(Object.fromEntries(Object.entries(miembrosLiga).map(([k, m]) => [k, m.color])));
  const miembros = Object.keys(miembrosLiga).sort((a, b) => (miembrosLiga[a].unido || 0) - (miembrosLiga[b].unido || 0));
  return { me, miembros, esAdmin: !!(me && miembrosLiga[me]?.admin) };
}

// ¿Están ya todos los datos para pintar la app? (hasta entonces se enseña la carga)
function estaListo(uid, d, codigo, liga, me) {
  const { usuario, pool, config, equiposRows, fichajesRows, miSaldo } = d;
  const miLiga = liga !== undefined && config !== undefined && (!me || (equiposRows !== undefined && fichajesRows !== undefined && miSaldo !== undefined));
  return uid != null && usuario !== undefined && pool !== undefined && (!codigo || miLiga);
}

// Plantillas, equipos y valores de los jugadores de esta liga.
function datosPlantilla(d, me, c) {
  const { valores, pool, equiposRows, fichajesRows, miSaldo, miBorrador } = d;
  const ajuste = valores?.ajuste || {};
  const jugadores = pool?.jugadores || [];
  const porId = Object.fromEntries(jugadores.map(p => [p.id, p]));
  // El valor que publica el árbitro es el que comprueban las reglas de la base de datos al cobrar y pagar.
  const valorDe = id => valores?.valor?.[String(id)] ?? valorJuego(porId[id]?.v, ajuste[id]);
  const fichajes = Object.fromEntries((fichajesRows || []).map(f => [f.id, f]));
  const equipos = conMiBorrador(Object.fromEntries((equiposRows || []).map(e => [e.id, e])), me, miBorrador);
  const miEquipo = me && equipos[me] ? { ...equipos[me], saldo: miSaldo?.saldo ?? 0, limite: miSaldo?.limite ?? 0 } : null;
  return {
    pool: jugadores, porId, valorDe, fichajes, equipos, miEquipo,
    plantillaDe: m => plantillaDeMiembro(m, fichajes, porId, valorDe, c),
    valorPlantilla: m => valorPlantillaDe(m, fichajes, valorDe),
  };
}

// Mercado, pujas, ofertas y saldo futuro de quien juega.
function datosMercado(d, me, p) {
  const { mercado, ventasRows, pujasRows, ofertasRows, cesionesRows } = d;
  const { miEquipo, valorPlantilla } = p;
  const c = p.c;
  // Mercado tal y como lo verás en unos minutos (con tus ventas y respuestas recientes).
  const merc = mercadoVisto(mercado, ventasRows, p.fichajes);
  // Dinero de lo que has aceptado vender (a la liga o a otro miembro): cuenta ya, aunque se cobre en el cierre.
  const ventas = me && miEquipo ? ventasAceptadas(me, merc?.items, ofertasRows, p.fichajes) : 0;
  const deudaViva = me && miEquipo ? deudaConVentas(valorPlantilla(me), ventas, c) : 0;
  return {
    mercado: merc,
    ventasAceptadas: ventas,
    // ¿Tiene `m` la plantilla llena? Cuentan sus jugadores y las compras que ya le han aceptado (pendientes del cierre).
    plantillaLlena: m => plantillaLlena(m, p.plantillaDe(m), ofertasRows, c),
    // Lo que puedes quedarte en negativo al gastar. El árbitro reconoce tus ventas aceptadas en unos minutos: hasta
    // entonces las reglas siguen con su cifra (limite), así que se usa la menor.
    deudaMax: Math.min(deudaViva, deudaMaxima(miEquipo?.limite)),
    deudaViva,
    deudaPendiente: Math.max(0, deudaViva - deudaMaxima(miEquipo?.limite)),
    misPujas: (pujasRows || []).filter(x => x.member === me),
    misVentas: (merc?.items || []).filter(i => me && i.vendedor === me),
    ofertas: ofertasRows || [], cesiones: cesionesRows || [],
    ofertasRecibidas: ofertasPendientesPara(me, ofertasRows, cesionesRows, merc?.items),
    pujaMax: me && miEquipo ? pujaMaxima(miEquipo.saldo, valorPlantilla(me), c) + ventas : 0,
    // Saldo futuro (como Mister): lo que tendrás al cierre si se cumplen tus pujas y las ventas aceptadas.
    saldoFuturo: me && miEquipo ? saldoFuturo(me, miEquipo.saldo, pujasRows, merc?.items, ofertasRows, p.fichajes) : 0,
  };
}

// Jornada actual, calendario, puntos en vivo y rivales.
function datosJornada(d, pesos) {
  const { actual, calendario, jornadaJuego, notas } = d;
  return {
    puntosEnVivo: actual ? conPagados(aplicarMezcla(mapaPuntos(actual.partidos), notas?.jugadores || {}, pesos), jornadaJuego) : {},
    // Otras jornadas en juego, que empiezan pronto (también por adelantados) o acaban de terminar.
    enCurso: jornadasVivas(calendario?.jornadas, actual?.numero || 0, Date.now()),
    // Para saber si los clausulazos están cerrados (las 24 h antes de que empiece cada jornada).
    jornadasClausulas: jornadasClausulas(actual, calendario?.jornadas),
    // Próximo rival de cada equipo de LaLiga en la jornada actual: { idEquipo: { rival, casa, ts, estado } }
    rivales: rivalesDe(actual?.partidos),
  };
}

export function construirValor(ses, d) {
  const { uid, authError, codigo, liga, cambiarLiga, irAPortada, portada, acc } = ses;
  const { usuario, config, estadoMister, pool, fotos, actual, laliga, calendario, arbitro, temporada,
    misFavoritos, perfilesRows, jornadaJuego, abiertasRows, notas } = d;
  const pesos = pesosDe(config);
  const { me, miembros, esAdmin } = miembrosYYo(liga, uid);
  const c = cfg(config);
  const p = { ...datosPlantilla(d, me, c), c };
  const mer = datosMercado(d, me, p);
  const pendientes = pendientesDeCierre(abiertasRows, actual?.numero);
  return {
    favoritos: new Set((misFavoritos?.ids || []).map(String)),
    fotosMiembros: Object.fromEntries((perfilesRows || []).map(r => [r.id, r.foto])),
    ready: estaListo(uid, d, codigo, liga, me), uid, authError, me, miembros, codigo, liga, cambiarLiga, irAPortada, portada, acc,
    saliendo: !!d.miBaja,
    misLigas: usuario?.ligas || [], ligasSinAvisos: usuario?.ligasSinAvisos || [],
    esAdmin, config: c, configRaw: config,
    // Fuente de los datos de Mister: respaldo de FutbolFantasy si la sesión ha caído, y cuándo caduca.
    fuenteValores: pool?.fuente || "mister", misterOk: estadoMister?.ok !== false, misterCaduca: estadoMister?.caduca || null,
    pool: p.pool, porId: p.porId, valorDe: p.valorDe, fichajes: p.fichajes, equipos: equiposVisibles(p.equipos, jornadaJuego, me), miEquipo: p.miEquipo,
    plantillaDe: p.plantillaDe, valorPlantilla: p.valorPlantilla,
    oncePrivado: oncePrivado(abiertasRows, d.miBorrador),
    laliga, calendario, actual, jornadaJuego, arbitro, temporada: temporada || null,
    // Total de la temporada de un miembro, con las jornadas jugadas que aún no se han cerrado.
    totalDe: m => (p.equipos[m]?.total || 0) + (pendientes.puntos[m] || 0), jornadasPendientes: pendientes.numeros,
    ...mer,
    fotos: fotos?.jugadores || {},
    pesos,
    ...datosJornada(d, pesos),
  };
}
