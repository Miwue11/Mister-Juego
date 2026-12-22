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

// Las jugadas se reparten por equipo con los nombres de su plantilla del partido, nunca con el nombre del club: ESPN puede
// escribirlo distinto en la ficha y en el texto de la jugada, y entonces ese equipo se quedaba sin cambios ni expulsiones.
const plantillaDe = nombres => new Set(nombres.map(normalizar));

// { nombreNormalizado: { entra, sale } } con los cambios de los jugadores de una plantilla.
export function movimientos(jugadas, nombres) {
  const suyos = plantillaDe(nombres);
  const out = {};
  const apuntar = (atleta, campo, minuto) => {
    const clave = normalizar(atleta?.displayName);
    if (suyos.has(clave)) (out[clave] ||= {})[campo] = minuto;
  };
  for (const j of jugadas) {
    const minuto = minutoDe(j.time?.displayValue);
    if (minuto == null || j.play?.type?.type !== "substitution" || !(j.play.participants?.length >= 2)) continue;
    apuntar(j.play.participants[0].athlete, "entra", minuto);
    apuntar(j.play.participants[1].athlete, "sale", minuto);
  }
  return out;
}

// Expulsado de una jugada: el nombre que va justo antes del paréntesis con su club («Second yellow card to NOMBRE (Club)…»).
const expulsadoDe = texto => normalizar(String(texto || "").match(/^(?:Second yellow card to )?(.+?) \(/)?.[1]);

// Expulsiones de los jugadores de una plantilla: { nombreNormalizado: minuto }.
export function expulsiones(jugadas, nombres) {
  const suyos = plantillaDe(nombres);
  const out = {};
  for (const j of jugadas) {
    if (!ROJAS.test(j.play?.type?.type || "")) continue;
    const clave = expulsadoDe(j.text);
    if (suyos.has(clave)) out[clave] = minutoDe(j.time?.displayValue);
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
