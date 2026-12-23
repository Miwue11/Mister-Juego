// Puntuación de las jornadas abiertas: puntos de cada miembro, cierre de la jornada, premios y salarios.
import { aplicarMezcla, alineacionValida, cfg, cierrePermitido, cronicaJornada, estadoEquipos, jornadaAcabada, mapaPuntos, mprCompleto, onceIdeal, pesosDe, premiosJornada, puntosPagados, puntuar, usaMpr, usaNotas } from "../../../shared/reglas.js";
import { Caja, FV, log, now, valorPlantilla } from "../base.mjs";
import { aplicarMpr } from "../../notas/mprFuente.mjs";
import { jugadoresDeMister } from "../../notas/fotos.mjs";

// Respaldo sin Mister: si su jornada lleva más de 6 h sin actualizarse (sesión caída), los partidos que
// FutbolFantasy da por terminados (notas/j{n}, ya emparejados con los de Mister) cuentan como jugados.
function partidosConRespaldo(mj, notasDoc) {
  const misterParado = now - (mj.actualizado || 0) > 6 * 36e5;
  if (!misterParado) return { partidos: mj.partidos || [], porRespaldo: false };
  const terminadosFF = new Set(Object.values(notasDoc?.partidos || {}).filter(p => p.terminado && p.mister).map(p => String(p.mister)));
  const partidos = (mj.partidos || []).map(p => (p.estado !== "played" && terminadosFF.has(String(p.id)) ? { ...p, estado: "played", respaldo: true } : p));
  return { partidos, porRespaldo: partidos.some(p => p.respaldo) };
}

// Puntos, detalle, aciertos del once ideal, valor de la plantilla y saldo negativo al empezar de cada miembro.
export function puntosDeMiembros(s, jj, pts, mj) {
  const estados = estadoEquipos(mj.partidos);
  // Once ideal con la puntuación de la liga (no el de Mister): cambia según el sistema de puntos elegido.
  const idealIds = new Set((onceIdeal(pts)?.jugadores || []).map(p => String(p.id)));
  const c = cfg(s.config);
  const puntos = {}, enIdeal = {}, valor = {}, detalle = {}, enNegativo = {};
  for (const [m, al0] of Object.entries(jj.fijas || jj.alineaciones || {})) {
    const al = alineacionValida(jj.alineaciones?.[m], jj.fijas?.[m] || al0);
    const r = puntuar(al, pts, { capitan: c.capitan, suplentes: c.suplentes, estados });
    puntos[m] = al.cero ? 0 : r.total;
    detalle[m] = r.detalle;
    enIdeal[m] = r.detalle.filter(x => idealIds.has(String(x.quien))).length;
    valor[m] = al.valor || 0;
    enNegativo[m] = !!al.cero;
  }
  return { puntos, detalle, enIdeal, valor, enNegativo };
}

// Aplazados: la jornada sigue abierta hasta que se jueguen (o se cancelen oficialmente).
// Todas las ligas cierran a la vez, sea cual sea su fórmula: unas 12 h después del último partido y con las notas de los
// cronistas, SofaScore y MPR completas (o a los 3 días).
async function jornadaCerrable(db, partidos, porRespaldo, { mj, notasDoc, conNotas, mprDoc }) {
  const acabada = jornadaAcabada(partidos) && (mj.estado === "finished" || mj.cerrada || mj.premios || porRespaldo);
  if (!acabada || !conNotas) return acabada;
  const ultimo = Math.max(...partidos.filter(p => p.estado === "played").map(p => p.ts || 0));
  const listas = !!notasDoc?.completa && mprCompleto(partidos, mprDoc || await leerMpr(db, mj.numero));
  return cierrePermitido(ultimo, listas, now);
}

async function pagarPremios(db, s, caja, n, { puntos, enIdeal, valor, enNegativo }) {
  const c = cfg(s.config);
  const premios = premiosJornada(puntos, enIdeal, valor, c, enNegativo);
  for (const [m, p] of Object.entries(premios)) {
    if (p.total) await caja.mov(m, p.total, `Premio jornada ${n}: ${p.puesto}º${p.ideal ? ` + ${p.ideal / 1e6} M once ideal` : ""}`, "premio");
    await caja.op(b => b.set(db.doc("juegoEquipos/" + m), { total: FV.increment(puntos[m]), jornadas: FV.increment(1) }, { merge: true }));
  }
  if (c.salarios) for (const m of Object.keys(premios)) {
    const sal = Math.round(valorPlantilla(s, m) * c.salarioPct / 100);
    if (sal) await caja.mov(m, -sal, `Salarios jornada ${n} (${c.salarioPct} %)`, "salario");
  }
  return premios;
}

// Totales de la general antes de sumar esta jornada (los de s son los leídos al empezar la pasada).
export const totalesAntes = s => Object.fromEntries([...(s.miembros || Object.keys(s.equipos || {}))].map(m => [m, s.equipos?.[m]?.total || 0]));

// Crónica de la jornada recién cerrada (ver shared/reglas/cronica.js). Si algo falla, sin crónica: nunca
// debe impedir cerrar la jornada ni pagar los premios.
export function cronicaDe(s, jj, n, premios, puntos, detalle, pts, antes) {
  try {
    return cronicaJornada({ numero: n, premios, puntos, detalle, alineaciones: jj.fijas || jj.alineaciones || {}, pts, fichajes: s.fichajes || {}, totalesAntes: antes || totalesAntes(s) });
  } catch (e) {
    console.warn(`Crónica de la jornada ${n}:`, e.message);
    return null;
  }
}

// Resumen para el tablón: clasificación con premios, el mejor jugador de la jornada, el farolillo rojo y la crónica.
async function anunciarJornada(s, caja, n, premios, detalle, cronica) {
  const ranking = Object.entries(premios).sort((a, b) => a[1].puesto - b[1].puesto)
    .map(([m, p]) => ({ m, pts: p.pts, puesto: p.puesto, premio: p.total, ideal: p.idealN || 0 }));
  if (!ranking.length) return;
  let mejor = null;
  for (const [m, det] of Object.entries(detalle || {})) for (const d of det || []) {
    if (d.quien && (mejor === null || d.pts > mejor.pts)) mejor = { id: d.quien, m, pts: d.pts };
  }
  const ultimo = ranking.length > 2 ? ranking[ranking.length - 1] : null;
  await caja.evento({ tipo: "jornada", numero: n, ranking, mejor, ultimo: ultimo?.m || null, cronica,
    texto: `Jornada ${n}: gana ${ranking[0].m} con ${ranking[0].pts} puntos${ultimo ? `. Farolillo rojo: ${ultimo.m}` : ""}`,
    titulo: `Jornada ${n}`, para: [...s.miembros], tab: "muro" });
}

// Puntos MPR de la jornada n (mpr/c{n}), o null.
const leerMpr = async (db, n) => (await db.doc("mpr/c" + n).get()).data() || null;

// Notas de cada jugador con el MPR puesto directamente desde su documento (mpr/c{n}), el mismo que da permiso para cerrar:
// la copia de notas/j{n} puede ir por detrás, y la liga pagaría con los puntos de Mister.
function notasConMpr(notasDoc, mprDoc, mj) {
  const doc = { jugadores: { ...(notasDoc?.jugadores || {}) } };
  aplicarMpr(doc, mprDoc, jugadoresDeMister(mj));
  return doc.jugadores;
}

// Partidos de Mister, notas y puntos de cada jugador de la jornada n con la fórmula de la liga (null si no hay jornada).
export async function puntosJornada(db, s, n) {
  const mister = await db.doc("jornadas/" + n).get();
  if (!mister.exists) return null;
  const mj = mister.data();
  const pesos = pesosDe(s.config);
  const conNotas = usaNotas(pesos);
  const notasDoc = (await db.doc("notas/j" + n).get()).data() || null;
  const mprDoc = usaMpr(pesos) ? await leerMpr(db, n) : null;
  return { mj: { numero: n, ...mj }, notasDoc, conNotas, mprDoc, pts: aplicarMezcla(mapaPuntos(mj.partidos), conNotas ? notasConMpr(notasDoc, mprDoc, mj) : {}, pesos) };
}

// Escribe la jornada solo si nadie la ha tocado desde que se leyó: si otra pasada la cerró entretanto, el lote entero
// falla y no se paga nada dos veces ni se vuelve a abrir. Va en el mismo lote que los premios.
const escribirJornada = (caja, d, datos) => caja.op(b => b.update(d.ref, { ...datos, actualizado: now }, { lastUpdateTime: d.updateTime }));

async function puntuarUna(db, s, caja, d) {
  const jj = d.data();
  const datos = await puntosJornada(db, s, jj.numero);
  if (!datos) return;
  const { mj, notasDoc, pts } = datos;
  const { partidos, porRespaldo } = partidosConRespaldo(mj, notasDoc);
  const resultado = puntosDeMiembros(s, jj, pts, mj);
  const { puntos, detalle, enIdeal } = resultado;
  const acabada = await jornadaCerrable(db, partidos, porRespaldo, datos);
  if (acabada && porRespaldo) log(`Jornada ${jj.numero}: se cierra con el respaldo de FutbolFantasy (Mister sin actualizar)`);
  if (!acabada) {
    await escribirJornada(caja, d, { puntos, detalle });
    return caja.flush();
  }
  const premios = await pagarPremios(db, s, caja, jj.numero, resultado);
  const cronica = cronicaDe(s, jj, jj.numero, premios, puntos, detalle, pts);
  await escribirJornada(caja, d, { puntos, detalle, premios, enIdeal, cronica, jugadores: puntosPagados(pts), cerrada: true });
  await anunciarJornada(s, caja, jj.numero, premios, detalle, cronica);
  await caja.flush();
  s.temporadaCambio = true;
  log(`Jornada ${jj.numero} cerrada: ${Object.keys(puntos).length} equipos puntuados`);
}

// Código gRPC 9 = FAILED_PRECONDITION: la jornada cambió desde que se leyó.
const haCambiado = err => err?.code === 9;

// Cada jornada va en su propio lote. Si otra pasada (o el comodín de un miembro) la ha cambiado, se deja para la siguiente.
export async function puntuarJornadas(db, s) {
  const abiertas = (await db.collection("juegoJornadas").where("cerrada", "==", false).get()).docs;
  for (const d of abiertas) {
    try { await puntuarUna(db, s, new Caja(db), d); } catch (err) {
      if (!haCambiado(err)) throw err;
      log(`Jornada ${d.data().numero}: ha cambiado mientras se puntuaba; se revisa en la próxima pasada`);
    }
  }
}
