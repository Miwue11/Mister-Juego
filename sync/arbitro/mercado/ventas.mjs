// Ventas de jugadores: pasa al mercado lo que cada miembro pone en venta (juegoVentas/{id}).
import { puedePagar } from "../../../shared/reglas.js";
import { idDeFicha, now } from "../base.mjs";

// Una venta aceptada cuenta ya para la deuda máxima del vendedor (puede gastar ese dinero). Solo se puede deshacer
// hasta el cierre si, sin ese dinero, no se pasa de su deuda máxima: si ya lo gastó, la venta se mantiene.
const cuadraSinVenta = (s, m, cantidad) => {
  const e = s.equipos?.[m];
  return puedePagar(e?.saldo, 0, (+e?.limite || 0) - (+cantidad || 0));
};

// Los jugadores que cada uno pone en venta llegan en juegoVentas/{id} (el móvil no puede tocar el mercado).
// Aquí se pasan al mercado: solo si siguen siendo suyos; la respuesta a la oferta de la liga se copia si es posterior.
export async function ventasAlMercado(db, s) {
  const antes = JSON.stringify(s.mercado.items || []);
  const maquina = (s.mercado.items || []).filter(i => !i.vendedor);
  const previas = Object.fromEntries((s.mercado.items || []).filter(i => i.vendedor).map(i => [String(i.id), i]));
  const enMaquina = new Set(maquina.map(i => String(i.id)));
  const listas = [];
  for (const [id, v] of Object.entries(s.ventas)) {
    const f = s.fichajes[id];
    if (!f || f.dueno !== v.vendedor || f.cesion || enMaquina.has(id)) {
      await db.doc("juegoVentas/" + id).delete().catch(() => {});
      delete s.ventas[id];
      continue;
    }
    const prev = previas[id];
    const item = prev ? { ...prev } : { id: f.id == null && !isNaN(+id) ? +id : idDeFicha(f, id), desde: Math.min(+v.desde || now, now), hasta: null, vendedor: v.vendedor };
    const r = v.respuesta;
    // La última respuesta manda hasta el cierre: se puede pasar de aceptada a rechazada y al revés. Pero no se deshace
    // una venta aceptada (aceptada → rechazada) si el vendedor ya gastó ese dinero y sin él se pasa de su deuda máxima.
    const deshace = item.oferta?.estado === "aceptada" && r?.estado === "rechazada";
    if (item.oferta && r && ["aceptada", "rechazada"].includes(r.estado) && (+r.ts || 0) >= (item.oferta.ts || 0) && item.oferta.estado !== r.estado
        && !(deshace && !cuadraSinVenta(s, v.vendedor, item.oferta.cantidad))) {
      item.oferta = { ...item.oferta, estado: r.estado, resuelta: Math.min(+r.ts || now, now) };
    }
    listas.push(item);
  }
  s.mercado.items = [...maquina, ...listas];
  if (JSON.stringify(s.mercado.items) !== antes) await db.doc("juego/mercado").update({ items: s.mercado.items });
}
