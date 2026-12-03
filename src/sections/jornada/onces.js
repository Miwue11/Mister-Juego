// Alineaciones de un partido para pintarlas en el campo.
// Antes del partido: la probable de Mister y, ~1 h antes, la confirmada (m.once / m.onceConfirmado).
// En juego y al acabar: los que salieron de titulares (jugaron sin haber entrado desde el banquillo) y,
// aparte, los que entraron. Si aún faltan datos del partido, se sigue usando la de antes.
const entro = p => (p.eventos || []).some(e => e.c === "sub_in");

// { tipo: "probable" | "confirmada" | "titulares" | null, once: [{ id, pos, nombre }], entraron: [...] } de un equipo.
export function onceDe(m, eq) {
  const jugaron = (m.jugadores?.[eq] || []).filter(p => p.jugado || p.vivo);
  const titulares = jugaron.filter(p => !entro(p));
  if (m.estado !== "fixture" && titulares.length >= 9) return { tipo: "titulares", once: titulares, entraron: jugaron.filter(entro) };
  const previa = m.once?.[eq] || m.once?.[String(eq)];
  if (previa?.length) return { tipo: m.onceConfirmado ? "confirmada" : "probable", once: previa, entraron: [] };
  return { tipo: null, once: [], entraron: [] };
}

// Formación a partir de cuántos hay de cada puesto (p. ej. «4-3-3»).
export const formacionDe = once => [2, 3, 4].map(pos => once.filter(p => p.pos === pos).length).join("-");

export const TEXTO_ONCE = { probable: "Alineación probable", confirmada: "Alineación confirmada", titulares: "Titulares" };

// Lo que dicen las alineaciones de Mister de un jugador concreto antes de su partido:
// «titular» o «fuera» y si es «confirmada» o «probable». null si su equipo no tiene alineación publicada.
export function enElOnce(partidos = [], p) {
  if (!p?.eq) return null;
  const m = partidos.find(x => x.estado === "fixture" && (x.local === p.eq || x.visitante === p.eq) && x.once);
  const lista = m?.once?.[p.eq] || m?.once?.[String(p.eq)];
  if (!lista?.length) return null;
  return { titular: lista.some(x => String(x.id) === String(p.id)), confirmada: !!m.onceConfirmado };
}
