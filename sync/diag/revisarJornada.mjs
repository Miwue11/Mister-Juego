// Repaso de una jornada ya cerrada de una liga: rehace las cuentas con las reglas del juego y las compara con lo guardado y
// lo pagado. Función pura: devuelve solo recuentos (sin nombres, puntos ni dinero), porque el registro de Actions es público.
import { cfg, premiosJornada } from "../../shared/reglas.js";
import { puntosDeMiembros } from "../arbitro/jornada/puntos.mjs";

const SIN_PREMIO_DESDE = 18;   // primera jornada en la que el saldo negativo se queda sin premio

// Cuántos de la lista cumplen algo.
const cuantos = (lista, f) => lista.filter(f).length;

// Los puntos de cada jugador de hoy frente a los que se pagaron (solo jornadas que los guardaron).
const jugadoresDistintos = (pts, jj) => jj.jugadores ? cuantos(Object.entries(jj.jugadores), ([id, p]) => pts[id]?.pts !== p) : null;

// jj: juegoJornadas/{n}; datos: { mj, pts } de puntosJornada; pagos: movimientos de premio; cerradas: jornadas cerradas; equipos: { m: equipo }.
export function revisarJornada({ config, jj, datos, pagos, cerradas, equipos }) {
  const n = jj.numero, hoy = puntosDeMiembros({ config }, jj, datos.pts, datos.mj);
  const miembros = Object.keys(jj.puntos || {}), premios = jj.premios || {};
  const debidos = premiosJornada(jj.puntos || {}, jj.enIdeal || {}, hoy.valor, cfg(config), n >= SIN_PREMIO_DESDE ? hoy.enNegativo : {});
  const pagosDe = m => pagos.filter(p => p.member === m && String(p.concepto).startsWith(`Premio jornada ${n}:`));
  const suma = m => cerradas.reduce((a, j) => a + (j.premios?.[m] ? j.puntos?.[m] || 0 : 0), 0);
  return {
    equipos: miembros.length,
    jugadoresDistintos: jugadoresDistintos(datos.pts, jj),
    puntosDistintos: cuantos(miembros, m => hoy.puntos[m] !== jj.puntos[m]),
    puestosMal: cuantos(miembros, m => premios[m]?.puesto !== debidos[m].puesto),
    premiosMal: cuantos(miembros, m => premios[m]?.total !== debidos[m].total),
    sinPagar: cuantos(miembros, m => premios[m]?.total > 0 && !pagosDe(m).length),
    pagosDobles: cuantos(miembros, m => pagosDe(m).length > 1),
    pagosDistintos: cuantos(miembros, m => pagosDe(m).length === 1 && pagosDe(m)[0].cantidad !== Math.round(premios[m]?.total || 0)),
    generalMal: cuantos(Object.keys(equipos), m => (equipos[m].total || 0) !== suma(m))
  };
}

// ¿Hay algo que mirar? (cualquier recuento de diferencias mayor que 0)
export const conDiferencias = r => Object.entries(r).some(([k, v]) => k !== "equipos" && v > 0);
