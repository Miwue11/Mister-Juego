// Puntuación de las jornadas abiertas: puntos de cada miembro, cierre de la jornada, premios y salarios.
import { aplicarMezcla, alineacionValida, cfg, cierrePermitido, cronicaJornada, estadoEquipos, jornadaAcabada, mapaPuntos, mprCompleto, onceIdeal, pesosDe, premiosJornada, puntuar, soloMpr, usaNotas } from "../../../shared/reglas.js";
import { Caja, FV, log, now, valorPlantilla } from "../base.mjs";

// Respaldo sin Mister: si su jornada lleva más de 6 h sin actualizarse (sesión caída), los partidos que
// FutbolFantasy da por terminados (notas/j{n}, ya emparejados con los de Mister) cuentan como jugados.
function partidosConRespaldo(mj, notasDoc) {
  const misterParado = now - (mj.actualizado || 0) > 6 * 36e5;
  if (!misterParado) return { partidos: mj.partidos || [], porRespaldo: false };
  const terminadosFF = new Set(Object.values(notasDoc?.partidos || {}).filter(p => p.terminado && p.mister).map(p => String(p.mister)));
  const partidos = (mj.partidos || []).map(p => (p.estado !== "played" && terminadosFF.has(String(p.id)) ? { ...p, estado: "played", respaldo: true } : p));
  return { partidos, porRespaldo: partidos.some(p => p.respaldo) };
}

// Puntos, detalle, aciertos del once ideal y valor de la plantilla de cada miembro.
function puntosDeMiembros(s, jj, pts, mj) {
  const estados = estadoEquipos(mj.partidos);
  // Once ideal con la puntuación de la liga (no el de Mister): cambia según el sistema de puntos elegido.
  const idealIds = new Set((onceIdeal(pts)?.jugadores || []).map(p => String(p.id)));
  const c = cfg(s.config);
  const puntos = {}, enIdeal = {}, valor = {}, detalle = {};
  for (const [m, al0] of Object.entries(jj.fijas || jj.alineaciones || {})) {
    const al = alineacionValida(jj.alineaciones?.[m], jj.fijas?.[m] || al0);
    const r = puntuar(al, pts, { capitan: c.capitan, suplentes: c.suplentes, estados });
    puntos[m] = al.cero ? 0 : r.total;
    detalle[m] = r.detalle;
    enIdeal[m] = r.detalle.filter(x => idealIds.has(String(x.quien))).length;
    valor[m] = al.valor || 0;
  }
  return { puntos, detalle, enIdeal, valor };
}

// Aplazados: la jornada sigue abierta hasta que se jueguen (o se cancelen oficialmente).
// Con cronistas en la mezcla, se cierra unas 12 h después del último partido y con sus notas completas (o a los 3 días).
// En una liga solo de MPR no cuentan cronistas ni SofaScore: se espera a que estén los puntos MPR de todos los partidos.
function jornadaCerrable(mj, partidos, porRespaldo, conNotas, notasDoc, { pesos, mprDoc } = {}) {
  const acabada = jornadaAcabada(partidos) && (mj.estado === "finished" || mj.cerrada || mj.premios || porRespaldo);
  if (!acabada || !conNotas) return acabada;
  const ultimo = Math.max(...partidos.filter(p => p.estado === "played").map(p => p.ts || 0));
  return cierrePermitido(ultimo, soloMpr(pesos) ? mprCompleto(partidos, mprDoc) : notasDoc?.completa, now);
}

async function pagarPremios(db, s, caja, n, puntos, enIdeal, valor) {
  const c = cfg(s.config);
  const premios = premiosJornada(puntos, enIdeal, valor, c);
  for (const [m, p] of Object.entries(premios)) {
    await caja.mov(m, p.total, `Premio jornada ${n}: ${p.puesto}º${p.ideal ? ` + ${p.ideal / 1e6} M once ideal` : ""}`, "premio");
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

// Partidos de Mister, notas y puntos de cada jugador de la jornada n con la fórmula de la liga (null si no hay jornada).
export async function puntosJornada(db, s, n) {
  const mister = await db.doc("jornadas/" + n).get();
  if (!mister.exists) return null;
  const mj = mister.data();
  const pesos = pesosDe(s.config);
  const conNotas = usaNotas(pesos);
  const notasDoc = (await db.doc("notas/j" + n).get()).data() || null;
  const mprDoc = soloMpr(pesos) ? (await db.doc("mpr/c" + n).get()).data() || null : null;
  return { mj, notasDoc, conNotas, pesos, mprDoc, pts: aplicarMezcla(mapaPuntos(mj.partidos), conNotas ? notasDoc?.jugadores || {} : {}, pesos) };
}

async function puntuarUna(db, s, caja, d) {
  const jj = d.data();
  const datos = await puntosJornada(db, s, jj.numero);
  if (!datos) return;
  const { mj, notasDoc, conNotas, pesos, mprDoc, pts } = datos;
  const { partidos, porRespaldo } = partidosConRespaldo(mj, notasDoc);
  const { puntos, detalle, enIdeal, valor } = puntosDeMiembros(s, jj, pts, mj);
  const acabada = jornadaCerrable(mj, partidos, porRespaldo, conNotas, notasDoc, { pesos, mprDoc });
  if (acabada && porRespaldo) log(`Jornada ${jj.numero}: se cierra con el respaldo de FutbolFantasy (Mister sin actualizar)`);
  if (!acabada) {
    await caja.op(b => b.set(d.ref, { puntos, detalle, cerrada: false, actualizado: now }, { merge: true }));
    return;
  }
  const premios = await pagarPremios(db, s, caja, jj.numero, puntos, enIdeal, valor);
  const cronica = cronicaDe(s, jj, jj.numero, premios, puntos, detalle, pts);
  await caja.op(b => b.set(d.ref, { puntos, detalle, premios, enIdeal, cronica, cerrada: true, actualizado: now }, { merge: true }));
  await anunciarJornada(s, caja, jj.numero, premios, detalle, cronica);
  s.temporadaCambio = true;
  log(`Jornada ${jj.numero} cerrada: ${Object.keys(puntos).length} equipos puntuados`);
}

export async function puntuarJornadas(db, s) {
  const abiertas = (await db.collection("juegoJornadas").where("cerrada", "==", false).get()).docs;
  const caja = new Caja(db);
  for (const d of abiertas) await puntuarUna(db, s, caja, d);
  await caja.flush();
}
