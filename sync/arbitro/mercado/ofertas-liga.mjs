// Ofertas de la liga por los jugadores en venta y avisos de mercado (ofertas y favoritos).
import { ofertaMaquinaDe, ultimaTandaOfertas } from "../../../shared/reglas.js";
import { fmtM, now, valorDe } from "../base.mjs";

// Nueva oferta de la liga para cada jugador puesto en venta antes de la última tanda (5:00 o 17:00)
// que aún no tenga oferta de esa tanda. Las aceptadas se respetan hasta que se cobran al cierre.
export function tandaOfertas(s, items, c) {
  const tanda = ultimaTandaOfertas(now);
  const nuevas = [];
  const out = items.map(i => {
    if (!i.vendedor || (i.desde || 0) >= tanda) return i;
    if (i.oferta && (i.oferta.estado === "aceptada" || i.oferta.ts >= tanda)) return i;
    const oferta = { cantidad: ofertaMaquinaDe(valorDe(s, i.id), c.ofertaMaquina), ts: now, estado: "pendiente" };
    nuevas.push({ id: i.id, vendedor: i.vendedor, cantidad: oferta.cantidad });
    return { ...i, oferta };
  });
  return { items: out, nuevas };
}

export async function avisarOfertas(caja, nuevas, s) {
  const nombreDe = id => s.poolById[id]?.n || id;
  const por = {};
  for (const o of nuevas) (por[o.vendedor] ||= []).push(o);
  for (const [m, os] of Object.entries(por)) {
    await caja.evento({ tipo: "aviso", publico: false, titulo: os.length === 1 ? "Oferta recibida" : `${os.length} ofertas recibidas`,
      texto: os.length === 1 ? `La liga ofrece ${fmtM(os[0].cantidad)} por ${nombreDe(os[0].id)}` : `La liga ha hecho ofertas por ${os.length} de tus jugadores en venta`,
      para: [m], tab: "mercado" });
  }
}

// A cada miembro, un aviso privado por cada favorito suyo que acaba de entrar al mercado (de la rotación o
// puesto a la venta por otro miembro).
export async function avisarFavoritos(caja, db, entran, s) {
  if (!entran.length) return;
  const nombre = id => s.poolById[id]?.n || "Un jugador";
  for (const d of (await db.collection("juegoFavoritos").get()).docs) {
    const favs = new Set((d.data().ids || []).map(String));
    const suyos = entran.filter(i => favs.has(String(i.id)) && i.vendedor !== d.id);
    if (!suyos.length) continue;
    const texto = suyos.length === 1 ? `${nombre(suyos[0].id)} ha salido al mercado` : `${suyos.length} de tus favoritos han salido al mercado: ${suyos.map(i => nombre(i.id)).join(", ")}`;
    await caja.evento({ tipo: "aviso", publico: false, texto, titulo: "Favorito en el mercado", para: [d.id], tab: "mercado" });
  }
}
