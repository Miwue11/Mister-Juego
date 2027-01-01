// Plantilla y alineación: validarla, sanearla, completar el once y puntuarla.
import { POS, PLANTILLA_INICIAL, FORMACIONES, MAX_BANQUILLO, HUECO_VACIO } from "./liga.js";

// ---------- Plantilla y alineación ----------
// Once de seguridad: rellena los huecos de la formación con los mejores (por media) de la plantilla
// que no estén lesionados; si no hay sanos, con cualquiera. Devuelve la alineación y los que ha puesto.
export function completarOnce(al, plantilla, info, { capitanAuto = false, conCapitan = true } = {}) {
  const need = parseFormacion(al.formacion);
  const titulares = [...(al.titulares || [])];
  const banquillo = [...(al.banquillo || [])];
  const puestos = [];
  const media = id => +info[id]?.avg || 0;
  for (const pos of [1, 2, 3, 4]) {
    let faltan = need[pos] - titulares.filter(id => info[id]?.pos === pos).length;
    if (faltan <= 0) continue;
    const libres = plantilla.filter(id => info[id]?.pos === pos && !titulares.includes(id))
      .sort((a, b) => (!!info[a]?.les - !!info[b]?.les) || media(b) - media(a));
    for (const id of libres) { if (faltan-- <= 0) break; titulares.push(id); puestos.push(id); }
  }
  let capitan = titulares.includes(al.capitan) ? al.capitan : null;
  let capitanPuesto = false;
  if (conCapitan && capitanAuto && !capitan && titulares.length) {
    capitan = [...titulares].sort((a, b) => (!!info[a]?.les - !!info[b]?.les) || media(b) - media(a))[0];
    capitanPuesto = true;
  }
  return { al: { ...al, titulares, banquillo: banquillo.filter(id => !titulares.includes(id)), capitan }, puestos, capitanPuesto };
}

// La alineación sin un jugador: fuera del once y del banquillo, y sin capitán si lo era. Lo usan el móvil
// (al vender, ceder o clausular) y el árbitro (al cerrar mercado y cesiones) para que quitar a alguien sea igual en los dos.
// Si alguna lista viene rota (no es una lista), cuenta como vacía: un once mal guardado no puede parar el cierre del mercado.
export const lista = x => (Array.isArray(x) ? x : []);
export const sinJugador = (al, id) => al ? { ...al, titulares: lista(al.titulares).filter(x => x !== id), banquillo: lista(al.banquillo).filter(x => x !== id), capitan: al.capitan === id ? null : al.capitan } : al;

export const parseFormacion = f => {
  const [df, mc, dl] = String(f || "4-4-2").split("-").map(Number);
  return { 1: 1, 2: df, 3: mc, 4: dl };
};

// Comprueba una alineación: titulares por puesto según la formación (los huecos vacíos se permiten, puntúan −4).
export function validarAlineacion(al, plantilla) {
  const porId = Object.fromEntries(plantilla.map(p => [p.id, p]));
  const need = parseFormacion(al.formacion);
  const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const id of al.titulares || []) {
    const p = porId[id];
    if (!p) return "Hay un titular que no es tuyo";
    if ((al.titulares || []).indexOf(id) !== (al.titulares || []).lastIndexOf(id)) return "Hay un jugador repetido";
    cuenta[p.pos]++;
    if (cuenta[p.pos] > need[p.pos]) return `Sobran ${POS[p.pos]} para un ${al.formacion}`;
  }
  if ((al.banquillo || []).some(id => !porId[id])) return "Hay un suplente que no es tuyo";
  if ((al.banquillo || []).length > MAX_BANQUILLO) return `Máximo ${MAX_BANQUILLO} en el banquillo`;
  if ((al.banquillo || []).some(id => (al.titulares || []).includes(id))) return "Un jugador no puede ser titular y suplente";
  if (al.capitan && !(al.titulares || []).includes(al.capitan)) return "El capitán tiene que ser titular";
  return null;
}

// Plantilla aleatoria del principio: 15 jugadores libres baratos (2 PT, 4 DF, 6 MC, 3 DL) que no pasen
// del 70 % del saldo inicial, con un once 4-4-2 de los de mejor media. La sortea el árbitro, no el móvil.
// Reparto: 15 jugadores (2 PT, 4 DF, 6 MC, 3 DL) pagados con el saldo inicial.
// Porteros: un titular al azar entre los que valen más de 1 M y menos de 10 M, y un suplente
// de los más baratos (los de 160.000). Si ya no quedan de esos, el más parecido que esté libre.
export const PORTERO_TITULAR = [1e6, 1e7];
export const PORTERO_SUPLENTE_MAX = 2e5;
export function plantillaAleatoria(pool, ocupados, valorDe, saldoInicial, azar = Math.random) {
  const libres = pool.filter(p => !ocupados.has(String(p.id)));
  const total = js => js.reduce((a, p) => a + valorDe(p.id), 0);
  const porteros = libres.filter(p => +p.pos === 1);
  // Primero baratos (0,3–4 M) por un 70 % del saldo como mucho; si en la liga ya no quedan suficientes
  // libres de algún puesto, se abre el rango y el tope hasta encontrar los 15.
  const rangos = [[3e5, 4e6, 0.7], [1e5, 6e6, 0.8], [0, 1e7, 0.9], [0, Infinity, 1]];
  let mejor = null;
  for (const [min, max, tope] of rangos) {
    for (let intento = 0; intento < 20; intento++) {
      const pt = elegirPorteros(porteros, azar);
      if (!pt) return null;
      const prueba = [pt.titular, pt.suplente, ...elegirCampo(libres, min, max, azar)];
      if (prueba.length !== 15) continue;
      if (!mejor || total(prueba) < total(mejor.elegidos)) mejor = { elegidos: prueba, pt };
      if (total(prueba) <= saldoInicial * tope) { mejor = { elegidos: prueba, pt }; return cerrarPlantilla(mejor, total, saldoInicial); }
    }
  }
  return cerrarPlantilla(mejor, total, saldoInicial);
}

// Baraja un array en el sitio (Fisher-Yates) con la función de azar dada.
function barajar(a, azar) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Porteros de la plantilla aleatoria: titular de entre 1 y 10 M (o el más parecido) y suplente barato.
function elegirPorteros(porteros, azar) {
  const v = p => p.v || 0;
  const [min, max] = PORTERO_TITULAR;
  const titular = barajar(porteros.filter(p => v(p) > min && v(p) < max), azar)[0]
    || porteros.filter(p => v(p) > min).sort((a, b) => v(a) - v(b))[0]
    || [...porteros].sort((a, b) => v(b) - v(a))[0];
  if (!titular) return null;
  const resto = porteros.filter(p => p.id !== titular.id);
  const suplente = barajar(resto.filter(p => v(p) <= PORTERO_SUPLENTE_MAX), azar)[0] || [...resto].sort((a, b) => v(a) - v(b))[0];
  return suplente ? { titular, suplente } : null;
}

// Jugadores de campo al azar dentro de un rango de valor: los que pide PLANTILLA_INICIAL de cada puesto.
function elegirCampo(libres, min, max, azar) {
  const out = [];
  for (const [pos, n] of Object.entries(PLANTILLA_INICIAL)) {
    if (+pos === 1) continue;
    out.push(...barajar(libres.filter(p => +p.pos === +pos && (p.v || 0) >= min && (p.v || 0) <= max), azar).slice(0, n));
  }
  return out;
}

// Resultado final: los 15, su valor y un once 4-4-2 con los de mejor media (null si no cabe en el saldo).
function cerrarPlantilla(mejor, total, saldoInicial) {
  if (!mejor || mejor.elegidos.length !== 15 || total(mejor.elegidos) > saldoInicial) return null;
  const { elegidos, pt } = mejor;
  return { elegidos, total: total(elegidos), alineacion: onceInicial(elegidos, pt) };
}

// Once 4-4-2 de la plantilla inicial (mejor media por puesto) y banquillo con el portero suplente.
function onceInicial(elegidos, pt) {
  const by = pos => elegidos.filter(p => +p.pos === pos).sort((a, b) => (b.avg || 0) - (a.avg || 0));
  const need = { 2: 4, 3: 4, 4: 2 };
  const titulares = [pt.titular.id];
  for (const pos of [2, 3, 4]) titulares.push(...by(pos).slice(0, need[pos]).map(p => p.id));
  const banquillo = [pt.suplente.id, ...elegidos.filter(p => +p.pos !== 1 && !titulares.includes(p.id)).map(p => p.id)].slice(0, 5);
  return { formacion: "4-4-2", titulares, banquillo, capitan: titulares[titulares.length - 1] || null };
}

// Deja una alineación en algo válido pase lo que pase: formación conocida, sin repetidos,
// solo jugadores propios, como mucho los que pide cada puesto y capitán titular.
// La usa el árbitro, así que vale aunque alguien escriba a mano en la base de datos.
export function sanearAlineacion(al, propios, posDe) {
  const mios = new Set(propios);
  const formacion = FORMACIONES.includes(al?.formacion) ? al.formacion : "4-4-2";
  const need = parseFormacion(formacion);
  const cuenta = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const vistos = new Set();
  const titulares = [];
  for (const id of Array.isArray(al?.titulares) ? al.titulares : []) {
    const pos = posDe(id);
    if (!mios.has(id) || vistos.has(id) || !need[pos] || cuenta[pos] >= need[pos]) continue;
    vistos.add(id); cuenta[pos]++; titulares.push(id);
  }
  const banquillo = [];
  for (const id of Array.isArray(al?.banquillo) ? al.banquillo : []) {
    if (!mios.has(id) || vistos.has(id) || banquillo.length >= MAX_BANQUILLO) continue;
    vistos.add(id); banquillo.push(id);
  }
  return { ...al, formacion, titulares, banquillo, capitan: titulares.includes(al?.capitan) ? al.capitan : null };
}

// Alineación de la jornada que cuenta: la fijada al empezar, o esa misma con el único cambio
// del comodín (un titular por otro de su puesto, de su plantilla). Cualquier otra cosa se ignora.
export function alineacionValida(al, fija) {
  if (!fija) return al;
  if (!al || !Array.isArray(al.titulares) || JSON.stringify(al.titulares) === JSON.stringify(fija.titulares)) return fija;
  const sale = fija.titulares.filter(x => !al.titulares.includes(x));
  const entra = (al.titulares || []).filter(x => !fija.titulares.includes(x));
  const ok = sale.length === 1 && entra.length === 1 && al.titulares.length === fija.titulares.length
    && fija.plantilla.includes(entra[0]) && fija.posiciones[sale[0]] === fija.posiciones[entra[0]];
  return ok ? { ...fija, titulares: fija.titulares.map(x => (x === sale[0] ? entra[0] : x)), banquillo: fija.banquillo.filter(x => x !== entra[0]),
    capitan: fija.capitan === sale[0] ? null : fija.capitan } : fija;
}

// Puntos de una alineación en una jornada.
// pts: { id: { pts, jugado, acabado } } con los datos de Mister de esa jornada.
// Un titular que no juega lo cambia el primer suplente de su puesto que sí haya jugado.
export function puntuar(al, pts, { capitan = true, suplentes = true, formacion, estados } = {}) {
  const need = parseFormacion(formacion || al?.formacion);
  const huecos = Object.values(need).reduce((a, b) => a + b, 0) - (al?.titulares || []).length;
  const usados = new Set();
  const detalle = [];
  // Cada hueco resta 4; con el once entero vacío no se resta nada y se puntúa 0 (reglas de Mister).
  let total = (al?.titulares || []).length ? huecos * HUECO_VACIO : 0;
  const banquillo = (al?.banquillo || []).map(id => ({ id, pos: al.posiciones?.[id] }));
  for (const id of al?.titulares || []) {
    // Si Mister no lo lista (no convocado), vale el estado del partido de su equipo.
    const eq = al.equipos?.[id], e = estados?.[eq];
    const d = pts[id] || (e ? { pts: 0, jugado: false, acabado: e.acabado, empezado: e.empezado } : undefined);
    let quien = id, p = d?.jugado ? +d.pts || 0 : 0;
    if (suplentes && d && !d.jugado && d.acabado) {
      const sup = banquillo.find(b => !usados.has(b.id) && b.pos === al.posiciones?.[id] && pts[b.id]?.jugado);
      if (sup) { usados.add(sup.id); quien = sup.id; p = +pts[sup.id].pts || 0; }
    }
    const cap = capitan && al.capitan === id && quien === id && d?.jugado;
    if (cap) p *= 2;
    detalle.push({ id, quien, pts: p, cap: !!cap });
    total += p;
  }
  return { total, detalle, huecos };
}
