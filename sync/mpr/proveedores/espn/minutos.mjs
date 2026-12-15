// Minutos jugados de cada futbolista a partir de las jugadas de ESPN (ESPN no da los minutos): titular desde 0,
// suplente desde el cambio que lo mete, y hasta el cambio que lo saca, su expulsión o el final del partido.
// Si un jugador entró o salió pero no se encuentra su jugada, su intervalo queda en null (pendiente), no en 90.
import { minutoDe, normalizar } from "./texto.mjs";

const ROJAS = /red-card/;

// Último minuto con jugadas (el «ahora» de un partido en juego).
export const ultimoMinuto = jugadas => Math.max(0, ...jugadas.map(j => minutoDe(j.time?.displayValue) ?? 0));

// Fin del partido: 90 o el último minuto de cualquier jugada (descuentos). En juego, el último minuto visto.
export function finDePartido(jugadas, terminado = true) {
  return terminado ? Math.max(90, ultimoMinuto(jugadas)) : ultimoMinuto(jugadas);
}

// { nombreNormalizado: { entra, sale } } con los cambios y las expulsiones de un equipo.
export function movimientos(jugadas, equipo) {
  const out = {};
  const ficha = n => (out[normalizar(n)] ||= {});
  for (const j of jugadas) {
    const tipo = j.play?.type?.type;
    const minuto = minutoDe(j.time?.displayValue);
    if (minuto == null || !normalizar(j.text).includes(normalizar(equipo))) continue;
    if (tipo === "substitution" && j.play.participants?.length >= 2) {
      ficha(j.play.participants[0].athlete?.displayName).entra = minuto;
      ficha(j.play.participants[1].athlete?.displayName).sale = minuto;
    }
  }
  return out;
}

// Expulsiones del equipo: { nombreNormalizado: minuto }, buscando el nombre de cada jugador en el texto de la jugada.
export function expulsiones(jugadas, equipo, nombres) {
  const out = {};
  for (const j of jugadas) {
    if (!ROJAS.test(j.play?.type?.type || "") || !normalizar(j.text).includes(normalizar(equipo))) continue;
    const dueño = nombres.find(n => normalizar(j.text).includes(normalizar(n)));
    if (dueño) out[normalizar(dueño)] = minutoDe(j.time?.displayValue);
  }
  return out;
}

// Intervalo { desde, hasta } en minutos que jugó, o null si no se puede saber (entró o salió y no hay su jugada).
export function intervaloDe(jugador, mov, rojas, fin) {
  const clave = normalizar(jugador.nombre);
  const m = mov[clave] || {};
  if (!jugador.titular && !jugador.entra) return { desde: 0, hasta: 0 };
  if (jugador.entra && m.entra == null) return null;
  if (jugador.sale && m.sale == null && rojas[clave] == null) return null;
  const desde = jugador.titular ? 0 : m.entra;
  const hasta = Math.max(desde, Math.min(rojas[clave] ?? m.sale ?? fin, fin));
  return { desde, hasta };
}
