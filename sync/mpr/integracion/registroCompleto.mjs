// Registro compacto de una nota del MPR completo para guardarla en Firestore (mpr/c{n}) y enseñarla en la app.
const r2 = v => v == null ? null : Math.round(v * 100) / 100;
const dimension = d => d ? { s: Math.round(d.S), c: Object.fromEntries(Object.entries(d.componentes).filter(([, v]) => typeof v === "number").map(([k, v]) => [k, r2(v)])) } : null;

export function registroCompleto(n) {
  return {
    nota: n.nota, estado: n.estado, confianza: n.confianza, cobertura: n.cobertura ?? null, minutos: n.minutos,
    provisional: n.provisional, parcial: !!n.parcial, rol: n.rol, perfil: n.perfil, aprox: !!n.perfilAproximado,
    pesos: n.pesos ? Object.fromEntries(Object.entries(n.pesos).map(([k, v]) => [k, Math.round(v * 100)])) : null,
    sin: n.noDisponibles ?? [],
    dim: n.dimensiones ? { C: dimension(n.dimensiones.C), D: dimension(n.dimensiones.D), A: dimension(n.dimensiones.A) } : null,
    destacados: (n.destacados || []).map(d => ({ s: d.signo, t: d.texto })), version: n.version
  };
}
