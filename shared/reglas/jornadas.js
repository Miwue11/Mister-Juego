// Jornadas: premios, mapa de puntos, partidos adelantados y aplazados, inicio de cada jornada.
import { cfg } from "./liga.js";

// Premios por puesto (los empates a puntos los rompe el valor de la plantilla) + once ideal.
// enNegativo: { miembro: true } de quien empezó con el saldo negativo. Conserva su puesto, pero no cobra nada.
export function premiosJornada(puntos, enIdeal = {}, valorPlantilla = {}, c, enNegativo = {}) {
  const k = cfg(c);
  const orden = Object.keys(puntos).sort((a, b) => puntos[b] - puntos[a] || (valorPlantilla[b] || 0) - (valorPlantilla[a] || 0));
  const out = {};
  orden.forEach((m, i) => {
    const cobra = !enNegativo[m];
    const base = cobra ? Math.max(k.premioMin, k.premio1 - i * k.premioPaso) : 0;
    const idealN = cobra ? enIdeal[m] || 0 : 0;
    const ideal = idealN * k.premioIdeal;
    out[m] = { puesto: i + 1, base, ideal, idealN, total: base + ideal, pts: puntos[m] };
  });
  return out;
}

// Mapa de puntos de una jornada a partir de los partidos que guarda la app de cláusulas (jornadas/{n}).
export function mapaPuntos(partidos = []) {
  const map = {};
  for (const m of partidos) {
    const acabado = m.estado === "played";
    for (const lista of Object.values(m.jugadores || {}))
      for (const p of lista || []) map[p.id] = { pts: p.pts ?? 0, jugado: !!p.jugado || !!p.vivo, acabado, empezado: m.estado !== "fixture", pos: p.pos,
        eq: p.equipo, vivo: !!p.vivo && !acabado, nota: p.nota ?? null, sofa: p.fuente === "sofascore" && !acabado ? p.pts : null };
  }
  return map;
}

// Estado del partido de cada equipo de LaLiga en la jornada: { idEquipo: { empezado, acabado } }.
export function estadoEquipos(partidos = []) {
  const out = {};
  for (const m of partidos) for (const eq of [m.local, m.visitante]) if (eq != null)
    out[eq] = { empezado: m.estado !== "fixture", acabado: m.estado === "played" };
  return out;
}

// Partidos adelantados y aplazados: los que se juegan a más de 5 días del grueso de la jornada (o sin fecha).
// Cuentan en su jornada (puntúan en ella), pero no marcan su inicio ni la tienen «en juego» semanas:
// el once se fija cuando empieza el bloque principal, ya con los puntos de los adelantados conocidos.
const FUERA = 5 * 864e5;
// Cancelado oficialmente (con sus dos grafías) y, además, lo que no se juega a su hora.
export const CANCELADO = new Set(["cancelled", "canceled"]);
const NO_SE_JUEGA = new Set([...CANCELADO, "postponed"]);
export function bloqueJornada(partidos = []) {
  const ts = partidos.map(p => p.ts).filter(t => t > 0).sort((a, b) => a - b);
  if (!ts.length) return { principal: partidos, adelantados: [], aplazados: [] };
  const med = ts[Math.floor((ts.length - 1) / 2)];
  const principal = [], adelantados = [], aplazados = [];
  for (const p of partidos) {
    if (!(p.ts > 0) || p.ts > med + FUERA) aplazados.push(p);
    else if (p.ts < med - FUERA) adelantados.push(p);
    else principal.push(p);
  }
  return { principal, adelantados, aplazados };
}
// Jornadas con partidos adelantados que empiezan pronto (o ya han empezado) antes de que les toque:
// la jornada arranca con su primer adelantado y el once de ese momento queda fijo para toda ella.
// Devuelve [{ numero, partidos, inicio }] hasta que empieza su bloque principal (entonces ya es la actual).
export function jornadasAdelantadas(cal = {}, actual = 0, ahora = Date.now(), antes = 4 * 864e5) {
  const out = [];
  for (const [k, c] of Object.entries(cal || {})) {
    const n = +k;
    if (!(n > actual)) continue;
    const ps = c?.partidos || [];
    const { adelantados, principal } = bloqueJornada(ps);
    if (!adelantados.length) continue;
    const inicio = Math.min(...adelantados.map(p => p.ts));
    const inicioP = Math.min(...principal.map(p => p.ts).filter(t => t > 0));
    if (inicio <= ahora + antes && !(inicioP <= ahora)) out.push({ numero: n, partidos: ps, inicio });
  }
  return out.sort((a, b) => a.numero - b.numero);
}
// Jornadas «vivas» además de la que Mister da como actual: las que empiezan en los próximos días (también
// por partidos adelantados) o se están jugando o acaban de terminar. Mister puede dar como actual una
// jornada futura (p. ej. la de los adelantados) mientras se juega otra: el juego atiende a todas.
export function jornadasVivas(cal = {}, actual = 0, ahora = Date.now(), antes = 4 * 864e5, despues = 2 * 864e5) {
  const out = [];
  for (const [k, c] of Object.entries(cal || {})) {
    const n = +k;
    if (!n || n === actual) continue;
    const ps = c?.partidos || [];
    const ts = ps.map(p => p.ts).filter(t => t > 0);
    if (!ts.length) continue;
    const ini = Math.min(...ts), fin = Math.max(...ts);
    const pendientes = ps.some(p => p.estado !== "played");
    if (ini > ahora + antes) continue;
    if (!pendientes && fin < ahora - despues) continue;
    // Un aplazado suelto (todo lo demás jugado hace días) no hace «viva» a la jornada entera.
    const { principal } = bloqueJornada(ps);
    if (principal.length && principal.every(p => p.estado === "played") && Math.max(...principal.map(p => p.ts)) < ahora - despues
      && !ps.some(p => p.ts > ahora - despues && p.ts < ahora + antes)) continue;
    out.push({ numero: n, partidos: ps, inicio: ini, adelantada: bloqueJornada(ps).adelantados.length > 0 && !(Math.min(...principal.map(p => p.ts)) <= ahora) });
  }
  return out.sort((a, b) => a.inicio - b.inicio);
}

// Primer partido de la jornada, adelantados incluidos: ahí se fija el once para toda la jornada.
// Un cancelado o aplazado puede conservar su hora antigua: no cuenta.
export const primerPartido = (partidos = []) => Math.min(...partidos.filter(p => !NO_SE_JUEGA.has(p.estado)).map(p => p.ts).filter(t => t > 0));

// Hora de inicio del bloque principal de la jornada (sin adelantados ni aplazados).
// Primera jornada que aún no ha empezado (ni por un adelantado), según el calendario: desde ella puntúa una liga
// que arranca ahora. No vale «jornada actual + 1»: si la actual es un adelantado de otra jornada, se salta varias.
export function primeraSinEmpezar(cal = {}, ahora = Date.now()) {
  // Una jornada entera cancelada o aplazada no cuenta (sin fecha todavía, pero por jugar, sí).
  const porJugar = ps => ps.some(p => !NO_SE_JUEGA.has(p.estado)) && primerPartido(ps) > ahora;
  const nums = Object.entries(cal || {}).filter(([, c]) => porJugar(c?.partidos || [])).map(([k]) => +k).filter(n => n > 0);
  return nums.length ? Math.min(...nums) : null;
}
export const inicioJornada = (partidos = []) => Math.min(...bloqueJornada(partidos).principal.map(p => p.ts).filter(t => t > 0));
// ¿Adelantado (se juega antes) o aplazado (después) respecto a su jornada?
export function tipoPartido(m, partidos = []) {
  const b = bloqueJornada(partidos);
  return b.adelantados.includes(m) ? "adelantado" : b.aplazados.includes(m) ? "aplazado" : null;
}

// ¿Jornada terminada? Todos sus partidos jugados: un aplazado la deja abierta (sin premios ni salarios)
// hasta que se juegue. Solo un partido cancelado oficialmente se da por cerrado sin jugarse.
export const jornadaAcabada = (partidos = []) =>
  partidos.some(p => p.estado === "played") && partidos.every(p => p.estado === "played" || CANCELADO.has(p.estado));

// Cierre, el mismo para todas las ligas sea cual sea su fórmula: unas 12 h después de acabar el último partido (el saque más
// tardío + 2 h de partido + 12 h) y con todas las notas puestas: cronistas, SofaScore y MPR. A los 3 días se cierra igual.
export const ESPERA_CIERRE = 14 * 36e5;
export const MAX_ESPERA_CIERRE = 3 * 864e5;
export function cierrePermitido(ultimoSaque, notasListas, ahora = Date.now()) {
  const desde = ahora - ultimoSaque;
  return desde >= MAX_ESPERA_CIERRE || (desde >= ESPERA_CIERRE && !!notasListas);
}

// ¿Están los puntos MPR de toda la jornada? Cada partido jugado (los cancelados no cuentan) tiene su lectura de ESPN
// ya terminada («post») y con jugadores emparejados. mprDoc = mpr/c{n}: { partidos: { idEspn: { mister, estado, emparejados } } }.
export function mprCompleto(partidos = [], mprDoc = null) {
  const lecturas = Object.values(mprDoc?.partidos || {});
  const jugados = partidos.filter(p => !CANCELADO.has(p.estado));
  return jugados.length > 0 && jugados.every(p => lecturas.some(l => String(l.mister) === String(p.id) && l.estado === "post" && l.emparejados > 0));
}

// Jornada en juego: desde que empieza el primer partido hasta que acaba el último (no se puede clausular).
// Solo cuenta el bloque principal: un adelantado o un aplazado no bloquea los clausulazos durante semanas.
export const jornadaEnJuego = (partidos = []) => {
  const { principal } = bloqueJornada(partidos);
  return principal.some(p => p.estado !== "fixture") && principal.some(p => p.estado !== "played");
};

// ¿Clausulazos cerrados? Solo las 24 h antes de que empiece cada jornada, para evitar clausulazos de
// última hora antes de alinear. En cuanto empieza el primer partido se abren otra vez, también durante
// los partidos: los onces se fijan con la foto de ese momento. Cuenta tanto el primer partido de la jornada (un adelantado) como el arranque de su
// bloque principal, para que una jornada adelantada no se salte el cierre.
export const CIERRE_CLAUSULAS_MS = 24 * 36e5;
// Momentos en que «empieza» una jornada: su primer partido y el inicio de su bloque principal.
export function iniciosJornada(partidos = []) {
  const vivos = partidos.filter(p => p?.ts > 0 && !NO_SE_JUEGA.has(p.estado) && p.estado !== "suspended");
  const ts = vivos.map(p => p.ts), principal = bloqueJornada(vivos).principal.map(p => p.ts);
  return [...new Set([Math.min(...ts), Math.min(...principal)].filter(Number.isFinite))];
}
// Cerrados si alguna jornada empieza dentro de las próximas 24 h (y aún no ha empezado).
export const clausulasCerradas = (jornadas = [], ahora = Date.now()) =>
  jornadas.filter(Boolean).some(jn => iniciosJornada(jn.partidos).some(t => ahora >= t - CIERRE_CLAUSULAS_MS && ahora < t));
// ¿Ha empezado la jornada y el árbitro aún no ha fijado los onces? cierreOnce = juego/arbitro.cierreOnce. En ese rato no se
// puede cambiar el once; los clausulazos sí están abiertos.
export const onceSinFijar = (cierreOnce, ahora = Date.now()) => !!cierreOnce && ahora >= cierreOnce;
// La ventana de clausulazos cerrados que está en curso o es la próxima: { desde, hasta } (ms), o null si no hay.
// Une las ventanas que se tocan (jornadas adelantadas). La publica el árbitro y la comprueban las reglas de Firestore.
export function ventanaClausulas(jornadas = [], ahora = Date.now()) {
  const ventanas = jornadas.filter(Boolean).flatMap(jn => iniciosJornada(jn.partidos)).map(t => [t - CIERRE_CLAUSULAS_MS, t])
    .filter(([, hasta]) => hasta > ahora).sort((a, b) => a[0] - b[0]);
  if (!ventanas.length) return null;
  let [desde, hasta] = ventanas[0];
  for (const [d, h] of ventanas.slice(1)) { if (d > hasta) break; hasta = Math.max(hasta, h); }
  return { desde, hasta };
}
// Jornadas que mirar para cerrar los clausulazos: la actual y todo el calendario.
export const jornadasClausulas = (actual, cal = {}) => [actual || null, ...Object.values(cal || {})];

// Votación: decidida cuando ya no puede cambiar o se acaba el plazo.
