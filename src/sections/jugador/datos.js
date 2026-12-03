// Datos de un jugador para su pantalla: todo junto (pool, fichaje, cláusula, mercado) y qué puedes hacer con él.
import { clausulaDe } from "../../../shared/reglas.js";

// Jugador completo por id: si tiene dueño, como sale en la plantilla de ese dueño (cláusula, subidas, cesión…);
// si no, el de la pool con su valor; y en ambos casos el anuncio del mercado si está a la venta.
export function jugadorCompleto(j, id) {
  const f = j.fichajes?.[id];
  const item = (j.mercado?.items || []).find(i => String(i.id) === String(id)) || null;
  const base = f ? j.plantillaDe(f.dueno).find(x => String(x.id) === String(id)) : null;
  const p = base || { ...(j.porId[id] || { id }), id, valor: j.valorDe(id) };
  return { ...p, dueno: f?.dueno || null, clausula: f ? clausulaDe(f, p.valor, j.config) : null, item };
}

// Qué relación tienes con el jugador: «mio», «rival» (de otro miembro), «mercado» (se puede pujar) o «libre».
export function modoDe(j, p) {
  if (p.dueno === j.me || p.cedidoPor && p.cesion?.a === j.me) return "mio";
  if (p.item && p.item.vendedor !== j.me) return "mercado";
  if (p.dueno) return "rival";
  return "libre";
}

// Nombre y apellidos separados para la cabecera («Kylian» arriba pequeño, «Mbappé» grande).
export function partesNombre(n = "") {
  const t = String(n).trim().split(/\s+/);
  return t.length > 1 ? [t.slice(0, -1).join(" "), t[t.length - 1]] : ["", t[0] || ""];
}
